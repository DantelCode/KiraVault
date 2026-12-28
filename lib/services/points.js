import { USE_MOCK } from '../config';
import { request } from '../api/http';
import * as mock from '../mock/api';

// -> { balance, value, autoSpend, expiresAt | null }
export const summary = () => (USE_MOCK ? mock.pointsSummary() : request('/api/points'));

// -> [{ id, type: 'earned' | 'spent' | 'expired', amount, orderId, date }]
export const history = () => (USE_MOCK ? mock.pointsHistory() : request('/api/points/history'));

export const setAutoSpend = (enabled) =>
  USE_MOCK
    ? mock.setAutoSpend(enabled)
    : request('/api/points/auto-spend', { method: 'PATCH', body: { enabled } });
