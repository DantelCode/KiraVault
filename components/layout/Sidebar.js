'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Avatar from '@/components/ui/Avatar';
import SkButton from '@/components/sakuga/SkButton';
import {
  ChevronRightIcon,
  CloseIcon,
  CoinIcon,
  LogOutIcon,
  MonitorIcon,
  MoonIcon,
  ReceiptIcon,
  SunIcon,
  UserIcon,
  MailIcon,
} from '@/components/icons';
import { useAuth } from '@/context/auth';
import { useLocale } from '@/context/locale';
import { useTheme } from '@/context/theme';
import { money } from '@/lib/format';
import * as pointsService from '@/lib/services/points';

const THEMES = [
  { id: 'system', Icon: MonitorIcon },
  { id: 'light', Icon: SunIcon },
  { id: 'dark', Icon: MoonIcon },
];

export default function Sidebar({ onClose, onSupport }) {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { t } = useLocale();
  const [points, setPoints] = useState(null);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    pointsService
      .summary()
      .then((result) => active && setPoints(result))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSignOut = async () => {
    await signOut();
    onClose();
    router.push('/');
  };

  return (
    <>
      <div className="scrim is-open" onClick={onClose} aria-hidden="true" />
      <aside className="sidebar is-open" aria-label="Menu">
        <div className="sidebar__top">
          <span className="logo">KiraVault</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('menu.close')}>
            <CloseIcon />
          </button>
        </div>

        {user ? (
          <>
            <div className="sidebar__user">
              <Avatar name={user.name} size={52} />
              <div>
                <strong>{user.name}</strong>
                <span className="muted">{user.email}</span>
              </div>
            </div>

            <nav className="sidebar__nav">
              <Link href="/points" className="sidebar__link">
                <CoinIcon size={26} />
                <span>
                  {t('menu.points')}
                  <small>{points ? `${points.balance} pts · ${money(points.value)}` : '…'}</small>
                </span>
                <ChevronRightIcon size={18} />
              </Link>
              <Link href="/account" className="sidebar__link">
                <UserIcon size={22} />
                <span>{t('menu.personal')}</span>
                <ChevronRightIcon size={18} />
              </Link>
              <Link href="/orders" className="sidebar__link">
                <ReceiptIcon size={22} />
                <span>{t('menu.orders')}</span>
                <ChevronRightIcon size={18} />
              </Link>
              {user.isAdmin && (
                <Link href="/admin" className="sidebar__link">
                  <UserIcon size={22} />
                  <span>Store administration</span>
                  <ChevronRightIcon size={18} />
                </Link>
              )}
            </nav>
          </>
        ) : (
          <div className="sidebar__guest">
            <strong>{t('menu.guest')}</strong>
            <p className="muted">{t('menu.guestHint')}</p>
            <SkButton
              onClick={() => {
                onClose();
                router.push('/signin');
              }}
            >
              {t('nav.signin')}
            </SkButton>
          </div>
        )}

        <nav className="sidebar__nav" aria-label="Support">
          <button
            type="button"
            className="sidebar__link sidebar__link--button"
            onClick={() => {
              onClose();
              onSupport();
            }}
          >
            <MailIcon size={22} />
            <span>{t('menu.support')}</span>
            <ChevronRightIcon size={18} />
          </button>
        </nav>

        <div className="sidebar__section">
          <p className="sidebar__label">{t('menu.theme')}</p>
          <div className="seg" role="radiogroup" aria-label={t('menu.theme')}>
            {THEMES.map(({ id, Icon }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={theme === id}
                className={`seg__btn ${theme === id ? 'is-on' : ''}`}
                onClick={() => setTheme(id)}
              >
                <Icon size={16} />
                {t(`theme.${id}`)}
              </button>
            ))}
          </div>
        </div>

        {user && (
          <button type="button" className="sidebar__signout" onClick={handleSignOut}>
            <LogOutIcon size={18} /> {t('menu.signout')}
          </button>
        )}
      </aside>
    </>
  );
}
