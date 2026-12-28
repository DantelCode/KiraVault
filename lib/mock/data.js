// Sample data for the browser mock. Delete lib/mock/ once your backend is live
// (and set NEXT_PUBLIC_USE_MOCK=true). Prices are placeholders.

export const PRODUCTS = [
  { id: 'mlbb-86', kind: 'diamonds', name: '86 Diamonds', price: 1650, inStock: true, top: true },
  { id: 'mlbb-172', kind: 'diamonds', name: '172 Diamonds', price: 3300, inStock: true },
  { id: 'mlbb-257', kind: 'diamonds', name: '257 Diamonds', price: 4900, inStock: true, top: true },
  { id: 'mlbb-344', kind: 'diamonds', name: '344 Diamonds', price: 6500, inStock: true },
  { id: 'mlbb-429', kind: 'diamonds', name: '429 Diamonds', price: 8100, inStock: true },
  { id: 'mlbb-514', kind: 'diamonds', name: '514 Diamonds', price: 9700, inStock: true, top: true },
  { id: 'mlbb-706', kind: 'diamonds', name: '706 Diamonds', price: 13200, inStock: true },
  { id: 'mlbb-weekly-pass', kind: 'pass', name: 'Weekly Diamond Pass', price: 2495, inStock: false },
  { id: 'mlbb-twilight-pass', kind: 'pass', name: 'Twilight Pass', price: 19000, inStock: true, top: true },
];

export const PAYMENT_METHODS = [
  { id: 'card', label: 'Credit Card', hint: 'Demo only · no payment collected' },
  { id: 'bank', label: 'Bank Transfer', hint: 'Demo only · no payment collected' },
  { id: 'wallet', label: 'Mobile Wallet', hint: 'Demo only · no payment collected' },
  { id: 'crypto', label: 'Crypto', hint: 'Demo only · no payment collected' },
];

// code -> percent off
export const PROMOS = { KIRA10: 10 };

export const seedDb = () => ({
  user: null,
  autoSpend: true,
  orders: [
    {
      id: 'KV-7K01MB88PFY1',
      date: '2026-10-09T08:12:00.000Z',
      subtotal: 2495,
      total: 2495,
      paid: 2495,
      items: [
        {
          productId: 'mlbb-weekly-pass',
          name: 'Weekly Diamond Pass',
          quantity: 1,
          price: 2495,
          playerId: '123456789',
          zoneId: '1234',
        },
      ],
      email: 'player@example.com',
      paymentMethod: 'Bank transfer',
      paymentStatus: 'successful',
      stepIndex: 3,
    },
    {
      id: 'KV-5L7HOSMKR5G2',
      date: '2026-10-02T17:40:00.000Z',
      subtotal: 4900,
      total: 4900,
      paid: 4900,
      items: [
        {
          productId: 'mlbb-257',
          name: '257 Diamonds',
          quantity: 1,
          price: 4900,
          playerId: '123456789',
          zoneId: '1234',
        },
      ],
      email: 'player@example.com',
      paymentMethod: 'Debit / credit card',
      paymentStatus: 'successful',
      stepIndex: 3,
    },
  ],
  history: [
    { id: 'h2', type: 'earned', amount: 49, orderId: 'KV-5L7HOSMKR5G2', date: '2026-10-02T17:41:00.000Z' },
    { id: 'h1', type: 'earned', amount: 25, orderId: 'KV-7K01MB88PFY1', date: '2026-10-09T08:13:00.000Z' },
  ],
});
