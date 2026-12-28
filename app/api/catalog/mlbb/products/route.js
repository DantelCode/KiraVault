import { getDb } from '@/lib/server/db';
import { ensureProducts } from '@/lib/server/products';
import { setupError } from '@/lib/server/admin';

export async function GET() {
  try {
    const db = await getDb();
    const collection = await ensureProducts(db);
    const products = await collection.find({ inStock: true, deletedAt: { $exists: false } }).sort({ name: 1 }).toArray();
    return Response.json(products.map(({ _id, ...product }) => ({ id: _id, ...product })), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return setupError(error);
  }
}
