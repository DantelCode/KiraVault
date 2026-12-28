import { getDb, sendOrderEmail } from '@/lib/server/db';
import { requireAdmin, setupError } from '@/lib/server/admin';

export async function PATCH(request, { params }) {
  const access = await requireAdmin();
  if (access.error) return access.error;
  try {
    const { id } = await params;
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON request.' }, { status: 400 });
    }
    const stepIndex = Number(body.stepIndex);
    if (!Number.isInteger(stepIndex) || stepIndex < 1 || stepIndex > 3) {
      return Response.json({ error: 'Order progress must be between payment confirmed and delivered.' }, { status: 400 });
    }
    const db = await getDb();
    const order = await db.collection('orders').findOne({ _id: id });
    if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });
    if (order.paymentStatus !== 'successful') {
      return Response.json({ error: 'Order progress cannot advance until the payment provider confirms payment.' }, { status: 409 });
    }
    await db.collection('orders').updateOne({ _id: id }, { $set: { stepIndex, updatedAt: new Date().toISOString() } });
    const updated = { ...order, stepIndex };
    if (stepIndex !== order.stepIndex) {
      await sendOrderEmail(db, { ...updated, _id: id }, 'Your KiraVault order was updated', `Your order is now: ${['Awaiting payment', 'Payment confirmed', 'Delivery in process', 'Order delivered'][stepIndex]}.`);
    }
    const { _id, ...result } = updated;
    return Response.json({ id: _id, ...result });
  } catch (error) {
    return setupError(error);
  }
}
