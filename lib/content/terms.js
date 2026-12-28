import { SITE } from '../config';

// Starter text only. Obtain qualified local counsel before launch.
export const termsIntro = `Welcome to ${SITE.name}. These Terms govern your use of our website and purchases of digital top-ups. By using the service or placing an order, you agree to these Terms, subject to all mandatory consumer rights that apply where you live.`;

export const terms = [
  {
    title: 'Business identity and governing-law assumption',
    body: [
      `${SITE.name} is a working brand name. The legal business name, registered address and registration number are placeholders that must be completed before launch: [LEGAL BUSINESS NAME], [REGISTERED BUSINESS ADDRESS], [REGISTRATION NUMBER OR “NOT APPLICABLE”].`,
      'Nigeria is the assumed primary jurisdiction because this storefront prices in NGN. Nigerian law is not a substitute for any mandatory consumer protection, privacy, refund or other rights that apply in another country. This assumption and all legal text require review by qualified counsel before launch.',
    ],
  },
  {
    title: 'Using the service',
    body: ['You may place an order without an account. Optional customer accounts and sign-in are provided by Clerk.'],
    list: [
      'You must be old enough to enter a binding contract where you live, or have a parent or guardian approve the purchase.',
      'Provide accurate order details, including the game User ID, Zone ID and a working email address.',
      'Do not abuse the service, use payment credentials without authorization, attempt fraud or interfere with the website.',
    ],
  },
  {
    title: 'Orders, payment and delivery',
    body: [
      'The server checks product availability and price when you place an order. An order requiring payment is not treated as paid until the selected payment provider confirms it. Orders are delivered to the game account identified at checkout, usually within minutes, but provider, game-server or network delays can occur.',
      'Card, bank-transfer and mobile-money payments are processed through Paystack when configured. Cryptocurrency checkout is provided separately by NOWPayments when configured. We do not store full card or wallet credentials. Provider terms may also apply.',
      'We may pause or cancel an order where payment fails, information is inaccurate, or fraud is reasonably suspected. If a refund is due, it will be handled under applicable law and the payment provider’s process.',
    ],
  },
  {
    title: 'Prices and promotions',
    body: ['Prices are displayed in NGN unless clearly stated otherwise. The applicable price is verified by our server at checkout. Promo codes may have conditions, limits or expiry dates and can be refused if invalid or abused.'],
  },
  {
    title: 'Refunds and mandatory rights',
    body: [
      'Digital content may be supplied promptly after payment. Any cancellation, withdrawal or refund rules for digital content depend on the law that applies to you and the facts of the order. Nothing in these Terms removes, limits or waives a consumer right that cannot legally be excluded, including rights to remedies when an order is not delivered or is defective.',
      `If you believe you paid but did not receive the top-up, contact ${SITE.supportEmail} with the order number so we can investigate. We will not use a general “digital items are non-refundable” rule to override mandatory statutory rights.`,
    ],
  },
  {
    title: 'Points and account features',
    body: ['Points and account-dependent benefits are subject to the rules displayed in the relevant feature. Live checkout must not apply a points discount unless the server has verified the balance and redemption.'],
  },
  {
    title: 'Third-party services and game trademarks',
    body: [
      'Clerk provides account sign-in; MongoDB Atlas may store order and catalogue records; Paystack and NOWPayments process payments; and Resend may send order emails only when the store administrator enables them. Availability depends on configuration and provider terms.',
      'KiraVault is an independent reseller and is not affiliated with or endorsed by Moonton or the Mobile Legends: Bang Bang publisher. Their names and marks belong to their respective owners.',
    ],
  },
  {
    title: 'Service availability and responsibility',
    body: ['We aim to keep the service reliable but cannot promise uninterrupted access. Nothing in these Terms excludes liability or consumer remedies that cannot legally be excluded or restricted.'],
  },
  {
    title: 'Changes and contact',
    body: [
      `We may update these Terms and will update the revision date when we do. Contact: [LEGAL BUSINESS NAME], [REGISTERED BUSINESS ADDRESS], ${SITE.supportEmail}. Replace all bracketed business placeholders and have these Terms reviewed by qualified counsel before launch.`,
    ],
  },
];
