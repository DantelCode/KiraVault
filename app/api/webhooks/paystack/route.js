import { createHmac, timingSafeEqual } from 'node:crypto';
import { getDb, sendOrderEmail } from '@/lib/server/db';
import { confirmOrderPayment, failOrderPayment } from '@/lib/server/payment-state';

function validSignature(raw, signature) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !signature) return false;
  const expected = createHmac('sha512', secret).update(raw).digest();
  let actual;
  try { actual = Buffer.from(signature, 'hex'); } catch { return false; }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function POST(request) {
  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > 65536) return Response.json({ error: 'Webhook payload is too large.' }, { status: 413 });
  if (!validSignature(raw, request.headers.get('x-paystack-signature'))) {
    return Response.json({ error: 'Invalid webhook signature.' }, { status: 401 });
  }
  try {
    const event = JSON.parse(raw);
    if (!['charge.success', 'charge.failed'].includes(event.event)) return Response.json({ received: true });
    const data = event.data || {};
    const id = data.metadata?.order_id;
    if (typeof id !== 'string' || data.reference !== id) {
      return Response.json({ error: 'Invalid payment reference.' }, { status: 400 });
    }
    const db = await getDb();
    const collection = db.collection('orders');
    const order = await collection.findOne({ _id: id, provider: 'paystack' });
    if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });
    if (data.currency !== 'NGN' || data.amount !== Math.round(order.paid * 100)) {
      return Response.json({ error: 'Payment amount or currency does not match the order.' }, { status: 400 });
    }
    if (event.event === 'charge.failed') {
      const changed = await failOrderPayment(id, 'paystack');
      if (changed) await sendOrderEmail(db, order, 'Payment was not completed', 'Your payment did not complete. You can place a new order if you still wish to purchase.');
      return Response.json({ received: true });
    }
    if (data.status !== 'success') return Response.json({ error: 'Payment status is not successful.' }, { status: 400 });
    const changed = await confirmOrderPayment(order, 'paystack');
    if (changed) {
      await sendOrderEmail(
        db,
        { ...order, paymentStatus: 'successful', stepIndex: 1 },
        'Payment received for your KiraVault order',
        'Your payment has been confirmed.',
        { required: true },
      );
    }
    return Response.json({ received: true });
  } catch {
    return Response.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
