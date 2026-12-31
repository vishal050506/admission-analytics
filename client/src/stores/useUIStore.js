import { create } from 'zustand';

export const useUIStore = create((set) => ({
  sidebarOpen: false,
  mobileMenuOpen: false,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
  closeMobileMenu: () => set({ mobileMenuOpen: false }),
}));
