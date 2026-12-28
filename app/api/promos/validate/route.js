import { auth } from '@clerk/nextjs/server';
import { getDb } from '@/lib/server/db';
import { ensureProducts } from '@/lib/server/products';
import { findAvailablePromo, hasPromoRedemption, normalizePromoCode } from '@/lib/server/promos';
import { setupError } from '@/lib/server/admin';

export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ valid: false, percent: 0, message: 'Invalid JSON request.' }, { status: 400 });
    }
    if (!body || typeof body !== 'object' || typeof body.productId !== 'string') {
      return Response.json({ valid: false, percent: 0, message: 'Select an available product first.' }, { status: 400 });
    }
    const code = normalizePromoCode(body.code);
    const product = await (await ensureProducts(await getDb())).findOne({
      _id: body.productId,
      inStock: true,
      deletedAt: { $exists: false },
    });
    if (!product) return Response.json({ valid: false, percent: 0, message: 'Select an available product first.' });
    const db = await getDb();
    const promo = await findAvailablePromo(db, code);
    if (!promo) return Response.json({ valid: false, percent: 0, message: 'That code is invalid, expired, or inactive.' });
    let userId = null;
    if (process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
      userId = (await auth()).userId || null;
    }
    if (await hasPromoRedemption(db, code, userId, body.email)) {
      return Response.json({
        valid: false,
        percent: 0,
        message: 'This coupon has already been used with your account or email.',
      });
    }
    return Response.json({ valid: true, percent: promo.percent, message: `${promo.percent}% off applied.` });
  } catch (error) {
    return setupError(error);
  }
}
