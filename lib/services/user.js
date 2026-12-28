import { API_URL, USE_MOCK } from '../config';
import { request } from '../api/http';
import * as mock from '../mock/api';

// patch: any of { name, username, email, phone }
export const update = (patch) =>
  USE_MOCK ? mock.updateUser(patch) : request('/api/user', { method: 'PATCH', body: patch });

// Social providers usually need a redirect; adapt to your backend's flow.
export function link(provider) {
  if (USE_MOCK) return mock.linkAccount(provider);
  if (provider === 'password') {
    return request('/api/user/linked-accounts/password', { method: 'POST' });
  }
  window.location.assign(`${API_URL}/api/user/linked-accounts/${provider}/start`);
  return new Promise(() => {});
}

export const unlink = (provider) =>
  USE_MOCK
    ? mock.unlinkAccount(provider)
    : request(`/api/user/linked-accounts/${provider}`, { method: 'DELETE' });

export const remove = () =>
  USE_MOCK ? mock.deleteAccount() : request('/api/user', { method: 'DELETE' });
