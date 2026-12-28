import { getDb } from '@/lib/server/db';
import { setupError } from '@/lib/server/admin';
import { requireCustomer } from '@/lib/server/customer';

export async function GET() {
  const access = await requireCustomer();
  if (access.error) return access.error;
  try {
    const history = await (await getDb())
      .collection('pointsHistory')
      .find({ userId: access.userId })
      .sort({ date: -1 })
      .limit(100)
      .toArray();
    return Response.json(
      history.map(({ _id, userId, ...entry }) => ({ id: _id, ...entry })),
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return setupError(error);
  }
}
