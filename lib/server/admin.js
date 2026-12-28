import { auth } from '@clerk/nextjs/server';
import { getDb } from '@/lib/server/db';

export async function requireAdmin() {
  if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return { error: Response.json({ error: 'Clerk is not configured. Add the Clerk server and publishable keys.' }, { status: 503 }) };
  }
  const session = await auth();
  if (!session.userId) {
    return { error: Response.json({ error: 'Sign in required.' }, { status: 401 }) };
  }
  try {
    const user = await (await getDb()).collection('users').findOne({
      _id: session.userId,
      role: 'admin',
    });
    if (!user) return { error: Response.json({ error: 'Administrator access required.' }, { status: 403 }) };
  } catch (error) {
    return { error: setupError(error) };
  }
  return { userId: session.userId };
}

export function setupError(error) {
  const message = error?.message || '';
  if (message.includes('MongoDB is not configured')) {
    return Response.json({ error: message }, { status: 503 });
  }
  return Response.json({ error: 'The server integration is not configured or is temporarily unavailable.' }, { status: 503 });
}
