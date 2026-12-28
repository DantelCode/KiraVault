import { API_URL } from '../config';

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

// Single place that talks to your backend. Cookies are sent so you can use
// httpOnly session cookies. To use bearer tokens instead, add the header here.
export async function request(path, { method = 'GET', body, signal } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(data?.error || data?.message || res.statusText || 'Request failed', res.status, data);
  }
  return data;
}
