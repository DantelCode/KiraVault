import { USE_MOCK } from '../config';
import { request } from '../api/http';
import * as mock from '../mock/api';

// Product: { id, kind: 'diamonds' | 'pass', name, price, inStock, top? }
export const listProducts = () =>
  USE_MOCK ? mock.listProducts() : request('/api/catalog/mlbb/products');

export const topSelling = () =>
  USE_MOCK ? mock.topSelling() : request('/api/catalog/top-selling');

export const search = (q) =>
  USE_MOCK ? mock.searchProducts(q) : request(`/api/catalog/search?q=${encodeURIComponent(q)}`);

// PaymentMethod: { id, label, hint }
export const listPaymentMethods = () =>
  USE_MOCK ? mock.listPaymentMethods() : request('/api/payments/methods');

// -> { valid, percent, message }
export const validatePromo = (data) =>
  USE_MOCK ? mock.validatePromo(data) : request('/api/promos/validate', { method: 'POST', body: data });
