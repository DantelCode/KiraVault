import { createHmac, timingSafeEqual } from 'node:crypto';
import { getDb, sendOrderEmail } from '@/lib/server/db';
import { confirmOrderPayment, failOrderPayment } from '@/lib/server/payment-state';

function sorted(value) {
  if (Array.isArray(value)) return value.map(sorted);
  if (value && typeof value === 'object') {
    return Object.keys(value).sort().reduce((result, key) => {
      result[key] = sorted(value[key]);
      return result;
    }, {});
  }
  return value;
}

function validSignature(payload, signature) {
  const secret = process.env.NOWPAYMENTS_IPN_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac('sha512', secret).update(JSON.stringify(sorted(payload))).digest();
  let actual;
  try { actual = Buffer.from(signature, 'hex'); } catch { return false; }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function POST(request) {
  let payload;
  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > 65536) return Response.json({ error: 'Webhook payload is too large.' }, { status: 413 });
  try {
    payload = JSON.parse(raw);
  } catch {
    return Response.json({ error: 'Invalid payload.' }, { status: 400 });
  }
  if (!validSignature(payload, request.headers.get('x-nowpayments-sig'))) {
    return Response.json({ error: 'Invalid webhook signature.' }, { status: 401 });
  }
  try {
    const id = typeof payload.order_id === 'string' ? payload.order_id : '';
    const db = await getDb();
    const collection = db.collection('orders');
    const order = await collection.findOne({ _id: id, provider: 'nowpayments' });
    if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });

    if (payload.payment_status === 'finished') {
      const received = Number(payload.price_amount);
      if (
        String(payload.price_currency || '').toLowerCase() !== 'ngn' ||
        !Number.isFinite(received) ||
        Math.abs(received - order.paid) > 0.01
      ) {
        return Response.json({ error: 'Payment amount or currency does not match the order.' }, { status: 400 });
      }
      const changed = await confirmOrderPayment(order, 'nowpayments', { providerPaymentId: String(payload.payment_id || '') });
      if (changed) {
        await sendOrderEmail(
          db,
          { ...order, paymentStatus: 'successful', stepIndex: 1 },
          'Payment received for your KiraVault order',
          'Your crypto payment has been confirmed.',
          { required: true },
        );
      }
    } else if (['failed', 'expired', 'refunded'].includes(payload.payment_status)) {
      const changed = payload.payment_status === 'refunded'
        ? Boolean(await collection.updateOne(
          { _id: id, provider: 'nowpayments', paymentStatus: 'successful' },
          { $set: { paymentStatus: 'refunded', paymentUpdatedAt: new Date().toISOString() } },
        ).then((result) => result.modifiedCount))
        : await failOrderPayment(id, 'nowpayments', payload.payment_status);
      if (changed) {
        await sendOrderEmail(db, order, 'Your KiraVault payment was updated', `Payment status: ${payload.payment_status}.`);
      }
    }
    return Response.json({ received: true });
  } catch {
    return Response.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
