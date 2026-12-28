'use client';

import { useEffect, useRef } from 'react';
import useHostEvents from './useHostEvents';

const VALUE_EVENTS = ['input', 'change'];
const KEY_EVENTS = ['keydown'];

// <sakuga-input>, uncontrolled: set the start value with `defaultValue` and
// read changes with `onValueChange`. Remount with a `key` to reset it.
export default function SkInput({ defaultValue, onValueChange, onEnter, autoFocus, ...attrs }) {
  const ref = useRef(null);

  useHostEvents(ref, VALUE_EVENTS, (el) => onValueChange?.(el.value ?? ''));
  useHostEvents(ref, KEY_EVENTS, (_el, e) => {
    if (e.key === 'Enter') onEnter?.();
  });

  useEffect(() => {
    if (!autoFocus) return undefined;
    let live = true;
    customElements.whenDefined('sakuga-input').then(() => {
      if (live) ref.current?.focus?.();
    });
    return () => {
      live = false;
    };
  }, [autoFocus]);

  return <sakuga-input ref={ref} value={defaultValue} {...attrs} />;
}
