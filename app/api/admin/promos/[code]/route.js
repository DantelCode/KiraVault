import { getDb } from '@/lib/server/db';
import { requireAdmin, setupError } from '@/lib/server/admin';

export async function PATCH(request, { params }) {
  const access = await requireAdmin();
  if (access.error) return access.error;
  try {
    const { code } = await params;
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON request.' }, { status: 400 });
    }
    if (typeof body?.active !== 'boolean') {
      return Response.json({ error: 'Provide a valid active status.' }, { status: 400 });
    }

    const collection = (await getDb()).collection('promos');
    const result = await collection.updateOne(
      { _id: code.toUpperCase() },
      { $set: { active: body.active, updatedAt: new Date().toISOString() } },
    );
    if (!result.matchedCount) return Response.json({ error: 'Promo code not found.' }, { status: 404 });
    return Response.json({ code: code.toUpperCase(), active: body.active });
  } catch (error) {
    return setupError(error);
  }
}
