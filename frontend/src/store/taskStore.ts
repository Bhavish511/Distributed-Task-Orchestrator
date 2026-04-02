import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { StoreState, ExecutionUpdateMessage } from '../types/task.types';

const useTaskStore = create<StoreState>()(
  persist(
    (set) => ({
      // UI State
      isDark: window.matchMedia('(prefers-color-scheme: dark)').matches,
      toggleDark: () =>
        set((state) => {
          const next = !state.isDark;
          if (next) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
          return { isDark: next };
        }),

      // Filters
      searchQuery: '',
      setSearchQuery: (query: string) => set({ searchQuery: query }),
      statusFilter: 'ALL',
      setStatusFilter: (status: string) => set({ statusFilter: status }),

      // Live Feed
      liveUpdates: [],
      addLiveUpdate: (update: ExecutionUpdateMessage) =>
        set((state) => ({
          liveUpdates: [update, ...state.liveUpdates].slice(0, 50),
        })),
      clearLiveUpdates: () => set({ liveUpdates: [] }),

      // Settings
      apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
      setApiBaseUrl: (url: string) => set({ apiBaseUrl: url }),
      wsBaseUrl: import.meta.env.VITE_WS_BASE_URL || 'http://localhost:8080/ws',
      setWsBaseUrl: (url: string) => set({ wsBaseUrl: url }),
      pollingInterval: 30000,
      setPollingInterval: (ms: number) => set({ pollingInterval: ms }),

      // Auth
      token: null,
      setToken: (token: string | null) => set({ token }),
      user: null,
      setUser: (user: any | null) => set({ user }),
      logout: () => set({ token: null, user: null }),
    }),
    {
      name: 'orchestrator-ui',
      partialize: (state) => ({
        isDark: state.isDark,
        apiBaseUrl: state.apiBaseUrl,
        wsBaseUrl: state.wsBaseUrl,
        pollingInterval: state.pollingInterval,
        token: state.token,
        user: state.user,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.isDark) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      },
    }
  )
);

export default useTaskStore;
