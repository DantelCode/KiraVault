import { randomUUID } from 'node:crypto';
import { auth } from '@clerk/nextjs/server';
import { SUPPORT_TOPICS } from '@/lib/content/support';
import { getDb } from '@/lib/server/db';
import { setupError } from '@/lib/server/admin';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LENGTHS = {
  name: 100,
  email: 254,
  orderId: 100,
  gameUserId: 32,
  zoneId: 32,
  transactionReference: 100,
  promoCode: 80,
  pageUrl: 2048,
  message: 2000,
};

function isOptionalText(value, maxLength) {
  return value === undefined || (typeof value === 'string' && value.length <= maxLength);
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid support request.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Invalid support request.' }, { status: 400 });
  }

  const topic = SUPPORT_TOPICS.find((item) => item.id === body.topic);
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!topic || !name || name.length > MAX_LENGTHS.name || !EMAIL_RE.test(email) || email.length > MAX_LENGTHS.email || !message || message.length > MAX_LENGTHS.message) {
    return Response.json({ error: 'Provide your name, a valid email, a topic, and a message.' }, { status: 400 });
  }

  for (const [field, maxLength] of Object.entries(MAX_LENGTHS)) {
    if (!isOptionalText(body[field], maxLength)) {
      return Response.json({ error: `The ${field} field is too long or invalid.` }, { status: 400 });
    }
  }
  if (topic.orderId === 'required' && !body.orderId?.trim()) {
    return Response.json({ error: 'Enter the order ID for this request.' }, { status: 400 });
  }
  if (topic.gameDetails && (!body.gameUserId?.trim() || !body.zoneId?.trim())) {
    return Response.json({ error: 'Enter both your Game User ID and Zone ID.' }, { status: 400 });
  }

  try {
    let userId = null;
    if (process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
      userId = (await auth()).userId || null;
    }

    const ticketId = `KV-SUP-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
    const supportRequest = {
      _id: ticketId,
      userId,
      name,
      email,
      topic: topic.id,
      message,
      createdAt: new Date().toISOString(),
    };
    for (const field of Object.keys(MAX_LENGTHS)) {
      if (field !== 'name' && field !== 'email' && field !== 'message' && typeof body[field] === 'string' && body[field].trim()) {
        supportRequest[field] = body[field].trim();
      }
    }
    await (await getDb()).collection('supportRequests').insertOne(supportRequest);
    return Response.json({ ticketId, delivered: false, saved: true }, { status: 201 });
  } catch (error) {
    return setupError(error);
  }
}
