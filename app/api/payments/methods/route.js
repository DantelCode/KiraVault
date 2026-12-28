import { getDb, getSettings, paymentMethods } from '@/lib/server/db';
import { setupError } from '@/lib/server/admin';

export async function GET() {
  try {
    const db = await getDb();
    return Response.json(paymentMethods(await getSettings(db)), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return setupError(error);
  }
}
