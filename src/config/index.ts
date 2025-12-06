// ============================================
// GENESIS BIOMECHANICS - CONFIGURATION
// ============================================

export const config = {
  // API Endpoints
  api: {
    baseUrl: import.meta.env.VITE_API_URL || '/api',
    geminiProxy: '/api/analyze',
    quotaCheck: '/api/quota',
    auth: '/api/auth',
  },

  // Feature Flags
  features: {
    enableMediaPipe: true,
    enableGemini: true,
    enableAnalytics: import.meta.env.PROD,
    debugMode: import.meta.env.DEV,
  },

  // Quota Limits by Plan
  quotas: {
    free: {
      analysesPerMonth: 5,
      chatMessagesPerAnalysis: 3,
      historyDays: 7,
      features: {
        ghostPlayer: false,
        advancedMetrics: false,
        exportPdf: false,
        extendedHistory: false,
        unlimitedChat: false,
      },
    },
    genesis_basic: {
      analysesPerMonth: 50,
      chatMessagesPerAnalysis: 20,
      historyDays: 30,
      features: {
        ghostPlayer: true,
        advancedMetrics: true,
        exportPdf: true,
        extendedHistory: false,
        unlimitedChat: false,
      },
    },
    genesis_pro: {
      analysesPerMonth: -1, // Unlimited
      chatMessagesPerAnalysis: -1,
      historyDays: -1,
      features: {
        ghostPlayer: true,
        advancedMetrics: true,
        exportPdf: true,
        extendedHistory: true,
        unlimitedChat: true,
      },
    },
  },

  // MediaPipe Settings
  mediaPipe: {
    modelPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task',
    wasmPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm',
    numPoses: 1,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  },

  // Gemini Settings
  gemini: {
    model: 'gemini-2.0-flash',
    maxTokens: 2048,
    temperature: 0.7,
  },

  // GENESIS Platform Integration
  genesis: {
    eventEndpoint: import.meta.env.VITE_GENESIS_EVENT_URL || '',
    agents: [
      { id: 'biomech', name: 'Biomechanics AI', available: true },
      { id: 'nutrition', name: 'Nutrition AI', available: false },
      { id: 'recovery', name: 'Recovery AI', available: false },
      { id: 'programming', name: 'Program AI', available: false },
      { id: 'psychology', name: 'Mental AI', available: false },
      { id: 'sleep', name: 'Sleep AI', available: false },
      { id: 'hydration', name: 'Hydration AI', available: false },
      { id: 'mobility', name: 'Mobility AI', available: false },
      { id: 'strength', name: 'Strength AI', available: false },
      { id: 'endurance', name: 'Endurance AI', available: false },
    ],
  },

  // UI Settings
  ui: {
    maxVideoSeconds: 60,
    analysisDelayMs: 2500, // Simulated delay for demo
    toastDurationMs: 3000,
  },
} as const;

export type Config = typeof config;
