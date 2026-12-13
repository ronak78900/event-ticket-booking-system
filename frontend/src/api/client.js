const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

function extractErrorMessage(data, fallback) {
  if (!data) return fallback;
  if (typeof data.detail === 'string') return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail.map((item) => item.msg || String(item)).join(', ');
  }
  return fallback;
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = extractErrorMessage(
      data,
      `Request failed with status ${response.status}`
    );
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const authApi = {
  register: (payload) =>
    request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) =>
    request('/api/auth/login', { method: 'POST', body: payload }),
  me: (token) => request('/api/auth/me', { token }),
};

export const eventsApi = {
  list: (token, includePast = false) =>
    request(`/api/events?include_past=${includePast}`, { token }),
  search: (token, filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        params.set(key, String(value));
      }
    });
    const qs = params.toString();
    return request(`/api/events/search${qs ? `?${qs}` : ''}`, { token });
  },
  create: (token, payload) =>
    request('/api/events', { method: 'POST', body: payload, token }),
  update: (token, eventId, payload) =>
    request(`/api/events/${eventId}`, { method: 'PUT', body: payload, token }),
  remove: (token, eventId) =>
    request(`/api/events/${eventId}`, { method: 'DELETE', token }),
  addSeats: (token, eventId, seats) =>
    request(`/api/events/${eventId}/add-seats`, {
      method: 'POST',
      body: { seats },
      token,
    }),
  book: (token, eventId, tickets) =>
    request(`/api/events/${eventId}/book`, {
      method: 'POST',
      body: { tickets },
      token,
    }),
};

export const bookingsApi = {
  myBookings: (token) => request('/api/bookings/me', { token }),
  cancel: (token, bookingId) =>
    request(`/api/bookings/${bookingId}/cancel`, { method: 'POST', token }),
};
