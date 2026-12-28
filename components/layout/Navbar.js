'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Avatar from '@/components/ui/Avatar';
import SkButton from '@/components/sakuga/SkButton';
import SearchPanel from './SearchPanel';
import Sidebar from './Sidebar';
import SupportDialog from '@/components/support/SupportDialog';
import { CloseIcon, GlobeIcon, MenuIcon, SearchIcon } from '@/components/icons';
import { useAuth } from '@/context/auth';
import { useLocale } from '@/context/locale';
import { LOCALES } from '@/lib/i18n';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, ready } = useAuth();
  const { t, locale, setLocale } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [logoIntro, setLogoIntro] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleLoaderGone = () => setLogoIntro(true);
    window.addEventListener('kv:loader-gone', handleLoaderGone, { once: true });
    if (!document.querySelector('.loader')) handleLoaderGone();
    return () => window.removeEventListener('kv:loader-gone', handleLoaderGone);
  }, []);

  return (
    <>
    <header className="nav">
      <div className="container nav__row">
        <Link
          href="/"
          className={`logo nav__logo${logoIntro ? ' nav__logo--intro' : ''}`}
          aria-label="KiraVault home"
        >
          {'KiraVault'.split('').map((letter, index) => (
            <span key={index} aria-hidden="true" style={{ animationDelay: `${index * 55}ms` }}>
              {letter}
            </span>
          ))}
        </Link>

        <div className="nav__actions">
          <button
            type="button"
            className="icon-btn"
            aria-label={t('nav.search')}
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((o) => !o)}
          >
            {searchOpen ? <CloseIcon /> : <SearchIcon />}
          </button>

          <label className="lang">
            <GlobeIcon size={18} />
            <span className="sr-only">{t('nav.language')}</span>
            <select value={locale} onChange={(e) => setLocale(e.target.value)}>
              {LOCALES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>

          {!ready ? (
            <span className="nav__slot" />
          ) : user ? (
            <button
              type="button"
              className="avatar-btn"
              onClick={() => setMenuOpen(true)}
              aria-label={t('nav.menu')}
            >
              <Avatar name={user.name} size={38} />
            </button>
          ) : (
            <>
              <button
                type="button"
                className="icon-btn nav__menu"
                onClick={() => setMenuOpen(true)}
                aria-label={t('nav.menu')}
              >
                <MenuIcon />
              </button>
              <SkButton onClick={() => router.push('/signin')}>{t('nav.signin')}</SkButton>
            </>
          )}
        </div>
      </div>

      {searchOpen && <SearchPanel onClose={() => setSearchOpen(false)} />}
    </header>
    {menuOpen && (
      <Sidebar
        onClose={() => setMenuOpen(false)}
        onSupport={() => setSupportOpen(true)}
      />
    )}
    <SupportDialog open={supportOpen} onClose={() => setSupportOpen(false)} />
    </>
  );
}
