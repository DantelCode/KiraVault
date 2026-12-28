// Browser-only stand-in for the backend. Every function mirrors a service in
// lib/services and resolves the same shapes documented in README.md.
import { POINTS_RULES } from '../config';
import { SUPPORT_TOPICS } from '../content/support';
import { PAYMENT_METHODS, PRODUCTS, PROMOS, seedDb } from './data';

const KEY = 'kv-mock-db';
const wait = (ms = 200) => new Promise((r) => setTimeout(r, ms));
const rand = (n) => Math.random().toString(36).slice(2, 2 + n).toUpperCase();

function fail(message, status = 400) {
  const e = new Error(message);
  e.status = status;
  throw e;
}

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return seedDb();
}

function write(db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {}
  return db;
}

const balanceOf = (db) =>
  db.history.reduce((sum, h) => sum + (h.type === 'earned' ? h.amount : -h.amount), 0);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function makeUser({ name, username, email, provider }) {
  return {
    id: `u_${rand(8)}`,
    name: name || email.split('@')[0],
    username: username || email.split('@')[0],
    email,
    phone: '',
    linked: [provider],
  };
}

// ---------- auth ----------
export async function getSession() {
  await wait(80);
  return read().user;
}

export async function signIn({ email, password }) {
  await wait();
  if (!EMAIL_RE.test(email || '')) fail('Enter a valid email address.');
  if ((password || '').length < 8) fail('Incorrect email or password.', 401);
  const db = read();
  if (!db.user || db.user.email !== email) db.user = makeUser({ email, provider: 'password' });
  write(db);
  return db.user;
}

export async function signUp({ name, username, email, password }) {
  await wait();
  if (!name?.trim()) fail('Enter your name.');
  if (!EMAIL_RE.test(email || '')) fail('Enter a valid email address.');
  if ((password || '').length < 8) fail('Password must be at least 8 characters.');
  const db = read();
  db.user = makeUser({ name: name.trim(), username: username?.trim(), email, provider: 'password' });
  write(db);
  return db.user;
}

export async function signInWithProvider(provider) {
  await wait();
  const db = read();
  if (!db.user) db.user = makeUser({ name: 'Kira Player', email: `player@${provider}.example`, provider });
  write(db);
  return db.user;
}

export async function signOut() {
  await wait(80);
  const db = read();
  db.user = null;
  write(db);
}

export async function requestPasswordReset({ email }) {
  await wait();
  if (!EMAIL_RE.test(email || '')) fail('Enter a valid email address.');
  return { ok: true };
}

// ---------- user ----------
export async function updateUser(patch) {
  await wait();
  const db = read();
  if (!db.user) fail('Not signed in.', 401);
  if (patch.email && !EMAIL_RE.test(patch.email)) fail('Enter a valid email address.');
  db.user = { ...db.user, ...patch };
  write(db);
  return db.user;
}

export async function linkAccount(provider) {
  await wait();
  const db = read();
  if (!db.user) fail('Not signed in.', 401);
  if (!db.user.linked.includes(provider)) db.user.linked.push(provider);
  write(db);
  return db.user;
}

export async function unlinkAccount(provider) {
  await wait();
  const db = read();
  if (!db.user) fail('Not signed in.', 401);
  if (db.user.linked.length <= 1) fail('Keep at least one way to sign in.');
  db.user.linked = db.user.linked.filter((p) => p !== provider);
  write(db);
  return db.user;
}

export async function deleteAccount() {
  await wait();
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

// ---------- catalog ----------
export async function listProducts() {
  await wait();
  return PRODUCTS;
}

export async function topSelling() {
  await wait(80);
  return PRODUCTS.filter((p) => p.top);
}

export async function searchProducts(q) {
  await wait(80);
  const needle = q.toLowerCase();
  return PRODUCTS.filter((p) => `${p.name} ${p.kind}`.toLowerCase().includes(needle));
}

export async function listPaymentMethods() {
  await wait(80);
  return PAYMENT_METHODS;
}

export async function validatePromo({ code, email }) {
  await wait();
  const normalizedCode = (code || '').trim().toUpperCase();
  const percent = PROMOS[normalizedCode];
  const db = read();
  const customerEmail = (email || db.user?.email || '').trim().toLowerCase();
  const alreadyUsed = (db.promoRedemptions || []).some((entry) =>
    entry.code === normalizedCode &&
    ((db.user?.id && entry.userId === db.user.id) || (customerEmail && entry.email === customerEmail)),
  );
  if (alreadyUsed) {
    return { valid: false, percent: 0, message: 'This coupon has already been used with your account or email.' };
  }
  return percent
    ? { valid: true, percent, message: `${percent}% off applied.` }
    : { valid: false, percent: 0, message: 'That code is not valid.' };
}

// ---------- orders ----------
export async function listOrders() {
  await wait();
  return [...read().orders].sort((a, b) => new Date(b.date) - new Date(a.date));
}

export async function getOrder(id) {
  await wait(120);
  const order = read().orders.find((o) => o.id === id);
  if (!order) fail('Order not found.', 404);
  return order;
}

export async function createOrder(payload) {
  await wait(700);
  const db = read();
  const product = PRODUCTS.find((p) => p.id === payload.productId);
  if (!product || !product.inStock) fail('This item is currently unavailable.');
  const percent = PROMOS[(payload.promoCode || '').trim().toUpperCase()] || 0;
  const promoCode = (payload.promoCode || '').trim().toUpperCase();
  const customerEmail = (payload.email || db.user?.email || '').trim().toLowerCase();
  db.promoRedemptions ||= [];
  const alreadyUsed = promoCode && db.promoRedemptions.some((entry) =>
    entry.code === promoCode &&
    ((db.user?.id && entry.userId === db.user.id) || (customerEmail && entry.email === customerEmail)),
  );
  if (alreadyUsed) fail('This coupon has already been used with your account or email.', 409);
  const afterPromo = product.price - Math.round((product.price * percent) / 100);
  const { pointValue, earnPercent } = POINTS_RULES;
  const usedPoints =
    payload.usePoints && db.user
      ? Math.min(balanceOf(db), Math.floor(afterPromo / pointValue))
      : 0;
  const paid = afterPromo - usedPoints * pointValue;
  const method = PAYMENT_METHODS.find((m) => m.id === payload.paymentMethod);
  if (paid > 0 && !method) fail('Choose a payment method.');

  const order = {
    id: `KV-${rand(12)}`,
    date: new Date().toISOString(),
    subtotal: product.price,
    totalBeforePoints: afterPromo,
    total: paid,
    paid,
    promoDiscount: product.price - afterPromo,
    pointsUsed: usedPoints,
    pointsDiscount: usedPoints * pointValue,
    promoCode: promoCode || null,
    items: [
      {
        productId: product.id,
        name: product.name,
        quantity: 1,
        price: product.price,
        playerId: payload.recipient.userId,
        zoneId: payload.recipient.zoneId,
      },
    ],
    email: payload.email,
    paymentMethod: paid > 0 ? method.label : 'Points',
    paymentStatus: 'successful',
    stepIndex: 3,
  };
  db.orders.push(order);
  if (promoCode) {
    db.promoRedemptions.push({
      code: promoCode,
      userId: db.user?.id || null,
      email: customerEmail,
      orderId: order.id,
    });
  }
  if (db.user) {
    if (usedPoints) db.history.unshift({ id: `h_${rand(6)}`, type: 'spent', amount: usedPoints, orderId: order.id, date: order.date });
    const earned = Math.floor((paid * earnPercent) / 100);
    if (earned) db.history.unshift({ id: `h_${rand(6)}`, type: 'earned', amount: earned, orderId: order.id, date: order.date });
  }
  write(db);
  return order;
}

// ---------- points ----------
export async function pointsSummary() {
  await wait(120);
  const db = read();
  const balance = balanceOf(db);
  const last = db.history.find((h) => h.type === 'earned');
  const expiresAt =
    balance > 0 && last
      ? new Date(new Date(last.date).getTime() + POINTS_RULES.expiryDays * 86400000).toISOString()
      : null;
  return { balance, value: balance * POINTS_RULES.pointValue, autoSpend: db.autoSpend, expiresAt };
}

export async function pointsHistory() {
  await wait(150);
  return read().history;
}

export async function setAutoSpend(enabled) {
  await wait(120);
  const db = read();
  db.autoSpend = Boolean(enabled);
  write(db);
  return { autoSpend: db.autoSpend };
}

export async function submitSupportRequest(payload) {
  await wait();
  if (!payload?.name?.trim()) fail('Enter your name.');
  if (!EMAIL_RE.test(payload.email || '')) fail('Enter a valid email address.');
  const topic = SUPPORT_TOPICS.find((item) => item.id === payload.topic);
  if (!topic || !payload.message?.trim()) fail('Choose a valid topic and describe the problem.');
  if (topic.orderId === 'required' && !payload.orderId?.trim()) fail('Enter the order ID.');
  if (topic.gameDetails && (!payload.gameUserId?.trim() || !payload.zoneId?.trim())) {
    fail('Enter both your Game User ID and Zone ID.');
  }
  return { ticketId: `DEMO-${rand(8)}`, delivered: false, saved: false };
}
