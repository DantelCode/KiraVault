'use client';

import { useRef } from 'react';
import useHostEvents from './useHostEvents';

const VALUE_EVENTS = ['input', 'change'];

export default function SkTextarea({ defaultValue, onValueChange, ...attrs }) {
  const ref = useRef(null);

  useHostEvents(ref, VALUE_EVENTS, (el) => onValueChange?.(el.value ?? ''));

  return <sakuga-textarea ref={ref} value={defaultValue} {...attrs} />;
}
