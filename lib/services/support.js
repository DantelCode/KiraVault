import { USE_MOCK } from '../config';
import { request } from '../api/http';
import * as mock from '../mock/api';

// -> { ticketId, delivered }; the backend must validate and safely route the request.
export const submitRequest = (data) =>
  USE_MOCK
    ? mock.submitSupportRequest(data)
    : request('/api/support', { method: 'POST', body: data });
