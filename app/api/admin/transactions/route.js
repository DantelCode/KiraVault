import { getDb } from '@/lib/server/db';
import { requireAdmin, setupError } from '@/lib/server/admin';

const PAGE_SIZE = 30;

export async function GET(request) {
  const access = await requireAdmin();
  if (access.error) return access.error;

  try {
    const requestedPage = Number.parseInt(new URL(request.url).searchParams.get('page') || '1', 10);
    const page = Number.isSafeInteger(requestedPage) ? Math.max(1, requestedPage) : 1;
    const db = await getDb();
    const collection = db.collection('orders');
    const filter = { paymentStatus: 'successful', transactionId: { $exists: true, $nin: ['', null] } };
    const [orders, total] = await Promise.all([
      collection.find(filter, {
        projection: {
          transactionId: 1,
          paymentMethod: 1,
          paid: 1,
          total: 1,
          email: 1,
          createdAt: 1,
          paidAt: 1,
          paymentUpdatedAt: 1,
          items: 1,
          provider: 1,
        },
      }).sort({ paymentUpdatedAt: -1, createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).toArray(),
      collection.countDocuments(filter),
    ]);

    return Response.json({
      transactions: orders.map((order) => ({
        id: order._id,
        transactionId: order.transactionId,
        paymentMethod: order.paymentMethod || 'Payment provider',
        provider: order.provider || 'paystack',
        amount: Number(order.paid ?? order.total ?? 0),
        email: order.email || '',
        date: order.paidAt || order.paymentUpdatedAt || order.createdAt || null,
        items: Array.isArray(order.items) ? order.items.map((item) => item.name).filter(Boolean) : [],
      })),
      page,
      pageSize: PAGE_SIZE,
      total,
      hasMore: page * PAGE_SIZE < total,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return setupError(error);
  }
}
