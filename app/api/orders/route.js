import { auth } from '@clerk/nextjs/server';
import { randomUUID } from 'node:crypto';
import { getDb, getSettings, paymentMethods, sendOrderEmail, withMongoTransaction } from '@/lib/server/db';
import { ensureProducts } from '@/lib/server/products';
import { ensurePointsAccount, releasePointsReservation } from '@/lib/server/points';
import {
  ensurePromoRedemptionIndex,
  findAvailablePromo,
  hasPromoRedemption,
  normalizePromoCode,
  promoCustomerKey,
  releasePromoReservation,
  reservePromoForOrder,
} from '@/lib/server/promos';
import { setupError } from '@/lib/server/admin';
import { POINTS_RULES } from '@/lib/config';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SITE_URL = () => (process.env.SITE_URL || '').replace(/\/$/, '');

async function failUninitializedOrder(db, id) {
  await withMongoTransaction(async (transactionDb, session) => {
    const result = await transactionDb.collection('orders').updateOne(
      { _id: id, paymentStatus: 'pending' },
      { $set: { paymentStatus: 'failed', updatedAt: new Date().toISOString() } },
      { session },
    );
    if (result.modifiedCount) {
      await releasePointsReservation(transactionDb, session, id);
      await releasePromoReservation(transactionDb, session, id);
    }
  });
}

async function initializeCheckout(db, id, url, options) {
  try {
    return await fetch(url, options);
  } catch (error) {
    console.error('[Payments] Checkout provider request failed.', {
      name: error?.name,
      code: error?.code,
    });
    await failUninitializedOrder(db, id);
    return null;
  }
}

export async function GET() {
  try {
    if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
      return Response.json({ error: 'Clerk sign-in is not configured.' }, { status: 503 });
    }
    const session = await auth();
    if (!session.userId) return Response.json({ error: 'Sign in required.' }, { status: 401 });
    const orders = await (await getDb()).collection('orders').find({ userId: session.userId }).sort({ createdAt: -1 }).toArray();
    return Response.json(orders.map(({ _id, ...order }) => ({ id: _id, ...order })), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return setupError(error);
  }
}

export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON request.' }, { status: 400 });
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return Response.json({ error: 'Invalid order request.' }, { status: 400 });
    }
    if (typeof body.productId !== 'string' || body.productId.length > 64) {
      return Response.json({ error: 'Choose a valid product.' }, { status: 400 });
    }
    if (body.usePoints !== undefined && typeof body.usePoints !== 'boolean') {
      return Response.json({ error: 'Invalid points selection.' }, { status: 400 });
    }
    if (!/^\d{5,12}$/.test(body?.recipient?.userId || '') || !/^\d{3,6}$/.test(body?.recipient?.zoneId || '')) {
      return Response.json({ error: 'Enter a valid game User ID and Zone ID.' }, { status: 400 });
    }
    if (!EMAIL_RE.test(body.email || '')) return Response.json({ error: 'Enter a valid email address.' }, { status: 400 });
    const db = await getDb();
    const products = await ensureProducts(db);
    const product = await products.findOne({ _id: body.productId, inStock: true, deletedAt: { $exists: false } });
    if (!product || !Number.isSafeInteger(product.price) || product.price < 1) {
      return Response.json({ error: 'This item is currently unavailable.' }, { status: 400 });
    }
    const promoCode = normalizePromoCode(body.promoCode);
    const promo = promoCode ? await findAvailablePromo(db, promoCode) : null;
    if (promoCode && !promo) {
      return Response.json({ error: 'That promo code is invalid, expired, inactive, or already used.' }, { status: 409 });
    }
    const promoPercent = promo?.percent || 0;
    let userId = null;
    if (process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
      userId = (await auth()).userId || null;
    }
    if (body.usePoints && !userId) {
      return Response.json({ error: 'Sign in to use points on this order.' }, { status: 401 });
    }
    if (promoCode) {
      if (await hasPromoRedemption(db, promoCode, userId, body.email)) {
        return Response.json({
          error: 'This coupon has already been used with your account or email.',
          code: 'PROMO_ALREADY_USED',
        }, { status: 409 });
      }
      await ensurePromoRedemptionIndex(db);
    }

    const afterPromo = product.price - Math.round(product.price * promoPercent / 100);
    const pointsAccount = userId ? await ensurePointsAccount(db, userId) : null;
    const pointsUsed = body.usePoints && pointsAccount
      ? Math.min(pointsAccount.balance || 0, Math.floor(afterPromo / POINTS_RULES.pointValue))
      : 0;
    const pointsDiscount = pointsUsed * POINTS_RULES.pointValue;
    const amountDue = afterPromo - pointsDiscount;
    if (
      body.expectedAmount !== undefined &&
      (!Number.isSafeInteger(body.expectedAmount) || body.expectedAmount !== amountDue)
    ) {
      return Response.json({
        error: 'Your checkout total changed. Review the updated total and try again.',
        code: 'PRICE_CHANGED',
      }, { status: 409 });
    }

    const settings = await getSettings(db);
    const methods = paymentMethods(settings);
    if (amountDue > 0 && !methods.some((method) => method.id === body.paymentMethod)) {
      return Response.json({ error: 'That payment method is currently unavailable.' }, { status: 409 });
    }

    const id = `KV-${randomUUID().replace(/-/g, '').toUpperCase()}`;
    const paymentMethod = amountDue > 0 ? methods.find((method) => method.id === body.paymentMethod) : null;
    const order = {
      _id: id,
      userId,
      createdAt: new Date().toISOString(),
      date: new Date().toISOString(),
      subtotal: product.price,
      totalBeforePoints: afterPromo,
      total: amountDue,
      paid: amountDue,
      promoCode: promoCode || null,
      promoPercent,
      promoDiscount: product.price - afterPromo,
      pointsUsed,
      pointsDiscount,
      items: [{
        productId: product._id,
        name: product.name,
        quantity: 1,
        price: product.price,
        playerId: body.recipient.userId,
        zoneId: body.recipient.zoneId,
      }],
      email: body.email.trim(),
      paymentMethod: amountDue ? paymentMethod.label : pointsUsed ? 'Points' : 'No payment required',
      paymentMethodId: amountDue ? paymentMethod.id : null,
      paymentStatus: amountDue ? 'pending' : 'successful',
      stepIndex: amountDue ? 0 : 1,
      provider: amountDue ? (paymentMethod.id === 'crypto' ? 'nowpayments' : 'paystack') : null,
    };
    try {
      await withMongoTransaction(async (transactionDb, session) => {
        if (promoCode) {
          const now = new Date().toISOString();
          const reservation = await transactionDb.collection('promos').updateOne(
            {
              _id: promoCode,
              active: true,
              startsAt: { $lte: now },
              endsAt: { $gt: now },
            },
            { $set: { updatedAt: now } },
            { session },
          );
          if (!reservation.modifiedCount) {
            const error = new Error('That promo code was just used or is no longer active.');
            error.code = 'PROMO_UNAVAILABLE';
            throw error;
          }
          await reservePromoForOrder(transactionDb, session, {
            code: promoCode,
            customerKey: promoCustomerKey(userId, body.email),
            userId,
            orderId: id,
            status: amountDue === 0 ? 'redeemed' : 'reserved',
          });
        }
        if (pointsUsed > 0) {
          const debit = await transactionDb.collection('pointsAccounts').updateOne(
            { _id: userId, balance: { $gte: pointsUsed } },
            { $inc: { balance: -pointsUsed }, $set: { updatedAt: new Date().toISOString() } },
            { session },
          );
          if (!debit.modifiedCount) {
            const error = new Error('Your points balance changed. Refresh your balance and try again.');
            error.code = 'INSUFFICIENT_POINTS';
            throw error;
          }
          if (amountDue > 0) {
            await transactionDb.collection('pointsReservations').insertOne(
              { _id: id, userId, amount: pointsUsed, status: 'reserved', createdAt: new Date().toISOString() },
              { session },
            );
          } else {
            await transactionDb.collection('pointsHistory').insertOne({
              _id: `spent:${id}`,
              userId,
              type: 'spent',
              amount: pointsUsed,
              orderId: id,
              date: new Date().toISOString(),
            }, { session });
            await transactionDb.collection('pointsAccounts').updateOne(
              { _id: userId },
              { $set: { lastActivityAt: new Date().toISOString(), updatedAt: new Date().toISOString() } },
              { session },
            );
          }
        }
        await transactionDb.collection('orders').insertOne(order, { session });
      });
    } catch (error) {
      if (error?.code === 'INSUFFICIENT_POINTS') return Response.json({ error: error.message }, { status: 409 });
      if (error?.code === 'PROMO_UNAVAILABLE') return Response.json({ error: error.message }, { status: 409 });
      if (error?.code === 11000) {
        return Response.json({
          error: 'This coupon has already been used with your account or email.',
          code: 'PROMO_ALREADY_USED',
        }, { status: 409 });
      }
      throw error;
    }
    let checkoutUrl = null;

    if (order.paid > 0 && paymentMethod.id === 'crypto') {
      const base = SITE_URL() || new URL(request.url).origin;
      const response = await initializeCheckout(db, id, 'https://api.nowpayments.io/v1/invoice', {
        method: 'POST',
        headers: { 'x-api-key': process.env.NOWPAYMENTS_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          price_amount: order.paid,
          price_currency: 'ngn',
          order_id: id,
          order_description: `${product.name} top-up`,
          ipn_callback_url: `${base}/api/webhooks/nowpayments`,
          success_url: `${base}/orders/${id}`,
          cancel_url: `${base}/orders/${id}`,
        }),
      });
      if (!response) return Response.json({ error: 'NOWPayments could not be reached. Please try again.' }, { status: 502 });
      const data = await response.json().catch(() => ({}));
      let safeInvoiceUrl = false;
      try {
        const invoice = new URL(data.invoice_url);
        safeInvoiceUrl = invoice.protocol === 'https:' && ['nowpayments.io', 'nowpayments.com'].some((host) => invoice.hostname === host || invoice.hostname.endsWith(`.${host}`));
      } catch {}
      if (!response.ok || !safeInvoiceUrl) {
        await failUninitializedOrder(db, id);
        return Response.json({ error: 'NOWPayments could not create a checkout. Verify your account currency and API configuration.' }, { status: 502 });
      }
      checkoutUrl = new URL(data.invoice_url).toString();
      await db.collection('orders').updateOne({ _id: id }, { $set: { providerReference: String(data.id || '') } });
    } else if (order.paid > 0) {
      const channels = {
        card: ['card'],
        bank: ['bank', 'bank_transfer'],
        wallet: ['mobile_money'],
      }[paymentMethod.id];
      const base = SITE_URL() || new URL(request.url).origin;
      const response = await initializeCheckout(db, id, 'https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: order.email,
          amount: String(Math.round(order.paid * 100)),
          currency: 'NGN',
          reference: id,
          channels,
          callback_url: `${base}/orders/${id}`,
          metadata: { order_id: id, product_id: product._id },
        }),
      });
      if (!response) return Response.json({ error: 'Paystack could not be reached. Please try again.' }, { status: 502 });
      const data = await response.json().catch(() => ({}));
      let safeAuthorizationUrl = false;
      try {
        const authorization = new URL(data.data?.authorization_url);
        safeAuthorizationUrl = authorization.protocol === 'https:' && (authorization.hostname === 'paystack.com' || authorization.hostname.endsWith('.paystack.com'));
      } catch {}
      if (!response.ok || !data.status || !safeAuthorizationUrl) {
        await failUninitializedOrder(db, id);
        const providerMessage = typeof data.message === 'string' ? data.message.trim().slice(0, 200) : '';
        console.error('[Paystack] Checkout initialization failed.', {
          status: response.status,
          message: providerMessage || 'Invalid checkout response.',
        });
        return Response.json({
          error: providerMessage
            ? `Paystack could not initialize checkout: ${providerMessage}`
            : 'Paystack returned an invalid checkout response. Check the server logs and payment configuration.',
        }, { status: 502 });
      }
      checkoutUrl = new URL(data.data.authorization_url).toString();
      await db.collection('orders').updateOne({ _id: id }, { $set: { providerReference: data.data.reference } });
    }

    await sendOrderEmail(
      db,
      order,
      'Your KiraVault order was placed',
      amountDue ? 'Your order is awaiting payment.' : 'Your order is confirmed.',
      { required: true },
    );
    return Response.json({ id, checkoutUrl, pointsUsed, total: order.total }, { status: 201 });
  } catch (error) {
    if (error?.code === 'INSUFFICIENT_POINTS') return Response.json({ error: error.message }, { status: 409 });
    if (error?.code === 'PROMO_UNAVAILABLE') return Response.json({ error: error.message }, { status: 409 });
    if (error?.code === 11000) {
      return Response.json({
        error: 'This coupon has already been used with your account or email.',
        code: 'PROMO_ALREADY_USED',
      }, { status: 409 });
    }
    return setupError(error);
  }
}
