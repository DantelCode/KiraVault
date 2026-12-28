import { USE_MOCK } from '../config';
import { request } from '../api/http';
import * as mock from '../mock/api';

// Order: { id, date, subtotal, total, paid, items[], email, paymentMethod,
//          paymentStatus, stepIndex (0-3) }
export const list = () => (USE_MOCK ? mock.listOrders() : request('/api/orders'));

// Works for guests too: the order id acts as the tracking link.
export const get = (id) =>
  USE_MOCK ? mock.getOrder(id) : request(`/api/orders/${encodeURIComponent(id)}`);

// payload: { productId, recipient: { userId, zoneId }, paymentMethod,
//            promoCode, usePoints, email }
// Your server must recompute prices, promo and points; never trust the client.
export const create = (payload) =>
  USE_MOCK ? mock.createOrder(payload) : request('/api/orders', { method: 'POST', body: payload });
