'use client';

import { useEffect } from 'react';

// <sakuga-button>. Pass `variant="secondary"` for the lighter style.
// Use `ref.current.done()` to play the success check after an action finishes.
export default function SkButton({ children, variant, full, className = '', ref, ...rest }) {
  useEffect(() => {
    import('./button.js').catch((error) => {
      console.error('Failed to load the Sakuga button component.', error);
    });
  }, []);

  const cls = `${full ? 'sk-full ' : ''}${className}`.trim();
  return (
    <sakuga-button ref={ref} variant={variant} class={cls || undefined} {...rest}>
      {children}
    </sakuga-button>
  );
}
