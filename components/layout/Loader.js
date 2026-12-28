'use client';

import { useEffect, useRef, useState } from 'react';
import SkProgress from '@/components/sakuga/SkProgress';

// Full-screen loader that waits for the page, fonts and Sakuga controls.
export default function Loader() {
  const [phase, setPhase] = useState('loading'); // loading -> leaving -> gone
  const bar = useRef(null);

  useEffect(() => {
    let live = true;
    let leaveTimer;
    let goneTimer;
    const setBar = (value) => bar.current?.set?.(value);
    const progressReady = import('@/components/sakuga/progress.js')
      .then(() => customElements.whenDefined('sakuga-progress'))
      .catch((error) => {
        console.error('Failed to load the Sakuga progress component.', error);
      });

    const parts = [
      new Promise((resolve) =>
        document.readyState === 'complete'
          ? resolve()
          : window.addEventListener('load', resolve, { once: true }),
      ),
      document.fonts?.ready ?? Promise.resolve(),
      progressReady,
    ];

    progressReady.then(() => setBar(0.1));
    let finished = 0;
    parts.forEach((p) =>
      Promise.resolve(p).then(() => {
        finished += 1;
        setBar(0.1 + (0.9 * finished) / parts.length);
      }),
    );

    Promise.all(parts).then(() => {
      if (!live) return;
      setBar(1);
      leaveTimer = setTimeout(() => live && setPhase('leaving'), 800);
      goneTimer = setTimeout(() => live && setPhase('gone'), 1300);
    });

    return () => {
      live = false;
      clearTimeout(leaveTimer);
      clearTimeout(goneTimer);
    };
  }, []);

  useEffect(() => {
    if (phase === 'gone') window.dispatchEvent(new Event('kv:loader-gone'));
  }, [phase]);

  if (phase === 'gone') return null;

  return (
    <div
      className={`loader ${phase === 'leaving' ? 'loader--leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading KiraVault"
    >
      <div className="loader__box">
        <span className="logo logo--xl">KiraVault</span>
        <SkProgress ref={bar} label="Loading" />
        <p className="loader__hint">Powering up your vault…</p>
      </div>
    </div>
  );
}
