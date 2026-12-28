import { getDb } from '@/lib/server/db';
import { requireAdmin, setupError } from '@/lib/server/admin';
import { validPromoCode } from '@/lib/server/promos';

function parseDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export async function GET() {
  const access = await requireAdmin();
  if (access.error) return access.error;
  try {
    const db = await getDb();
    const promos = await db.collection('promos').find({}).sort({ createdAt: -1 }).toArray();
    const codes = promos.map((promo) => promo._id);
    const redemptionCounts = codes.length
      ? await db.collection('promoRedemptions').aggregate([
        { $match: { promoCode: { $in: codes }, status: 'redeemed' } },
        { $group: { _id: '$promoCode', count: { $sum: 1 } } },
      ]).toArray()
      : [];
    const countByCode = new Map(redemptionCounts.map(({ _id, count }) => [_id, count]));
    return Response.json(promos.map(({ _id, ...promo }) => ({
      code: _id,
      ...promo,
      redemptionCount: countByCode.get(_id) || 0,
    })));
  } catch (error) {
    return setupError(error);
  }
}

export async function POST(request) {
  const access = await requireAdmin();
  if (access.error) return access.error;
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON request.' }, { status: 400 });
    }

    const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
    const percent = Number(body?.percent);
    const startsAt = parseDate(body?.startsAt);
    const endsAt = parseDate(body?.endsAt);
    if (
      !validPromoCode(code) ||
      !Number.isInteger(percent) ||
      percent < 1 ||
      percent > 100 ||
      !startsAt ||
      !endsAt ||
      endsAt <= startsAt
    ) {
      return Response.json({ error: 'Provide a valid code, 1–100% discount, and end time after the start time.' }, { status: 400 });
    }

    const promo = {
      percent,
      startsAt,
      endsAt,
      active: true,
      createdBy: access.userId,
      createdAt: new Date().toISOString(),
    };
    await (await getDb()).collection('promos').insertOne({ _id: code, ...promo });
    return Response.json({ code, ...promo }, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) return Response.json({ error: 'That promo code already exists.' }, { status: 409 });
    return setupError(error);
  }
}
