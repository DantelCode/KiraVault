import { API_URL, USE_MOCK } from '../config';
import { request } from '../api/http';
import * as mock from '../mock/api';

// Resolves the signed-in user, or null for guests.
export const getSession = () =>
  USE_MOCK ? mock.getSession() : request('/api/auth/session').catch(() => null);

export const signIn = (credentials) =>
  USE_MOCK ? mock.signIn(credentials) : request('/api/auth/signin', { method: 'POST', body: credentials });

export const signUp = (data) =>
  USE_MOCK ? mock.signUp(data) : request('/api/auth/signup', { method: 'POST', body: data });

export const signOut = () =>
  USE_MOCK ? mock.signOut() : request('/api/auth/signout', { method: 'POST' });

export const requestPasswordReset = (data) =>
  USE_MOCK
    ? mock.requestPasswordReset(data)
    : request('/api/auth/forgot-password', { method: 'POST', body: data });

// provider: 'google' | 'apple' | 'facebook'
// Real mode redirects to your backend's OAuth start URL, which should send the
// browser back to `next` once signed in.
export function signInWithProvider(provider, next = '/') {
  if (USE_MOCK) return mock.signInWithProvider(provider);
  window.location.assign(`${API_URL}/api/auth/oauth/${provider}?next=${encodeURIComponent(next)}`);
  return new Promise(() => {});
}
