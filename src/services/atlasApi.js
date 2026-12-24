const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error('Server did not return valid JSON.');
  }

  if (!response.ok || data?.ok === false) {
    throw new Error(data?.error || `Request failed with status ${response.status}`);
  }

  return data;
}

export const atlasApi = {
  checkHealth() {
    return requestJson('/health');
  },

  getContent() {
    return requestJson('/content');
  },

  getBookings() {
    return requestJson('/bookings');
  },

  createBooking(bookingData) {
    return requestJson('/bookings', {
      method: 'POST',
      body: JSON.stringify(bookingData)
    });
  },

  updateBookingStatus(id, status) {
    return requestJson('/bookings', {
      method: 'PATCH',
      body: JSON.stringify({ id, status })
    });
  },

  updateBookingAmount(id, amount) {
    return requestJson('/bookings', {
      method: 'PATCH',
      body: JSON.stringify({ id, total: amount, estimatedTotal: amount })
    });
  },

  deleteBooking(id) {
    return requestJson(`/bookings?id=${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  getInquiries() {
    return requestJson('/inquiries');
  },

  createInquiry(inquiryData) {
    return requestJson('/inquiries', {
      method: 'POST',
      body: JSON.stringify(inquiryData)
    });
  },

  getCatalog(category = '') {
    const query = category ? `?category=${encodeURIComponent(category)}` : '';
    return requestJson(`/catalog${query}`);
  }
};
