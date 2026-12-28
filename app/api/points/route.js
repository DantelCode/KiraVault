import { getDb } from '@/lib/server/db';
import { setupError } from '@/lib/server/admin';
import { requireCustomer } from '@/lib/server/customer';
import { pointsSummary } from '@/lib/server/points';

export async function GET() {
  const access = await requireCustomer();
  if (access.error) return access.error;
  try {
    const summary = await pointsSummary(await getDb(), access.userId);
    return Response.json(summary, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return setupError(error);
  }
}
