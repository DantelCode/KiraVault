'use client';

import { useEffect } from 'react';

// <sakuga-progress>. Drive it with `ref.current.set(0..1)`.
export default function SkProgress({ label, ref, ...attrs }) {
  useEffect(() => {
    import('./progress.js').catch((error) => {
      console.error('Failed to load the Sakuga progress component.', error);
    });
  }, []);

  return <sakuga-progress ref={ref} label={label} {...attrs} />;
}
