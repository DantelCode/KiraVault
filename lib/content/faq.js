import { POINTS_RULES } from '../config';

export const topupFaq = [
  {
    q: 'About Mobile Legends: Bang Bang',
    a: 'Mobile Legends: Bang Bang is a 5v5 mobile MOBA. Team up with friends, pick your heroes and fight for the win. Diamonds are the in-game currency used for skins, heroes and more.',
  },
  {
    q: 'How do I top up?',
    a: 'Enter your User ID and Zone ID, pick a bundle, choose how you want to pay and add your email. Press the pay button and your items are sent straight to your game account. You do not need an account with us.',
  },
  {
    q: 'Where do I find my User ID and Zone ID?',
    a: 'Open Mobile Legends and tap your avatar in the top-left corner. Your User ID and Zone ID are shown under your name, for example ID 12345678 and Zone 1234.',
  },
  {
    q: 'How fast will I get my items?',
    a: 'Most orders arrive within minutes. Occasionally there can be a short delay when game servers are busy. You can follow progress any time from your order page.',
  },
  {
    q: 'Can I cancel or get a refund?',
    a: 'Top-ups are delivered directly to your game account, so delivered orders cannot be cancelled or refunded. Please double-check your IDs before you pay. See our Terms & Conditions for details.',
  },
  {
    q: 'Which payment methods can I use?',
    a: 'The methods available for your region are listed at checkout. Choose the one that suits you best.',
  },
];

export const pointsFaq = [
  {
    q: 'What are KiraVault Points?',
    a: `Points are our cashback rewards. Every time you buy while signed in you earn points worth ${POINTS_RULES.earnPercent}% of what you paid. Points carry a real money value that comes off your next order.`,
  },
  {
    q: 'How do I earn points?',
    a: 'Sign in, then complete any purchase. You can see how many points an order will earn before you pay, and the points appear in your balance once the order is complete.',
  },
  {
    q: 'How do I spend points?',
    a: 'Turn on "Use my points" at checkout, or switch on auto-spend on this page. Points can cover part of an order or the whole thing if you have enough.',
  },
  {
    q: 'Do points expire?',
    a: `Your balance expires after ${POINTS_RULES.expiryDays} days without any points activity. Earning or spending points restarts the timer for your whole balance, so regular top-ups keep it alive.`,
  },
  {
    q: 'Can I transfer points to a friend?',
    a: 'No. Points stay tied to your account and cannot be transferred or exchanged for cash.',
  },
  {
    q: 'Who do I contact if something looks wrong?',
    a: 'Send us a message from the footer or email our support team. Include your order number so we can help faster.',
  },
];
