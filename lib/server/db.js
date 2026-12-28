import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
const options = {};
let clientPromise;

export async function getMongoClient() {
  if (!uri) throw new Error('MongoDB is not configured. Set MONGODB_URI.');
  if (!clientPromise) {
    const client = new MongoClient(uri, options);
    clientPromise = client.connect().catch((error) => {
      clientPromise = undefined;
      const message = String(error?.message || 'Unknown connection error')
        .replace(/mongodb(?:\+srv)?:\/\/[^@\s]+@/gi, 'mongodb://[redacted]@');
      console.error('[MongoDB] Connection failed.', {
        name: error?.name,
        code: error?.code,
        codeName: error?.codeName,
        message,
      });
      throw error;
    });
  }
  return clientPromise;
}

export async function getDb() {
  const client = await getMongoClient();
  return client.db(process.env.MONGODB_DB || 'kiravault');
}

export async function withMongoTransaction(work) {
  const client = await getMongoClient();
  const session = client.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = await work(client.db(process.env.MONGODB_DB || 'kiravault'), session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function getSettings(db) {
  const defaults = {
    _id: 'store',
    emailNotifications: false,
    payments: { card: false, bank: false, wallet: false, crypto: false },
  };
  await db.collection('settings').updateOne({ _id: 'store' }, { $setOnInsert: defaults }, { upsert: true });
  return db.collection('settings').findOne({ _id: 'store' });
}

export function providerAvailability() {
  const paystack = Boolean(process.env.PAYSTACK_SECRET_KEY);
  const nowpayments = Boolean(process.env.NOWPAYMENTS_API_KEY && process.env.NOWPAYMENTS_IPN_SECRET);
  const resend = Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);
  return {
    payments: { card: paystack, bank: paystack, wallet: paystack, crypto: nowpayments },
    email: resend,
  };
}

export function paymentMethods(settings, availability = providerAvailability()) {
  const definitions = [
    { id: 'card', label: 'Debit / credit card', hint: 'Pay securely with your card' },
    { id: 'bank', label: 'Bank transfer', hint: 'Pay from your banking app' },
    { id: 'wallet', label: 'Mobile wallet', hint: 'Pay with a supported wallet' },
    { id: 'crypto', label: 'Crypto', hint: 'Pay with supported coins' },
  ];
  return definitions.filter((method) => availability.payments[method.id] && settings.payments?.[method.id] === true);
}

export async function sendOrderEmail(db, order, subject, message, { required = false } = {}) {
  try {
    const settings = await getSettings(db);
    if ((!required && settings.emailNotifications !== true) || !providerAvailability().email || !order.email) return;

    const progress = ['Awaiting payment', 'Payment confirmed', 'Delivery in process', 'Order delivered'];
    const receipt = [
      `Order: ${order._id}`,
      `Status: ${progress[order.stepIndex] || order.paymentStatus || 'Processing'}`,
      `Items: ${order.items?.map((item) => item.name).join(', ') || 'Digital top-up'}`,
      `Subtotal: NGN ${Number(order.subtotal || 0).toLocaleString('en-NG')}`,
      order.promoDiscount ? `Promo discount: -NGN ${Number(order.promoDiscount).toLocaleString('en-NG')}` : null,
      order.pointsUsed ? `Points used: ${order.pointsUsed}` : null,
      `${order.paymentStatus === 'successful' ? 'Amount paid' : 'Amount due'}: NGN ${Number(order.paid || 0).toLocaleString('en-NG')}`,
    ].filter(Boolean).join('\n');
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL,
        to: [order.email],
        subject,
        text: `${message}\n\n${receipt}\nTrack: ${process.env.SITE_URL || ''}/orders/${order._id}`,
      }),
    });
    if (!response.ok) {
      console.error('[Email] Provider request failed.', {
        orderId: order._id,
        status: response.status,
      });
    }
  } catch (error) {
    console.error('[Email] Settings lookup or provider delivery failed.', {
      orderId: order._id,
      name: error?.name,
      code: error?.code,
    });
  }
}
