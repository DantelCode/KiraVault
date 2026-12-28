import { getDb } from '@/lib/server/db';
import { requireAdmin, setupError } from '@/lib/server/admin';
import { ensureProducts, validProduct } from '@/lib/server/products';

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
    const existing = await (await ensureProducts(await getDb())).findOne({ _id: id });
    if (!existing) return Response.json({ error: 'Product not found.' }, { status: 404 });
    const updated = {
      id,
      kind: body.kind ?? existing.kind,
      name: typeof body.name === 'string' ? body.name.trim() : existing.name,
      price: body.price === undefined ? existing.price : Number(body.price),
      inStock: body.inStock === undefined ? existing.inStock : Boolean(body.inStock),
      top: body.top === undefined ? Boolean(existing.top) : Boolean(body.top),
    };
    if (!validProduct(updated)) return Response.json({ error: 'Provide a valid product name, kind and positive whole-number NGN price.' }, { status: 400 });
    const collection = await ensureProducts(await getDb());
    await collection.updateOne({ _id: id }, { $set: { ...updated, updatedAt: new Date().toISOString() } });
    return Response.json(updated);
  } catch (error) {
    return setupError(error);
  }
}

export async function DELETE(request, { params }) {
  const access = await requireAdmin();
  if (access.error) return access.error;
  try {
    const { id } = await params;
    const collection = await ensureProducts(await getDb());
    const result = await collection.updateOne({ _id: id }, { $set: { inStock: false, deletedAt: new Date().toISOString() } });
    if (!result.matchedCount) return Response.json({ error: 'Product not found.' }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) {
    return setupError(error);
  }
}
