import { SITE } from '../config';

// Starter text only. Confirm actual processing, retention and legal bases with counsel.
export const privacyIntro = `This policy describes how ${SITE.name} handles personal information. The legal operator is currently a placeholder: [LEGAL BUSINESS NAME], [REGISTERED BUSINESS ADDRESS]. Contact: ${SITE.supportEmail}. Complete the business details and obtain privacy-law review before launch.`;

export const privacy = [
  {
    title: 'Information we process',
    body: ['Depending on how you use the storefront, we may process:'],
    list: [
      'Order and game-recipient data, including User ID, Zone ID, selected items, amount, order status and date.',
      'Contact details such as your email address and any name or phone information you choose to provide.',
      'Clerk account identifiers, authentication and organization-session information.',
      'Payment confirmations and transaction references from Paystack or NOWPayments. These providers handle payment credentials; KiraVault does not store full card or wallet credentials.',
      'Basic technical and security data, such as browser/device information, IP address and service logs.',
    ],
  },
  {
    title: 'How we use information',
    body: ['We use information to create and track orders, verify payment, provide customer accounts, respond to support requests, prevent abuse, meet legal/accounting duties and maintain the service.'],
  },
  {
    title: 'Order emails',
    body: ['Order emails are sent by Resend only if an administrator explicitly enables order email notifications in the protected admin settings. This setting defaults to off. When enabled and correctly configured, order email, product and status information may be sent to Resend for delivery.'],
  },
  {
    title: 'Service providers and international transfers',
    body: [
      'Clerk provides authentication; MongoDB Atlas may host order, product and store-setting data; Paystack and NOWPayments process payments; Resend may deliver enabled order emails; and hosting providers serve the application. We share only information needed for those services or required by law.',
      'These providers may process information in countries other than yours. Review their privacy information and configure appropriate safeguards and data-region choices before launch.',
    ],
  },
  {
    title: 'Cookies, local storage and retention',
    body: [
      'Authentication may use Clerk-managed cookies. The storefront also uses browser storage for preferences and, in mock mode, demo data. We retain order and payment records only as long as needed for service delivery, security, accounting and legal obligations, then delete or anonymise them where appropriate.',
    ],
  },
  {
    title: 'Security',
    body: ['We use reasonable technical and organisational safeguards. Provider secrets are intended to remain in server environment variables and are not editable in the admin interface. No internet service can guarantee absolute security.'],
  },
  {
    title: 'Privacy rights',
    body: [
      `Depending on your location, you may have rights to access, correct, delete, export, restrict or object to certain processing, and to complain to a regulator. Contact ${SITE.supportEmail} to make a request; we will respond according to applicable law.`,
      'Nigeria is the assumed primary-law context because prices are in NGN, including the Nigeria Data Protection Act and applicable regulations. This is only an assumption, not a limitation: all mandatory privacy and consumer rights in your jurisdiction continue to apply. Obtain qualified privacy counsel review before launch.',
    ],
  },
  {
    title: 'Children and changes',
    body: ['The service is not intended for young children. A parent or guardian may contact us about a child’s information. We may update this policy and will revise the date shown on the site.'],
  },
];
