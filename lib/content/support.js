export const SUPPORT_TOPICS = [
  {
    id: 'payment',
    label: 'Payment failed, pending, or charged more than once',
    orderId: 'optional',
    transactionReference: true,
    prevention: 'Check the order and bank status before retrying a pending payment. Share a transaction reference only; never send card numbers, security codes, passwords, or one-time codes.',
  },
  {
    id: 'delivery',
    label: 'Order is delayed or items were not received',
    orderId: 'required',
    gameDetails: true,
    prevention: 'Confirm the User ID and Zone ID in your game before paying, then check the order tracker before placing another order.',
  },
  {
    id: 'recipient',
    label: 'Wrong User ID or Zone ID on an order',
    orderId: 'required',
    gameDetails: true,
    prevention: 'Copy both IDs from your in-game profile and verify them on the order summary before checkout.',
  },
  {
    id: 'product',
    label: 'Wrong bundle, pass, or quantity',
    orderId: 'required',
    prevention: 'Review the selected bundle and total on the checkout summary before confirming your order.',
  },
  {
    id: 'refund',
    label: 'Refund or cancellation request',
    orderId: 'required',
    prevention: 'Check the order details before paying. Digital items may not be cancellable after delivery; support will review each request against the order and applicable consumer rights.',
  },
  {
    id: 'promo',
    label: 'Promo code or discount problem',
    promoCode: true,
    prevention: 'Check the code spelling, eligibility, and expiry, and confirm the discount appears in the total before placing the order.',
  },
  {
    id: 'points',
    label: 'Points balance, earning, or redemption',
    orderId: 'optional',
    prevention: 'Sign in to the account that placed the order and review the points balance and order history before checkout.',
  },
  {
    id: 'account',
    label: 'Sign-in, profile, or linked-account problem',
    prevention: 'Use the password reset flow for access issues. Never send your password, one-time code, or recovery credentials to support.',
  },
  {
    id: 'technical',
    label: 'Website, checkout, or technical problem',
    pageUrl: true,
    prevention: 'Check your connection and try a single refresh. Include the page and what you were doing, but remove private details from screenshots.',
  },
  {
    id: 'privacy',
    label: 'Privacy, personal-data, or account-deletion request',
    prevention: 'Share only the information needed to identify your request. Do not include passwords, one-time codes, payment security codes, or identity documents unless support specifically provides a secure process.',
  },
  {
    id: 'other',
    label: 'Something else',
    orderId: 'optional',
    prevention: 'Include the relevant order number if there is one, and never include passwords, one-time codes, or full payment credentials.',
  },
];
