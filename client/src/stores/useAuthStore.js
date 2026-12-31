import { create } from 'zustand';

export const useAuthStore = create((set) => ({
  user: null,
  csrfToken: null,
  isAuthenticated: false,
  isLoading: true,
  setUser: (user, csrfToken) =>
    set((state) => ({
      user,
      csrfToken: csrfToken !== undefined ? csrfToken : state.csrfToken,
      isAuthenticated: Boolean(user),
      isLoading: false,
    })),
  clearAuth: () =>
    set({
      user: null,
      csrfToken: null,
      isAuthenticated: false,
      isLoading: false,
    }),
  setLoading: (isLoading) => set({ isLoading }),
}));
