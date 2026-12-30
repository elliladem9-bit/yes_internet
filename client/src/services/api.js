import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5050/api';
export const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export const resolveMediaUrl = (url) =>
  typeof url === 'string' && url.startsWith('/uploads/') ? `${API_ORIGIN}${url}` : url;

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 25000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('yi_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiErr = error?.response?.data?.error;
    const detailsText = Array.isArray(apiErr?.details)
      ? apiErr.details.map((d) => `${d.field ? `${d.field}: ` : ''}${d.message}`).join(' · ')
      : '';
    const message =
      (detailsText ? `${apiErr?.message || 'Validation failed'} (${detailsText})` : apiErr?.message) ||
      error?.response?.data?.message ||
      error?.message ||
      'Request failed';
    return Promise.reject({
      status: error?.response?.status || 0,
      code: error?.response?.data?.error?.code || 'NETWORK_ERROR',
      details: error?.response?.data?.error?.details,
      message,
    });
  }
);

export const authService = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data.data),
  me: () => api.get('/auth/me').then((r) => r.data.data.user),
  updateMe: (payload) => api.patch('/auth/me', payload).then((r) => r.data.data.user),
  changePassword: (payload) => api.post('/auth/change-password', payload).then((r) => r.data),
};

export const catalogService = {
  listDestinations: (params) => api.get('/destinations', { params }).then((r) => r.data),
  getDestination: (idOrSlug) => api.get(`/destinations/${idOrSlug}`).then((r) => r.data.data),
  createDestination: (payload) => api.post('/destinations', payload).then((r) => r.data.data),
  updateDestination: (id, payload) => api.patch(`/destinations/${id}`, payload).then((r) => r.data.data),
  deleteDestination: (id) => api.delete(`/destinations/${id}`).then((r) => r.data),

  listOffers: (params) => api.get('/offers', { params }).then((r) => r.data),
  getOffer: (idOrSlug) => api.get(`/offers/${idOrSlug}`).then((r) => r.data.data),
  createOffer: (payload) => api.post('/offers', payload).then((r) => r.data.data),
  updateOffer: (id, payload) => api.patch(`/offers/${id}`, payload).then((r) => r.data.data),
  deleteOffer: (id) => api.delete(`/offers/${id}`).then((r) => r.data),
};

export const hotelService = {
  list: (params) => api.get('/hotels', { params }).then((r) => r.data),
  get: (idOrSlug) => api.get(`/hotels/${idOrSlug}`).then((r) => r.data.data),
  create: (payload) => api.post('/hotels', payload).then((r) => r.data.data),
  update: (id, payload) => api.patch(`/hotels/${id}`, payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/hotels/${id}`).then((r) => r.data),
  addRoom: (hotelId, payload) => api.post(`/hotels/${hotelId}/rooms`, payload).then((r) => r.data.data),
  updateRoom: (roomId, payload) => api.patch(`/hotels/rooms/${roomId}`, payload).then((r) => r.data.data),
  deleteRoom: (roomId) => api.delete(`/hotels/rooms/${roomId}`).then((r) => r.data),
  images: (hotelId) => api.get(`/hotels/${hotelId}/images`).then((r) => r.data),
  searchImages: (hotelId, payload = {}) =>
    api.post(`/hotels/${hotelId}/search-images`, payload).then((r) => r.data),
  addImage: (hotelId, payload) => api.post(`/hotels/${hotelId}/images`, payload).then((r) => r.data.data),
  updateImage: (hotelId, imageId, payload) =>
    api.put(`/hotels/${hotelId}/images/${imageId}`, payload).then((r) => r.data.data),
  removeImage: (hotelId, imageId) =>
    api.delete(`/hotels/${hotelId}/images/${imageId}`).then((r) => r.data),
};

export const promotionService = {
  active: (params) => api.get('/promotions/active', { params }).then((r) => r.data),
  listAll: () => api.get('/admin/promotions').then((r) => r.data),
  create: (payload) => api.post('/admin/promotions', payload).then((r) => r.data.data),
  update: (id, payload) => api.put(`/admin/promotions/${id}`, payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/admin/promotions/${id}`).then((r) => r.data),
  toggle: (id) => api.patch(`/admin/promotions/${id}/toggle`).then((r) => r.data.data),
};

export const hotelReservationService = {
  create: (payload) => api.post('/hotel-reservations', payload).then((r) => r.data.data),
  my: (params) => api.get('/hotel-reservations/my', { params }).then((r) => r.data),
  listAll: (params) => api.get('/hotel-reservations', { params }).then((r) => r.data),
  getById: (id) => api.get(`/hotel-reservations/${id}`).then((r) => r.data.data),
  updateStatus: (id, payload) => api.patch(`/hotel-reservations/${id}/status`, payload).then((r) => r.data.data),
  cancel: (id, payload) => api.post(`/hotel-reservations/${id}/cancel`, payload).then((r) => r.data.data),
};

export const flightService = {
  options: () => api.get('/flights/options').then((r) => r.data.data),
  airlines: () => api.get('/flights/airlines').then((r) => r.data.data),
  createAirline: (payload) => api.post('/flights/airlines', payload).then((r) => r.data.data),
  list: (params) => api.get('/flights', { params }).then((r) => r.data),
  get: (id) => api.get(`/flights/${id}`).then((r) => r.data.data),
  create: (payload) => api.post('/flights', payload).then((r) => r.data.data),
  update: (id, payload) => api.patch(`/flights/${id}`, payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/flights/${id}`).then((r) => r.data),
};

export const flightReservationService = {
  create: (payload) => api.post('/flight-reservations', payload).then((r) => r.data.data),
  my: (params) => api.get('/flight-reservations/my', { params }).then((r) => r.data),
  listAll: (params) => api.get('/flight-reservations', { params }).then((r) => r.data),
  getById: (id) => api.get(`/flight-reservations/${id}`).then((r) => r.data.data),
  updateStatus: (id, payload) => api.patch(`/flight-reservations/${id}/status`, payload).then((r) => r.data.data),
  cancel: (id, payload) => api.post(`/flight-reservations/${id}/cancel`, payload).then((r) => r.data.data),
};

export const favoriteService = {
  list: () => api.get('/favorites').then((r) => r.data.data),
  check: (itemType, itemId) =>
    api.get(`/favorites/check/${itemType}/${itemId}`).then((r) => r.data.data),
  add: (itemType, itemId) => api.post('/favorites', { itemType, itemId }).then((r) => r.data.data),
  removeItem: (itemType, itemId) =>
    api.delete(`/favorites/item/${itemType}/${itemId}`).then((r) => r.data),
  removeById: (id) => api.delete(`/favorites/${id}`).then((r) => r.data),
};

export const reviewService = {
  list: (params) => api.get('/reviews', { params }).then((r) => r.data),
  create: (payload) => api.post('/reviews', payload).then((r) => r.data.data),
  updateStatus: (id, payload) => api.patch(`/reviews/${id}/status`, payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/reviews/${id}`).then((r) => r.data),
};

export const bookingService = {
  create: (payload) => api.post('/bookings', payload).then((r) => r.data.data),
  my: (params) => api.get('/bookings/my', { params }).then((r) => r.data),
  listAll: (params) => api.get('/bookings', { params }).then((r) => r.data),
  getById: (id) => api.get(`/bookings/${id}`).then((r) => r.data.data),
  updateStatus: (id, payload) => api.patch(`/bookings/${id}/status`, payload).then((r) => r.data.data),
  cancel: (id, payload) => api.post(`/bookings/${id}/cancel`, payload).then((r) => r.data.data),
};

export const paymentService = {
  my: (params) => api.get('/payments/my', { params }).then((r) => r.data),
  listAll: (params) => api.get('/payments', { params }).then((r) => r.data),
  simulate: (payload) => api.post('/payments/simulate', payload).then((r) => r.data.data),
  updateStatus: (id, payload) => api.patch(`/payments/${id}/status`, payload).then((r) => r.data.data),
};

export const userService = {
  list: (params) => api.get('/users', { params }).then((r) => r.data),
  create: (payload) => api.post('/users', payload).then((r) => r.data.data),
  update: (id, payload) => api.patch(`/users/${id}`, payload).then((r) => r.data.data),
  delete: (id) => api.delete(`/users/${id}`).then((r) => r.data),
};

export const adminService = {
  analytics: () => api.get('/admin/analytics').then((r) => r.data.data),
  agentOverview: () => api.get('/admin/agent-overview').then((r) => r.data.data),
  conversations: (params) => api.get('/admin/conversations', { params }).then((r) => r.data),
  recommendations: (params) => api.get('/admin/recommendations', { params }).then((r) => r.data),
};

export const aiService = {
  sendMessage: (payload) => api.post('/chatbot/messages', payload).then((r) => r.data.data),
  myConversations: () => api.get('/chatbot/conversations').then((r) => r.data.data),
  getConversation: (id, language) =>
    api.get(`/chatbot/conversations/${id}`, { params: { language } }).then((r) => r.data.data),
  deleteConversation: (id) => api.delete(`/chatbot/conversations/${id}`).then((r) => r.data),

  recommend: (payload) => api.post('/recommendations', payload).then((r) => r.data.data),
  myRecommendations: () => api.get('/recommendations/my').then((r) => r.data.data),
};

export const contactService = {
  submit: (payload) => api.post('/contact', payload).then((r) => r.data.data),
  list: (params) => api.get('/contact', { params }).then((r) => r.data),
  update: (id, payload) => api.patch(`/contact/${id}`, payload).then((r) => r.data.data),
};
