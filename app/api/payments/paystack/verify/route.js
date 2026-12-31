import { getDb, sendOrderEmail } from '@/lib/server/db';
import { confirmOrderPayment, failOrderPayment } from '@/lib/server/payment-state';
import { setupError } from '@/lib/server/admin';

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid payment verification request.' }, { status: 400 });
  }

  const orderId = typeof body?.orderId === 'string' ? body.orderId : '';
  const reference = typeof body?.reference === 'string' ? body.reference : '';
  if (!orderId || !reference || orderId.length > 80 || reference.length > 128) {
    return Response.json({ error: 'A valid order ID and Paystack reference are required.' }, { status: 400 });
  }
  if (!process.env.PAYSTACK_SECRET_KEY) {
    return Response.json({ error: 'Paystack is not configured.' }, { status: 503 });
  }

  try {
    const db = await getDb();
    const orders = db.collection('orders');
    const order = await orders.findOne({ _id: orderId, provider: 'paystack' });
    if (!order) return Response.json({ error: 'Paystack order not found.' }, { status: 404 });
    if (reference !== order.providerReference) {
      return Response.json({ error: 'The Paystack reference does not match this order.' }, { status: 400 });
    }
    if (order.paymentStatus === 'successful') {
      return Response.json({ paymentStatus: 'successful', transactionId: order.transactionId || null });
    }
    if (order.paymentStatus !== 'pending') {
      return Response.json({ paymentStatus: order.paymentStatus }, { status: 409 });
    }

    let response;
    try {
      response = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }, cache: 'no-store' },
      );
    } catch (error) {
      console.error('[Paystack] Transaction verification request failed.', {
        orderId,
        name: error?.name,
        code: error?.code,
      });
      return Response.json({ error: 'Paystack could not be reached to verify this payment.' }, { status: 502 });
    }

    const result = await response.json().catch(() => null);
    const transaction = result?.data;
    if (!response.ok || result?.status !== true || !transaction) {
      console.error('[Paystack] Transaction verification was rejected.', {
        orderId,
        status: response.status,
      });
      return Response.json({ error: 'Paystack could not verify this transaction.' }, { status: 502 });
    }
    if (
      transaction.reference !== order.providerReference ||
      transaction.currency !== 'NGN' ||
      transaction.amount !== Math.round(order.paid * 100)
    ) {
      return Response.json({ error: 'The verified payment does not match the order amount or currency.' }, { status: 409 });
    }

    if (transaction.status !== 'success') {
      if (transaction.status === 'failed') {
        await failOrderPayment(orderId, 'paystack');
      }
      return Response.json({ paymentStatus: transaction.status === 'failed' ? 'failed' : 'pending' }, { status: 202 });
    }
    if (transaction.id === undefined || transaction.id === null) {
      return Response.json({ error: 'Paystack did not return a transaction ID.' }, { status: 502 });
    }

    const transactionId = String(transaction.id);
    const confirmed = await confirmOrderPayment(order, 'paystack', {
      providerPaymentId: transactionId,
      transactionId,
    });
    if (confirmed) {
      await sendOrderEmail(
        db,
        {
          ...order,
          paymentStatus: 'successful',
          stepIndex: 1,
          providerPaymentId: transactionId,
          transactionId,
        },
        'Payment received for your KiraVault order',
        'Your payment has been confirmed.',
        { required: true },
      );
    }
    const updated = await orders.findOne({ _id: orderId });
    return Response.json({
      paymentStatus: updated?.paymentStatus || 'pending',
      transactionId: updated?.transactionId || null,
    });
  } catch (error) {
    return setupError(error);
  }
}
