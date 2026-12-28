'use client';

import Link from 'next/link';
import { useLocale } from '@/context/locale';
import { SITE } from '@/lib/config';

export default function Footer() {
  const { t } = useLocale();
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__about">
          <span className="logo">{SITE.name}</span>
          <p>{t('footer.desc')}</p>
        </div>
        <nav className="footer__links" aria-label={t('footer.legal')}>
          <h2>{t('footer.legal')}</h2>
          <Link href="/terms">{t('footer.terms')}</Link>
          <Link href="/privacy">{t('footer.privacy')}</Link>
        </nav>
      </div>
      <div className="container footer__bottom">
        <p>
          © {SITE.devYear} {SITE.name}. {t('footer.rights')}
        </p>
        <p className="footer__fine">{t('footer.disclaimer')}</p>
      </div>
    </footer>
  );
}
