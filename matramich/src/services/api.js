import axios from 'axios';

const api = axios.create({
  baseURL: 'https://api.matramich.dz/v1',
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  if (global.authToken) config.headers.Authorization = `Bearer ${global.authToken}`;
  return config;
});

// AUTH
export const sendOTP   = (phone) => api.post('/auth/send-otp', { phone });
export const verifyOTP = (phone, code, role) => api.post('/auth/verify-otp', { phone, code, role });

// OFFERS
export const getOffers       = (params) => api.get('/offers', { params });
export const getOfferById    = (id) => api.get(`/offers/${id}`);
export const getMyOffers     = () => api.get('/offers/mine');
export const createOffer     = (data) => api.post('/offers', data, { headers: { 'Content-Type': 'multipart/form-data' } });
export const updateOffer     = (id, data) => api.patch(`/offers/${id}`, data);
export const deleteOffer     = (id) => api.delete(`/offers/${id}`);
export const toggleOfferStatus = (id, status) => api.patch(`/offers/${id}/status`, { status });

// RESERVATIONS
export const createReservation  = (offerId) => api.post('/reservations', { offer_id: offerId });
export const getMyReservations  = () => api.get('/reservations/mine');
export const confirmPickup      = (id) => api.patch(`/reservations/${id}/confirm`);
export const cancelReservation  = (id) => api.patch(`/reservations/${id}/cancel`);

// USERS
export const getMyProfile    = () => api.get('/users/me');
export const updateProfile   = (data) => api.patch('/users/me', data);
export const rateUser        = (userId, score, comment) => api.post(`/users/${userId}/reviews`, { score, comment });
export const getMyStats      = () => api.get('/users/me/stats');

// FAVORITES
export const getFavorites    = () => api.get('/favorites');
export const toggleFavorite  = (offerId) => api.post('/favorites/toggle', { offer_id: offerId });

export default api;
