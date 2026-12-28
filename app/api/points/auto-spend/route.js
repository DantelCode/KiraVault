import { getDb } from '@/lib/server/db';
import { setupError } from '@/lib/server/admin';
import { requireCustomer } from '@/lib/server/customer';
import { ensurePointsAccount } from '@/lib/server/points';

export async function PATCH(request) {
  const access = await requireCustomer();
  if (access.error) return access.error;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid auto-spend setting.' }, { status: 400 });
  }
  if (!body || typeof body.enabled !== 'boolean') {
    return Response.json({ error: 'Auto-spend must be enabled or disabled.' }, { status: 400 });
  }

  try {
    const db = await getDb();
    await ensurePointsAccount(db, access.userId);
    await db.collection('pointsAccounts').updateOne(
      { _id: access.userId },
      { $set: { autoSpend: body.enabled, updatedAt: new Date().toISOString() } },
    );
    return Response.json({ autoSpend: body.enabled });
  } catch (error) {
    return setupError(error);
  }
}
