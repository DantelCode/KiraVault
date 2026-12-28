import { auth } from '@clerk/nextjs/server';

export async function requireCustomer() {
  if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return { error: Response.json({ error: 'Clerk is not configured. Add the Clerk server and publishable keys.' }, { status: 503 }) };
  }
  const session = await auth();
  if (!session.userId) return { error: Response.json({ error: 'Sign in required.' }, { status: 401 }) };
  return { userId: session.userId };
}
