import { POINTS_RULES } from '@/lib/config';
import { withMongoTransaction } from '@/lib/server/db';

export async function ensurePointsAccount(db, userId, session) {
  const options = session ? { session } : {};
  await db.collection('pointsAccounts').updateOne(
    { _id: userId },
    { $setOnInsert: { balance: 0, autoSpend: true, createdAt: new Date().toISOString() } },
    { ...options, upsert: true },
  );
  return db.collection('pointsAccounts').findOne({ _id: userId }, options);
}

export async function pointsSummary(db, userId) {
  let account = await ensurePointsAccount(db, userId);
  const lastActivity = account.lastActivityAt ? new Date(account.lastActivityAt) : null;
  const expiresAt = lastActivity && Number.isFinite(lastActivity.getTime())
    ? new Date(lastActivity.getTime() + POINTS_RULES.expiryDays * 86400000)
    : null;

  if (account.balance > 0 && expiresAt && expiresAt.getTime() <= Date.now()) {
    await withMongoTransaction(async (transactionDb, session) => {
      const current = await transactionDb.collection('pointsAccounts').findOne({ _id: userId }, { session });
      if (!current || current.balance <= 0 || current.lastActivityAt !== account.lastActivityAt) return;
      const result = await transactionDb.collection('pointsAccounts').updateOne(
        { _id: userId, balance: current.balance, lastActivityAt: current.lastActivityAt },
        { $set: { balance: 0, updatedAt: new Date().toISOString() } },
        { session },
      );
      if (result.modifiedCount) {
        await transactionDb.collection('pointsHistory').updateOne(
          { _id: `expired:${userId}:${current.lastActivityAt}` },
          { $setOnInsert: { userId, type: 'expired', amount: current.balance, date: new Date().toISOString() } },
          { session, upsert: true },
        );
      }
    });
    account = await ensurePointsAccount(db, userId);
  }

  const balance = Number.isSafeInteger(account.balance) && account.balance > 0 ? account.balance : 0;
  const currentExpiry = account.lastActivityAt && balance > 0
    ? new Date(new Date(account.lastActivityAt).getTime() + POINTS_RULES.expiryDays * 86400000)
    : null;
  return {
    balance,
    value: balance * POINTS_RULES.pointValue,
    autoSpend: account.autoSpend !== false,
    expiresAt: currentExpiry && currentExpiry.getTime() > Date.now() ? currentExpiry.toISOString() : null,
  };
}

export async function applySuccessfulPaymentPoints(db, session, order) {
  const reservations = db.collection('pointsReservations');
  const reservation = await reservations.findOne({ _id: order._id, status: 'reserved' }, { session });
  if (reservation) {
    await reservations.updateOne({ _id: order._id, status: 'reserved' }, { $set: { status: 'consumed', updatedAt: new Date().toISOString() } }, { session });
    await db.collection('pointsHistory').updateOne(
      { _id: `spent:${order._id}` },
      { $setOnInsert: { userId: order.userId, type: 'spent', amount: reservation.amount, orderId: order._id, date: new Date().toISOString() } },
      { session, upsert: true },
    );
    await db.collection('pointsAccounts').updateOne(
      { _id: order.userId },
      { $set: { lastActivityAt: new Date().toISOString(), updatedAt: new Date().toISOString() } },
      { session },
    );
  }

  const earned = order.userId ? Math.floor((order.paid * POINTS_RULES.earnPercent) / 100) : 0;
  if (earned > 0) {
    await ensurePointsAccount(db, order.userId, session);
    await db.collection('pointsHistory').updateOne(
      { _id: `earned:${order._id}` },
      { $setOnInsert: { userId: order.userId, type: 'earned', amount: earned, orderId: order._id, date: new Date().toISOString() } },
      { session, upsert: true },
    );
    const history = await db.collection('pointsHistory').findOne({ _id: `earned:${order._id}` }, { session });
    if (history && history.amount === earned) {
      await db.collection('pointsAccounts').updateOne(
        { _id: order.userId },
        { $inc: { balance: earned }, $set: { lastActivityAt: history.date, updatedAt: new Date().toISOString() } },
        { session },
      );
    }
  }
}

export async function releasePointsReservation(db, session, orderId) {
  const reservation = await db.collection('pointsReservations').findOne({ _id: orderId, status: 'reserved' }, { session });
  if (!reservation) return;
  await db.collection('pointsReservations').updateOne(
    { _id: orderId, status: 'reserved' },
    { $set: { status: 'released', updatedAt: new Date().toISOString() } },
    { session },
  );
  await db.collection('pointsAccounts').updateOne(
    { _id: reservation.userId },
    { $inc: { balance: reservation.amount }, $set: { updatedAt: new Date().toISOString() } },
    { session },
  );
}
