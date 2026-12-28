import { getDb } from '@/lib/server/db';
import { requireAdmin, setupError } from '@/lib/server/admin';

export async function GET() {
  const access = await requireAdmin();
  if (access.error) return access.error;
  try {
    const orders = await (await getDb()).collection('orders').find({}).sort({ createdAt: -1 }).limit(200).toArray();
    return Response.json(orders.map(({ _id, ...order }) => ({ id: _id, ...order })), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return setupError(error);
  }
}
