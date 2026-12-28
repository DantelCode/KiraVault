# KiraVault

Mobile Legends: Bang Bang top-up storefront built with Next.js 16 App Router, React 19, JavaScript and plain CSS. The recommended live stack is Next.js Route Handlers, Clerk, MongoDB Atlas, Paystack, NOWPayments and Resend.

## Run locally

```bash
npm install
copy .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app uses its server routes and MongoDB by default. Set `NEXT_PUBLIC_USE_MOCK=true` to use the browser-only demo; guest checkout, mock products, and mock orders do not contact providers or persist on the server. Customer account sign-in requires Clerk keys; the sign-in page explains the setup if they are absent.

Configure the required server-side variables below and leave `NEXT_PUBLIC_API_URL` empty so services use this app's Route Handlers. Never put secret keys in `NEXT_PUBLIC_*` variables, client code, or the admin UI. Do not edit or commit `.env.local`.

## Environment variables

| Variable | Required for | Where to obtain / configure |
| --- | --- | --- |
| `NEXT_PUBLIC_USE_MOCK` | Choose mock or live service calls | Defaults to `false`; set `true` for the browser-only demo. |
| `NEXT_PUBLIC_API_URL` | Optional external API base | Leave empty to use this app's Route Handlers. |
| `SITE_URL` | Provider callback and order links | Public site origin, e.g. `https://shop.example.com`. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Customer/admin sign-in | Clerk Dashboard → API Keys. It is intentionally public. |
| `CLERK_SECRET_KEY` | Server authentication checks | Clerk Dashboard → API Keys; server only. |
| `MONGODB_URI` | Products, orders and store settings | MongoDB Atlas connection string; allow the deployment network in Atlas. |
| `MONGODB_DB` | MongoDB database name | Defaults to `kiravault`. |
| `PAYSTACK_SECRET_KEY` | Card, bank-transfer and mobile-money checkout | Paystack Dashboard API keys; use test credentials until launch. |
| `NOWPAYMENTS_API_KEY` | Crypto checkout | NOWPayments account API key. |
| `NOWPAYMENTS_IPN_SECRET` | Verified crypto payment updates | Set the IPN secret in NOWPayments and use the exact same value here. |
| `RESEND_API_KEY` | Order email delivery | Resend API key. |
| `RESEND_FROM_EMAIL` | Order email delivery | Sender address/domain verified in Resend. |
| `BUSINESS_LEGAL_NAME` | Business/legal identity | Replace the placeholder with the actual legal entity name. |
| `BUSINESS_ADDRESS` | Business/legal identity | Replace with the registered business address. |
| `BUSINESS_REGISTRATION_NUMBER` | Business/legal identity | Replace with the registration number or “not applicable”. |
| `SUPPORT_EMAIL` | Customer contact information | Replace with an actively monitored support address. |

Safe placeholders for all variables are in `.env.example`. The bracketed legal/business placeholders in the Terms and Privacy pages must be completed manually before launch.

## Provider and dashboard setup

### Clerk (authentication)

1. Create a Clerk application and configure only the sign-in methods you intend to support. Usernames, names, and contact email are KiraVault profile data stored in MongoDB, not Clerk profile fields. This consumer storefront does not use Organizations: disable Organizations in Clerk Dashboard → Organization settings so users are not prompted to create or join one.
2. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in the local/deployment secret manager.
3. This Next.js 16 project uses root `proxy.js` with `clerkMiddleware()`; server routes use Clerk `auth()`.
4. Clerk handles sign-in and session verification only. Admin roles are stored in the MongoDB `users` collection; after the intended administrator signs in once, set `role: "admin"` on the user document whose `_id` is that user's Clerk ID. Admin pages and APIs verify that role on the server.
5. To collect a full name during sign-up, require first and last name in Clerk Dashboard and disable the Clerk username field. The built-in Clerk form follows those dashboard settings. KiraVault stores the resulting full name, app username, and contact email separately in MongoDB; users can manage the app username from the profile page.

### MongoDB Atlas

1. Create a database user and database; set `MONGODB_URI` and optionally `MONGODB_DB`.
2. Allow the application host in Atlas network access. Keep database credentials server-side.
3. Products are seeded from the built-in sample catalogue when the product collection is empty. The admin product editor can update products and soft-remove them (`inStock=false`, removal timestamp retained).
4. Customer profiles and roles, orders, support requests, products, global settings, points balances, points history, and points reservations are stored in MongoDB. Configure backups, retention, access controls and a production data region before accepting real customer data.
5. If changes are not persisting, confirm `NEXT_PUBLIC_USE_MOCK=false` in the local/deployment environment and restart or rebuild the app. A failed MongoDB connection is reported in the server log with the connection credentials redacted; also verify the Atlas network access list and database user's permissions.

### Paystack

1. Configure Paystack for your merchant account and set `PAYSTACK_SECRET_KEY` on the server.
2. In the Paystack dashboard, configure the webhook URL as `https://YOUR_DOMAIN/api/webhooks/paystack`.
3. Supported channels are card (`card`), bank transfer (`bank` and `bank_transfer`) and mobile money (`mobile_money`). The amount is computed from the server-verified NGN product price and sent in kobo (NGN subunits).
4. The storefront only lists channels that have server credentials **and** are enabled by an administrator. A signed Paystack webhook is required before an order is marked paid. Test in Paystack test mode before switching to live keys.
5. Set `SITE_URL` to the public HTTPS origin. The Paystack checkout return URL is generated per order as `https://YOUR_DOMAIN/orders/{orderId}`; configure the webhook independently as above.

### NOWPayments (crypto)

1. Configure a NOWPayments account, supported settlement/price currency and IPN secret; set `NOWPAYMENTS_API_KEY` and `NOWPAYMENTS_IPN_SECRET` on the server.
2. Configure `https://YOUR_DOMAIN/api/webhooks/nowpayments` as the IPN callback in the provider dashboard, using the same IPN secret.
3. The server verifies the `x-nowpayments-sig` HMAC before updating payment state and checks the order, NGN quote amount and currency. Configure and verify currency support with NOWPayments before enabling crypto.
4. Crypto is unavailable unless both credentials exist and an admin enables it. A browser redirect alone never marks an order paid.
5. Set `SITE_URL` to the public HTTPS origin of the deployed app. Checkout return URLs are generated as `https://YOUR_DOMAIN/orders/{orderId}`; the IPN webhook URL above is configured separately in NOWPayments.

### Resend order email

1. Verify a sender domain/address in Resend and configure `RESEND_API_KEY` plus `RESEND_FROM_EMAIL`.
2. Transactional emails for order placement and successful payment are sent whenever Resend is configured. Additional payment-failure and delivery-progress notifications are **off by default** in MongoDB; an administrator can enable them in protected store settings. Emails include the order reference, progress, item, discounts, points used, amount due/paid, and a tracking link.
3. Delivery is best-effort; provider secrets and errors are never returned by the admin UI.

## Admin and server routes

Sign in with the user whose MongoDB `users` record has `role: "admin"`, then visit `/admin`. The dashboard provides:

- email notification opt-in (default off);
- on/off controls for card, bank transfer, mobile wallet and crypto, gated by provider credentials;
- add/edit/soft-remove product controls; and
- order listing and delivery-progress updates; and
- time-limited, globally single-use promo code creation and activation.

Admin API routes re-check the Clerk user role for every operation. They cannot change payment state; only verified provider callbacks can do so. Main live routes include:

| Route | Purpose |
| --- | --- |
| `GET /api/catalog/mlbb/products` | Active server-side catalogue |
| `GET /api/payments/methods` | Enabled, credential-backed payment methods |
| `POST /api/orders` | Server-priced order and hosted payment initialization |
| `GET /api/orders`, `GET /api/orders/:id` | Signed-in order list and minimized public tracking status |
| `GET/PATCH/DELETE /api/account/profile` | Signed-in MongoDB profile read/edit and account deletion; Clerk is not used to write profile fields |
| `POST /api/support` | Validated support request stored in MongoDB |
| `/api/points` | Signed-in rewards summary |
| `/api/points/history` | Signed-in rewards history |
| `PATCH /api/points/auto-spend` | Signed-in auto-spend preference |
| `/api/admin/settings`, `/api/admin/products`, `/api/admin/orders` | Admin-only store controls |
| `/api/admin/promos` | Admin-only promo code creation and listing |
| `/api/admin/promos/:code` | Admin-only promo activation control |
| `POST /api/webhooks/paystack` | Paystack HMAC-verified payment events |
| `POST /api/webhooks/nowpayments` | NOWPayments IPN-signature-verified payment events |

Live checkout recalculates product price, promo, and points on the server; it does not trust a client total. The built-in mock/demo coupon is `KIRA10` (10% off); live coupon codes are created and listed in Store administration. Each live coupon can be redeemed once per customer (by Clerk user ID or guest email), locked while checkout is pending, and released if payment fails. Points balances and history are stored in MongoDB for signed-in users.

## Project structure

```text
app/                 storefront pages and Next.js Route Handlers
components/admin/    protected store administration UI
components/layout/   Navbar, Sidebar, Loader, SearchPanel and Footer
components/topup/    checkout flow
components/account/  customer account, order history and tracking views
components/sakuga/   Sakuga wrappers and component scripts
context/             Clerk-backed auth, theme and locale providers
lib/server/          MongoDB, provider availability and admin authorization
lib/services/        frontend data-service boundary
lib/mock/            browser-only demo data and behavior
lib/content/         FAQ, legal pages and support content
styles/globals.css   site and admin styling
```

## Legal and third-party notices

Nigeria is the stated **primary-law assumption** because prices are in NGN. It does not displace mandatory consumer or privacy rights elsewhere. Terms and Privacy are starter wording, include clearly marked legal/business placeholders, and require review by qualified local counsel before launch. Replace the legal name, address, registration details and support address before taking orders.

Sakuga VFX source is from [finktheartist/sakuga-vfx](https://github.com/finktheartist/sakuga-vfx), MIT License, Copyright Justin Finkelman 2026. See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for the license notice.
