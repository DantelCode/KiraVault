'use client';

import { useEffect, useRef } from 'react';

// Listens to DOM events on a Sakuga element. The handler always sees the latest
// props; pass a module-level array for `events` so it stays stable.
export default function useHostEvents(ref, events, handler) {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const listener = (e) => latest.current?.(el, e);
    events.forEach((name) => el.addEventListener(name, listener));
    return () => events.forEach((name) => el.removeEventListener(name, listener));
  }, [ref, events]);
}
