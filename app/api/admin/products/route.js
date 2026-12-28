import { getDb } from '@/lib/server/db';
import { requireAdmin, setupError } from '@/lib/server/admin';
import { ensureProducts, validProduct } from '@/lib/server/products';

export async function GET() {
  const access = await requireAdmin();
  if (access.error) return access.error;
  try {
    const collection = await ensureProducts(await getDb());
    const products = await collection.find({}).sort({ name: 1 }).toArray();
    return Response.json(products.map(({ _id, ...product }) => ({ id: _id, ...product })));
  } catch (error) {
    return setupError(error);
  }
}

export async function POST(request) {
  const access = await requireAdmin();
  if (access.error) return access.error;
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON request.' }, { status: 400 });
    }
    const product = {
      id: typeof body.id === 'string' ? body.id.trim() : '',
      kind: body.kind,
      name: typeof body.name === 'string' ? body.name.trim() : '',
      price: Number(body.price),
      inStock: body.inStock !== false,
      top: Boolean(body.top),
    };
    if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(product.id) || !validProduct(product)) {
      return Response.json({ error: 'Provide a valid product ID, name, kind and positive whole-number NGN price.' }, { status: 400 });
    }
    const collection = await ensureProducts(await getDb());
    await collection.insertOne({ _id: product.id, ...product });
    return Response.json(product, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) return Response.json({ error: 'That product ID already exists.' }, { status: 409 });
    return setupError(error);
  }
}
