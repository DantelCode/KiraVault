'use client';

import { useEffect, useRef } from 'react';
import useHostEvents from './useHostEvents';

const EVENTS = ['change', 'input'];

// <sakuga-toggle>, supports controlled `checked` and uncontrolled `defaultChecked`.
export default function SkToggle({ checked, defaultChecked, onCheckedChange, label, ...attrs }) {
  const ref = useRef(null);

  useEffect(() => {
    import('./toggle.js').catch((error) => {
      console.error('Failed to load the Sakuga toggle component.', error);
    });
  }, []);

  useHostEvents(ref, EVENTS, (el) =>
    onCheckedChange?.(Boolean(el.checked ?? el.hasAttribute('checked'))),
  );

  const initialChecked = checked === undefined ? Boolean(defaultChecked) : Boolean(checked);

  useEffect(() => {
    if (!ref.current || ref.current.hasAttribute('checked') === initialChecked) return;
    if (initialChecked) ref.current.setAttribute('checked', '');
    else ref.current.removeAttribute('checked');
  }, [initialChecked]);

  return (
    <sakuga-toggle ref={ref} label={label} {...attrs} />
  );
}
