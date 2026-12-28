'use client';

import { useEffect, useRef } from 'react';
import { TOAST_EVENT } from '@/lib/notifications';

export default function ToastHost() {
  const toast = useRef(null);

  useEffect(() => {
    import('@/components/sakuga/toast.js').catch((error) => {
      console.error('Failed to load the Sakuga toast component.', error);
    });
    const showToast = (event) => {
      if (typeof event.detail === 'string') toast.current?.show?.(event.detail);
    };
    window.addEventListener(TOAST_EVENT, showToast);
    return () => window.removeEventListener(TOAST_EVENT, showToast);
  }, []);

  return <sakuga-toast className="app-toast" ref={toast} />;
}
