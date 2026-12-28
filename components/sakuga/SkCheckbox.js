'use client';

import { useEffect, useRef } from 'react';
import useHostEvents from './useHostEvents';

const EVENTS = ['change', 'input'];

// <sakuga-checkbox>, uncontrolled: `defaultChecked` + `onCheckedChange`.
export default function SkCheckbox({ defaultChecked, onCheckedChange, label, ...attrs }) {
  const ref = useRef(null);

  useEffect(() => {
    import('./checkbox.js').catch((error) => {
      console.error('Failed to load the Sakuga checkbox component.', error);
    });
  }, []);

  useHostEvents(ref, EVENTS, (el) =>
    onCheckedChange?.(Boolean(el.checked ?? el.hasAttribute('checked'))),
  );

  return (
    <sakuga-checkbox ref={ref} label={label} checked={defaultChecked || undefined} {...attrs} />
  );
}
