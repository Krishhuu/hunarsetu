const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const message = payload?.detail || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

export const api = {
  getHealth: () => request('/api/health'),
  getMembers: () => request('/api/members'),
  getOffers: (params = {}, signal) => {
    const searchParams = new URLSearchParams();
    if (params.search && params.search.trim()) {
      searchParams.set('search', params.search.trim());
    }
    if (params.category) {
      searchParams.set('category', params.category);
    }
    if (params.level) {
      searchParams.set('level', params.level);
    }
    if (params.mentor_id) {
      searchParams.set('mentor_id', String(params.mentor_id));
    }
    if (params.sort && params.sort !== 'default') {
      searchParams.set('sort', params.sort);
    }
    const qs = searchParams.toString();
    return request(`/api/offers${qs ? `?${qs}` : ''}`, { signal });
  },
  createOffer: (payload) =>
    request('/api/offers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createBooking: (payload) =>
    request('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getBookings: (memberId, signal) =>
    request(`/api/bookings?member_id=${encodeURIComponent(memberId)}`, { signal }),
  getMentorBookings: (memberId, signal) =>
    request(`/api/bookings?member_id=${encodeURIComponent(memberId)}&role=mentor`, { signal }),
  getCancelPreview: (bookingId, memberId, signal) =>
    request(
      `/api/bookings/${encodeURIComponent(bookingId)}/cancel-preview?member_id=${encodeURIComponent(memberId)}`,
      { signal }
    ),
  cancelBooking: (bookingId, memberId) =>
    request(`/api/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ member_id: memberId }),
    }),
  completeBooking: (bookingId, memberId) =>
    request(`/api/bookings/${encodeURIComponent(bookingId)}/complete`, {
      method: 'POST',
      body: JSON.stringify({ member_id: memberId }),
    }),
  rateBooking: (bookingId, memberId, score) =>
    request(`/api/bookings/${encodeURIComponent(bookingId)}/rating`, {
      method: 'POST',
      body: JSON.stringify({ member_id: memberId, score }),
    }),
  getWallet: (memberId, signal) =>
    request(`/api/wallet/${encodeURIComponent(memberId)}`, { signal }),
  getWalletLedger: (memberId, signal) =>
    request(`/api/wallet/${encodeURIComponent(memberId)}/ledger`, { signal }),
  resetDemo: (token) =>
    request('/api/demo/reset', {
      method: 'POST',
      headers: token ? { 'X-Demo-Reset-Token': token } : {},
    }),
};
