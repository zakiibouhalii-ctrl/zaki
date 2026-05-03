import { create } from 'zustand';
import i18n from '../i18n';

export const useAuthStore = create((set) => ({
  user: null, token: null, isLoading: false,
  setUser: (user) => set({ user }),
  setToken: (token) => { global.authToken = token; set({ token }); },
  logout: () => { global.authToken = null; set({ user: null, token: null }); },
}));

export const useLangStore = create((set) => ({
  lang: 'fr', isRTL: false,
  setLang: (lang) => {
    i18n.changeLanguage(lang);
    set({ lang, isRTL: lang === 'ar' });
  },
}));

export const useOffersStore = create((set, get) => ({
  offers: [], myOffers: [], selectedOffer: null,
  isLoading: false, viewMode: 'list',
  filters: { category: 'all', radius: 2000 },
  setOffers: (offers) => set({ offers }),
  setMyOffers: (myOffers) => set({ myOffers }),
  setSelectedOffer: (offer) => set({ selectedOffer: offer }),
  setViewMode: (viewMode) => set({ viewMode }),
  setFilters: (f) => set({ filters: { ...get().filters, ...f } }),
  setLoading: (isLoading) => set({ isLoading }),
  addOffer: (offer) => set({ myOffers: [offer, ...get().myOffers] }),
  removeOffer: (id) => set({
    myOffers: get().myOffers.filter(o => o.id !== id),
    offers: get().offers.filter(o => o.id !== id),
  }),
}));

export const useReservationStore = create((set, get) => ({
  reservations: [], currentReservation: null,
  setReservations: (r) => set({ reservations: r }),
  setCurrentReservation: (r) => set({ currentReservation: r }),
  addReservation: (r) => set({ reservations: [r, ...get().reservations] }),
}));

export const useProfileStore = create((set) => ({
  stats: { kgSaved: 0, mealsSaved: 0, co2Avoided: 0, savings: 0, totalSales: 0, totalDonations: 0, rating: 5.0 },
  setStats: (stats) => set({ stats }),
}));
