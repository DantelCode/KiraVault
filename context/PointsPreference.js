'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './auth';
import * as pointsService from '@/lib/services/points';
import { notifyToast } from '@/lib/notifications';

const PointsPreferenceContext = createContext(null);

export function PointsPreferenceProvider({ children }) {
  const { user, ready } = useAuth();
  const [autoSpend, setAutoSpendState] = useState(null);
  const [error, setError] = useState('');
  const confirmed = useRef(null);
  const generation = useRef(0);
  const revision = useRef(0);
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    const currentGeneration = ++generation.current;
    revision.current += 1;
    confirmed.current = null;
    setAutoSpendState(null);
    setError('');

    if (!ready || !user?.id) return undefined;

    let active = true;
    pointsService.summary()
      .then((summary) => {
        if (!active || generation.current !== currentGeneration) return;
        confirmed.current = Boolean(summary.autoSpend);
        setAutoSpendState(confirmed.current);
      })
      .catch(() => {
        if (active && generation.current === currentGeneration) {
          const message = 'Could not load your points preference.';
          setError(message);
          notifyToast(message);
        }
      });

    return () => {
      active = false;
      if (generation.current === currentGeneration) generation.current += 1;
    };
  }, [ready, user?.id]);

  const setAutoSpend = useCallback((enabled) => {
    if (confirmed.current === null) return;

    const value = Boolean(enabled);
    const currentGeneration = generation.current;
    const currentRevision = ++revision.current;
    setAutoSpendState(value);
    setError('');

    queue.current = queue.current.then(async () => {
      if (generation.current !== currentGeneration) return;
      try {
        await pointsService.setAutoSpend(value);
        if (generation.current === currentGeneration) confirmed.current = value;
      } catch (saveError) {
        console.error('Could not save the points preference.', saveError);
        if (generation.current === currentGeneration && revision.current === currentRevision) {
          setAutoSpendState(confirmed.current);
          const message = 'Could not save that setting. Please try again.';
          setError(message);
          notifyToast(message);
        }
      }
    });
  }, []);

  const value = useMemo(
    () => ({ autoSpend, setAutoSpend, error }),
    [autoSpend, setAutoSpend, error],
  );

  return (
    <PointsPreferenceContext.Provider value={value}>
      {children}
    </PointsPreferenceContext.Provider>
  );
}

export function usePointsPreference() {
  const value = useContext(PointsPreferenceContext);
  if (!value) {
    throw new Error('usePointsPreference must be used inside PointsPreferenceProvider.');
  }
  return value;
}
