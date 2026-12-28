import { withMongoTransaction } from '@/lib/server/db';
import { applySuccessfulPaymentPoints, releasePointsReservation } from '@/lib/server/points';
import { redeemPromoForOrder, releasePromoReservation } from '@/lib/server/promos';

export async function confirmOrderPayment(order, provider, paymentFields = {}) {
  return withMongoTransaction(async (db, session) => {
    const result = await db.collection('orders').updateOne(
      { _id: order._id, provider, paymentStatus: 'pending' },
      {
        $set: {
          paymentStatus: 'successful',
          stepIndex: 1,
          paidAt: new Date().toISOString(),
          ...paymentFields,
        },
      },
      { session },
    );
    if (!result.modifiedCount) return false;
    await applySuccessfulPaymentPoints(db, session, order);
    await redeemPromoForOrder(db, session, order);
    return true;
  });
}

export async function failOrderPayment(orderId, provider, status = 'failed') {
  return withMongoTransaction(async (db, session) => {
    const result = await db.collection('orders').updateOne(
      { _id: orderId, provider, paymentStatus: 'pending' },
      { $set: { paymentStatus: status, paymentUpdatedAt: new Date().toISOString() } },
      { session },
    );
    if (!result.modifiedCount) return false;
    await releasePointsReservation(db, session, orderId);
    await releasePromoReservation(db, session, orderId);
    return true;
  });
}
