export function normalizePromoCode(value) {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}

export function validPromoCode(code) {
  return /^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(code);
}

export function promoCustomerKey(userId, email) {
  if (userId) return userId;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  return normalizedEmail ? `email:${normalizedEmail}` : null;
}

export async function ensurePromoRedemptionIndex(db) {
  await db.collection('promoRedemptions').createIndex(
    { promoCode: 1, customerKey: 1 },
    { unique: true, name: 'promo_customer_once' },
  );
}

export async function findAvailablePromo(db, code, now = new Date().toISOString(), session) {
  return db.collection('promos').findOne(
    {
      _id: code,
      active: true,
      startsAt: { $lte: now },
      endsAt: { $gt: now },
    },
    session ? { session } : undefined,
  );
}

export async function hasPromoRedemption(db, code, userId, email, session) {
  const customerKey = promoCustomerKey(userId, email);
  if (!customerKey) return false;
  const options = session ? { session } : {};
  const redemption = await db.collection('promoRedemptions').findOne(
    { promoCode: code, customerKey, status: { $in: ['reserved', 'redeemed'] } },
    options,
  );
  if (redemption) return true;

  const customerMatch = [];
  if (userId) customerMatch.push({ userId });
  if (email) {
    const escapedEmail = String(email).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    customerMatch.push({ email: { $regex: `^${escapedEmail}$`, $options: 'i' } });
  }
  if (!customerMatch.length) return false;
  const previousOrder = await db.collection('orders').findOne(
    {
      promoCode: code,
      $or: customerMatch,
      paymentStatus: { $in: ['pending', 'successful'] },
    },
    options,
  );
  return Boolean(previousOrder);
}

export async function reservePromoForOrder(db, session, { code, customerKey, userId, orderId, status }) {
  await db.collection('promoRedemptions').insertOne(
    {
      promoCode: code,
      customerKey,
      userId: userId || null,
      orderId,
      status,
      createdAt: new Date().toISOString(),
      ...(status === 'redeemed' ? { redeemedAt: new Date().toISOString() } : {}),
    },
    { session },
  );
}

export async function releasePromoForOrder(db, session, orderId) {
  await db.collection('promoRedemptions').deleteOne(
    { orderId, status: 'reserved' },
    { session },
  );
  await db.collection('promos').updateOne(
    { reservationOrderId: orderId, redeemedAt: { $exists: false } },
    { $unset: { reservationOrderId: '', reservedAt: '' } },
    { session },
  );
}

export async function redeemPromoForOrder(db, session, order) {
  if (!order.promoCode) return;
  const customerKey = promoCustomerKey(order.userId, order.email);
  const now = new Date().toISOString();
  const existing = await db.collection('promoRedemptions').updateOne(
    { orderId: order._id, status: 'reserved' },
    { $set: { status: 'redeemed', redeemedAt: now, updatedAt: now } },
    { session },
  );
  if (existing.matchedCount) return;

  const options = session ? { session } : {};
  await db.collection('promoRedemptions').updateOne(
    { orderId: order._id },
    {
      $setOnInsert: {
        promoCode: order.promoCode,
        customerKey,
        userId: order.userId || null,
        orderId: order._id,
        status: 'redeemed',
        createdAt: now,
        redeemedAt: now,
      },
    },
    { ...options, upsert: true },
  );

  await db.collection('promos').updateOne(
    { _id: order.promoCode, reservationOrderId: order._id },
    { $unset: { reservationOrderId: '', reservedAt: '' } },
    { session },
  );
}

export async function releasePromoReservation(db, session, orderId) {
  return releasePromoForOrder(db, session, orderId);
}
