// ============================================
// GENESIS BIOMECHANICS - TYPE DEFINITIONS
// ============================================

// --- Application States ---
export type AppState = 'input' | 'scanning' | 'results';
export type CoreState = 'idle' | 'processing' | 'aligning' | 'speaking';
export type ViewMode = 'BLEND' | 'SPLIT';
export type InputMode = 'video' | 'photo' | 'text';
export type Tab = 'train' | 'dashboard' | 'settings';

// --- User & Authentication ---
export interface User {
  id: string;
  email: string;
  name?: string;
  createdAt: Date;
  genesisUserId?: string; // Link to GENESIS platform
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// --- Quota & Limits ---
export type PlanTier = 'free' | 'genesis_basic' | 'genesis_pro';

export interface FeatureFlags {
  ghostPlayer: boolean;
  advancedMetrics: boolean;
  exportPdf: boolean;
  extendedHistory: boolean;
  unlimitedChat: boolean;
}

export interface QuotaState {
  plan: PlanTier;
  analysesRemaining: number;
  analysesLimit: number;
  chatMessagesRemaining: number;
  chatMessagesLimit: number;
  resetAt: Date | null;
  features: FeatureFlags;
}

// --- Biomechanics Analysis ---
export interface MuscleStat {
  name: string;
  value: number;
  color: string;
}

export interface UserStats {
  readiness: number;
  bioScore: number;
  streak: number;
  muscles: MuscleStat[];
  weeklyTrend: number[];
}

export interface BiomechIssue {
  time: string;
  title: string;
  severity: 'high' | 'medium' | 'low';
  desc: string;
  coordinates?: { x: number; y: number };
}

export interface PhysicsMetrics {
  velocity: number;
  peakForce: number;
  rom: number;
}

export interface JointAngles {
  hip: number;
  knee: number;
  ankle: number;
}

export interface GroundReactionForce {
  left: number;
  right: number;
  balance: number;
}

export interface MuscleActivation {
  name: string;
  value: number;
  role: 'agonist' | 'antagonist' | 'stabilizer';
}

export interface AdvancedBiomechanics {
  angles: JointAngles;
  grf: GroundReactionForce;
  muscles: MuscleActivation[];
}

export interface BioSignature {
  stability: number;
  power: number;
  symmetry: number;
  mobility: number;
}

export interface AnalysisResult {
  id?: string;
  type: 'video' | 'text';
  exercise?: string;
  score: number;
  issues?: BiomechIssue[];
  summary?: string;
  steps?: string[];
  physics?: PhysicsMetrics;
  signature?: BioSignature;
  biomechanics?: AdvancedBiomechanics;
  createdAt?: Date;
}

// --- Chat ---
export interface ChatMessage {
  id?: string;
  role: 'user' | 'system' | 'assistant';
  content: string;
  timestamp: number;
}

// --- Pose Detection (MediaPipe) ---
export interface PoseLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface PoseFrame {
  timestamp: number;
  landmarks: PoseLandmark[];
}

export interface PoseSequence {
  frames: PoseFrame[];
  duration: number;
  fps: number;
}

// --- Events (GENESIS Integration) ---
export type GenesisEventType =
  | 'biomech.analysis.started'
  | 'biomech.analysis.completed'
  | 'biomech.issue.detected'
  | 'user.quota.depleted'
  | 'user.quota.warning'
  | 'user.upgrade.requested'
  | 'genesis.recommendation.received';

export interface GenesisEvent<T = unknown> {
  type: GenesisEventType;
  source: 'genesis-biomechanics';
  timestamp: number;
  payload: T;
  userId?: string;
}

export interface AgentRecommendation {
  fromAgent: 'nutrition' | 'recovery' | 'programming' | 'psychology' | 'biomech';
  toAgent?: string;
  priority: 'low' | 'medium' | 'high';
  message: string;
  actionRequired: boolean;
  data: Record<string, unknown>;
}

// --- API Responses ---
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export interface AnalysisRequest {
  inputMode: InputMode;
  exercise?: string;
  poseSequence?: PoseSequence;
  textInput?: string;
  imageData?: string;
}
