import { clerkClient } from '@clerk/nextjs/server';
import { getDb } from '@/lib/server/db';
import { requireAdmin, setupError } from '@/lib/server/admin';

export async function GET() {
  const access = await requireAdmin();
  if (access.error) return access.error;

  try {
    const db = await getDb();
    const orders = db.collection('orders');
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - 6);

    const [orderCount, pendingCount, revenue, daily, methods, clerk] = await Promise.all([
      orders.countDocuments({}),
      orders.countDocuments({ paymentStatus: 'pending' }),
      orders.aggregate([
        { $match: { paymentStatus: 'successful' } },
        { $group: { _id: null, total: { $sum: { $ifNull: ['$paid', '$total'] } }, count: { $sum: 1 } } },
      ]).next(),
      orders.aggregate([
        { $addFields: { orderDate: { $convert: { input: '$createdAt', to: 'date', onError: null, onNull: null } } } },
        { $match: { paymentStatus: 'successful', orderDate: { $gte: start } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$orderDate', timezone: 'UTC' } },
            revenue: { $sum: { $ifNull: ['$paid', '$total'] } },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]).toArray(),
      orders.aggregate([
        { $match: { paymentStatus: 'successful' } },
        { $group: { _id: { $ifNull: ['$paymentMethod', 'Other'] }, count: { $sum: 1 }, revenue: { $sum: { $ifNull: ['$paid', '$total'] } } } },
        { $sort: { count: -1 } },
      ]).toArray(),
      (async () => {
        const client = await clerkClient();
        return client.users.getUserList({ limit: 1 });
      })(),
    ]);

    const byDate = new Map(daily.map((item) => [item._id, item]));
    const trend = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + index);
      const key = date.toISOString().slice(0, 10);
      const row = byDate.get(key);
      return { date: key, revenue: row?.revenue || 0, orders: row?.orders || 0 };
    });

    return Response.json({
      users: clerk.totalCount,
      orders: orderCount,
      pendingOrders: pendingCount,
      revenue: revenue?.total || 0,
      paidOrders: revenue?.count || 0,
      averageOrderValue: revenue?.count ? revenue.total / revenue.count : 0,
      trend,
      methods: methods.map((item) => ({ name: item._id, count: item.count, revenue: item.revenue })),
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return setupError(error);
  }
}
