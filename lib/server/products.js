import { PRODUCTS } from '@/lib/mock/data';

export async function ensureProducts(db) {
  const collection = db.collection('products');
  if ((await collection.countDocuments({ deletedAt: { $exists: false } })) === 0) {
    const docs = PRODUCTS.map((product) => ({ _id: product.id, ...product }));
    await collection.insertMany(docs, { ordered: false }).catch(() => {});
  }
  return collection;
}

export function validProduct(product) {
  return Boolean(
    product &&
    typeof product.name === 'string' && product.name.trim().length > 0 &&
    ['diamonds', 'pass'].includes(product.kind) &&
    Number.isSafeInteger(product.price) && product.price > 0 &&
    typeof product.inStock === 'boolean',
  );
}
