export const TOAST_EVENT = 'kv:toast';

export function notifyToast(message) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: message }));
}
