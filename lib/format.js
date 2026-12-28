import { CURRENCY } from './config';

const moneyFmt = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: CURRENCY,
  maximumFractionDigits: 0,
});

export const money = (n) => moneyFmt.format(n ?? 0);

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export function maskEmail(email = '') {
  const [local = '', domain = ''] = email.split('@');
  const dot = domain.lastIndexOf('.');
  const host = dot > 0 ? domain.slice(0, dot) : domain;
  const tld = dot > 0 ? domain.slice(dot) : '';
  const head = local.slice(0, 2);
  const tail = local.length > 3 ? local.slice(-1) : '';
  return `${head}${'*'.repeat(Math.max(local.length - 3, 3))}${tail}@${host.slice(0, 1)}***${tld}`;
}

export function maskId(id = '') {
  const s = String(id);
  if (s.length < 6) return s;
  return `${s.slice(0, 2)}${'*'.repeat(s.length - 5)}${s.slice(-3)}`;
}

export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'K';
