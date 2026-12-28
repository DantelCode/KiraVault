import { getDb } from '@/lib/server/db';
import { setupError } from '@/lib/server/admin';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const order = await (await getDb()).collection('orders').findOne({ _id: id });
    if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });
    const { _id, userId, email, playerId, zoneId, ...safeOrder } = order;
    return Response.json({
      id: _id,
      ...safeOrder,
      email: null,
      items: Array.isArray(order.items)
        ? order.items.map(({ playerId: _playerId, zoneId: _zoneId, ...item }) => item)
        : [],
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return setupError(error);
  }
}
