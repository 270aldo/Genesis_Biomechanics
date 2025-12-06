// ============================================
// GENESIS BIOMECHANICS - CONSTANTS
// Mock data and initial state values
// ============================================

import type { UserStats, AnalysisResult, ChatMessage } from '../types';

export const USER_STATS: UserStats = {
  readiness: 92,
  bioScore: 84,
  streak: 15,
  muscles: [
    { name: 'Posterior Chain', value: 85, color: 'bg-ngx-500' },
    { name: 'Anterior Chain', value: 60, color: 'bg-indigo-500' },
    { name: 'Core / Stabilizers', value: 45, color: 'bg-fuchsia-600' },
  ],
  weeklyTrend: [50, 65, 60, 80, 85, 78, 92],
};

export const MOCK_VIDEO_RESULT: AnalysisResult = {
  type: 'video',
  exercise: 'Back Squat / High Bar',
  score: 72,
  physics: {
    velocity: 0.45,
    peakForce: 1250,
    rom: 110,
  },
  signature: {
    stability: 60,
    power: 85,
    symmetry: 70,
    mobility: 90,
  },
  biomechanics: {
    angles: { hip: 105, knee: 118, ankle: 22 },
    grf: { left: 850, right: 620, balance: 58 },
    muscles: [
      { name: 'Quadriceps', value: 92, role: 'agonist' },
      { name: 'Gluteus Max', value: 55, role: 'agonist' },
      { name: 'Erector Spinae', value: 88, role: 'stabilizer' },
      { name: 'Hamstrings', value: 40, role: 'antagonist' },
    ],
  },
  issues: [
    {
      time: '0:02',
      title: 'Knee Valgus',
      severity: 'high',
      desc: 'Medial collapse (12°) indicates glute medius inhibition.',
      coordinates: { x: 58, y: 80 },
    },
    {
      time: '0:04',
      title: 'Bar Path Drift',
      severity: 'medium',
      desc: 'Anterior displacement detected.',
      coordinates: { x: 50, y: 40 },
    },
  ],
};

export const MOCK_TEXT_RESULT: AnalysisResult = {
  type: 'text',
  exercise: 'Shoulder Pain Protocol',
  score: 88,
  summary:
    'Analysis suggests Subacromial Impingement signs. NGX Protocol Alpha-2 recommended.',
  steps: [
    'De-load overhead movements (48h).',
    'Scapular Wall Slides: 3x12.',
    'Banded External Rotations.',
  ],
};

export const CHAT_HISTORY_INIT: ChatMessage[] = [
  {
    role: 'system',
    content: 'NGX System Active. Biometrics loaded.',
    timestamp: Date.now(),
  },
];
