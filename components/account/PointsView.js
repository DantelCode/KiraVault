'use client';

import { usePointsPreference } from '@/context/PointsPreference';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Faq from '@/components/ui/Faq';
import PageHeader from '@/components/ui/PageHeader';
import SkButton from '@/components/sakuga/SkButton';
import SkInput from '@/components/sakuga/SkInput';
import SkToggle from '@/components/sakuga/SkToggle';
import { CoinIcon } from '@/components/icons';
import { useRequireAuth } from '@/context/auth';
import { POINTS_RULES } from '@/lib/config';
import { pointsFaq } from '@/lib/content/faq';
import { formatDate, money } from '@/lib/format';
import * as pointsService from '@/lib/services/points';

const TYPE_LABEL = { earned: 'Points earned', spent: 'Points used', expired: 'Points expired' };

export default function PointsView() {
  const { autoSpend, setAutoSpend } = usePointsPreference();
  const router = useRouter();
  const { user } = useRequireAuth();
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState(null);
  const [historyQuery, setHistoryQuery] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    import('@/components/sakuga/tooltip.js').catch((loadError) => {
      console.error('Failed to load the Sakuga tooltip component.', loadError);
    });
  }, []);

  useEffect(() => {
    if (user) pointsService.summary().then(setSummary).catch(() => setError('Could not load your points.'));
  }, [user]);

  const toggleHistory = async () => {
    const next = !showHistory;
    setShowHistory(next);
    if (next && !history) {
      try {
        setHistory(await pointsService.history());
      } catch {
        setError('Could not load your history.');
      }
    }
  };

  const changeAutoSpend = async (enabled) => {
    if (!summary) return;
    const previous = summary.autoSpend;
    setSummary({ ...summary, autoSpend: enabled });
    setError('');
    try {
      await setAutoSpend(enabled);
    } catch {
      setSummary({ ...summary, autoSpend: previous });
      setError('Could not save that setting. Please try again.');
    }
  };

  const visibleHistory = useMemo(() => {
    if (!history) return [];
    const query = historyQuery.trim().toLowerCase();
    if (!query) return history;
    return history.filter((item) =>
      `${TYPE_LABEL[item.type] || item.type} ${item.orderId || ''}`.toLowerCase().includes(query),
    );
  }, [history, historyQuery]);

  return (
    <div className="container container--narrow points-page">
      <header className="points-heading">
        <div>
          <PageHeader title="Points" />
        </div>
      </header>

      <section className="points-hero">
        <div className="points-hero__top">
          <div className="points-hero__label">
            <span className="points-coin"><CoinIcon size={34} /></span>
            <span>AVAILABLE BALANCE</span>
          </div>
          <sakuga-tooltip
            text={`Earn ${POINTS_RULES.earnPercent}% back on orders. Each point is worth ${money(POINTS_RULES.pointValue)}.`}
            label="How points work"
            style={{ marginTop: 0 }}
          />
        </div>
        <div className="points-hero__balance">
          <strong>{summary ? summary.balance.toLocaleString() : '–'}</strong>
          <span>PTS</span>
        </div>
        <div className="points-hero__bottom">
          <p>{summary ? `Worth ${money(summary.value)}` : 'Loading your rewards…'} • {summary?.expiresAt && `Use by ${formatDate(summary.expiresAt)}`}</p>
        </div>
        <div className="points-hero__actions">
          <SkButton variant="secondary" onClick={toggleHistory}>
            {showHistory ? 'Hide history' : 'View history'}
          </SkButton>
          <SkButton onClick={() => router.push('/')}>Earn points</SkButton>
        </div>
      </section>

      <section className="points-autospend">
        <div className="points-autospend__copy">
          <p className="profile-eyebrow">CHECKOUT PREFERENCE</p>
          <h2>Auto-spend points</h2>
          <p className="muted">Apply your balance automatically to eligible orders.</p>
        </div>
        <div className="points-autospend__control">
          <span>{autoSpend === null ? 'Loading…' : autoSpend ? 'On' : 'Off'}</span>
          {summary && (
            <SkToggle
              label=""
              checked={autoSpend ?? Boolean(summary.autoSpend)}
              disabled={autoSpend === null}
              onCheckedChange={changeAutoSpend}
              aria-label="Automatically spend points at checkout"
              style={{ margin: 0 }}
            />
          )}
        </div>
      </section>

      {error && <p className="form-error" role="alert">{error}</p>}

      {showHistory && (
        <section className="points-history" aria-label="Points history">
          <div className="points-history__heading">
            <div>
              <p className="profile-eyebrow">YOUR ACTIVITY</p>
              <h2>Points history</h2>
            </div>
            {history?.length > 0 && (
              <div className="points-history__search">
                <SkInput type="search" placeholder="Search order or activity" onValueChange={setHistoryQuery} />
              </div>
            )}
          </div>
          {!history ? (
            <p className="muted">Loading your activity…</p>
          ) : history.length === 0 ? (
            <p className="muted">No activity yet. Your points will appear here after your first order.</p>
          ) : visibleHistory.length === 0 ? (
            <p className="muted">No activity matches your search.</p>
          ) : (
            <ul>
              {visibleHistory.map((item) => (
                <li key={item.id}>
                  <span className={`points-history__icon points-history__icon--${item.type}`} aria-hidden="true">
                    {item.type === 'earned' ? '+' : item.type === 'spent' ? '−' : '·'}
                  </span>
                  <span className="points-history__description">
                    <strong>{TYPE_LABEL[item.type] ?? item.type}</strong>
                    <small>{item.orderId ? `Order ${item.orderId} · ` : ''}{formatDate(item.date)}</small>
                  </span>
                  <strong className={`points-history__amount points-history__amount--${item.type}`}>
                    {item.type === 'earned' ? '+' : '−'}{item.amount}
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <Faq title="Rewards FAQ" items={pointsFaq} />
    </div>
  );
}
