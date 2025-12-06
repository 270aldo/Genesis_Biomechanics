// ============================================
// GENESIS BIOMECHANICS - APP STORE (ZUSTAND)
// ============================================

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type {
  AppState,
  CoreState,
  InputMode,
  Tab,
  AnalysisResult,
  User,
  QuotaState,
  PlanTier,
} from '../types';
import { config } from '../config';

// --- App UI State ---
interface AppUIState {
  activeTab: Tab;
  appState: AppState;
  coreState: CoreState;
  inputMode: InputMode;
  inputText: string;
  showGhostMode: boolean;
  chatOpen: boolean;
}

interface AppUIActions {
  setActiveTab: (tab: Tab) => void;
  setAppState: (state: AppState) => void;
  setCoreState: (state: CoreState) => void;
  setInputMode: (mode: InputMode) => void;
  setInputText: (text: string) => void;
  setShowGhostMode: (show: boolean) => void;
  setChatOpen: (open: boolean) => void;
  reset: () => void;
}

const initialUIState: AppUIState = {
  activeTab: 'train',
  appState: 'input',
  coreState: 'idle',
  inputMode: 'video',
  inputText: '',
  showGhostMode: false,
  chatOpen: false,
};

export const useAppUIStore = create<AppUIState & AppUIActions>()(
  devtools(
    (set) => ({
      ...initialUIState,

      setActiveTab: (tab) => set({ activeTab: tab }),
      setAppState: (state) => set({ appState: state }),
      setCoreState: (state) => set({ coreState: state }),
      setInputMode: (mode) => set({ inputMode: mode }),
      setInputText: (text) => set({ inputText: text }),
      setShowGhostMode: (show) => set({ showGhostMode: show }),
      setChatOpen: (open) => set({ chatOpen: open }),
      reset: () => set(initialUIState),
    }),
    { name: 'app-ui-store' }
  )
);

// --- Analysis State ---
interface AnalysisState {
  currentResult: AnalysisResult | null;
  analysisHistory: AnalysisResult[];
  isAnalyzing: boolean;
  error: string | null;
}

interface AnalysisActions {
  setCurrentResult: (result: AnalysisResult | null) => void;
  addToHistory: (result: AnalysisResult) => void;
  clearHistory: () => void;
  setIsAnalyzing: (analyzing: boolean) => void;
  setError: (error: string | null) => void;
}

export const useAnalysisStore = create<AnalysisState & AnalysisActions>()(
  devtools(
    persist(
      (set) => ({
        currentResult: null,
        analysisHistory: [],
        isAnalyzing: false,
        error: null,

        setCurrentResult: (result) => set({ currentResult: result }),
        addToHistory: (result) =>
          set((state) => ({
            analysisHistory: [result, ...state.analysisHistory].slice(0, 50),
          })),
        clearHistory: () => set({ analysisHistory: [] }),
        setIsAnalyzing: (analyzing) => set({ isAnalyzing: analyzing }),
        setError: (error) => set({ error }),
      }),
      { name: 'analysis-store' }
    ),
    { name: 'analysis-store' }
  )
);

// --- Auth State ---
interface AuthState {
  user: User | null;
  isLoading: boolean;
}

interface AuthActions {
  setUser: (user: User | null) => void;
  clearUser: () => void;
  setIsLoading: (loading: boolean) => void;
  isAuthenticated: () => boolean;
  logout: () => void;
}

export const useAuthStore = create<AuthState & AuthActions>()(
  devtools(
    persist(
      (set, get) => ({
        user: null,
        isLoading: true,

        setUser: (user) =>
          set({
            user,
            isLoading: false,
          }),

        clearUser: () =>
          set({
            user: null,
            isLoading: false,
          }),

        setIsLoading: (loading) => set({ isLoading: loading }),

        isAuthenticated: () => {
          return get().user !== null;
        },

        logout: () =>
          set({
            user: null,
            isLoading: false,
          }),
      }),
      { name: 'auth-store' }
    ),
    { name: 'auth-store' }
  )
);

// --- Quota State ---
const getDefaultQuota = (plan: PlanTier): QuotaState => {
  const planConfig = config.quotas[plan];
  return {
    plan,
    analysesRemaining: planConfig.analysesPerMonth,
    analysesLimit: planConfig.analysesPerMonth,
    chatMessagesRemaining: planConfig.chatMessagesPerAnalysis,
    chatMessagesLimit: planConfig.chatMessagesPerAnalysis,
    resetAt: null,
    features: planConfig.features,
  };
};

interface QuotaActions {
  setQuota: (quota: Partial<QuotaState>) => void;
  decrementAnalysis: () => boolean;
  decrementChatMessage: () => boolean;
  resetQuota: (plan?: PlanTier) => void;
  canAnalyze: () => boolean;
  canChat: () => boolean;
}

export const useQuotaStore = create<QuotaState & QuotaActions>()(
  devtools(
    persist(
      (set, get) => ({
        ...getDefaultQuota('free'),

        setQuota: (quota) => set((state) => ({ ...state, ...quota })),

        decrementAnalysis: () => {
          const { analysesRemaining, analysesLimit } = get();
          if (analysesLimit === -1) return true; // Unlimited
          if (analysesRemaining <= 0) return false;
          set({ analysesRemaining: analysesRemaining - 1 });
          return true;
        },

        decrementChatMessage: () => {
          const { chatMessagesRemaining, chatMessagesLimit } = get();
          if (chatMessagesLimit === -1) return true; // Unlimited
          if (chatMessagesRemaining <= 0) return false;
          set({ chatMessagesRemaining: chatMessagesRemaining - 1 });
          return true;
        },

        resetQuota: (plan) => {
          const targetPlan = plan || get().plan;
          set(getDefaultQuota(targetPlan));
        },

        canAnalyze: () => {
          const { analysesRemaining, analysesLimit } = get();
          return analysesLimit === -1 || analysesRemaining > 0;
        },

        canChat: () => {
          const { chatMessagesRemaining, chatMessagesLimit } = get();
          return chatMessagesLimit === -1 || chatMessagesRemaining > 0;
        },
      }),
      { name: 'quota-store' }
    ),
    { name: 'quota-store' }
  )
);
