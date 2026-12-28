export const SITE = {
  name: 'KiraVault',
  description:
    'KiraVault is a fast and friendly top-up shop for Mobile Legends: Bang Bang. Buy diamonds and passes in seconds, with or without an account, and earn points on every order.',
  devYear: 2026,
  supportEmail: process.env.SUPPORT_EMAIL || 'support@your-domain.com',
  lastUpdated: 'November 22, 2026',
};

export const API_URL = process.env.NEXT_PUBLIC_API_URL || '';
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

export const CURRENCY = 'NGN';

// Defaults shown in the Points FAQ. Keep in sync with your backend rules.
export const POINTS_RULES = {
  earnPercent: 1, // % of the amount paid returned as points
  pointValue: 1, // 1 point = 1 unit of currency
  expiryDays: 90, // days of inactivity before the balance expires
};
