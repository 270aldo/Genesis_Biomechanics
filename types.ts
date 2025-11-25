export type AppState = 'input' | 'scanning' | 'results';
export type CoreState = 'idle' | 'processing' | 'aligning' | 'speaking';
export type ViewMode = 'BLEND' | 'SPLIT';
export type InputMode = 'video' | 'photo' | 'text';
export type Tab = 'train' | 'dashboard' | 'settings';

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
  coordinates?: { x: number; y: number }; // Percentage 0-100
}

export interface PhysicsMetrics {
  velocity: number; // m/s
  peakForce: number; // N
  rom: number; // degrees
}

export interface JointAngles {
  hip: number;
  knee: number;
  ankle: number;
}

export interface GroundReactionForce {
  left: number; // Newtons
  right: number; // Newtons
  balance: number; // Percentage Left (0-100)
}

export interface MuscleActivation {
  name: string;
  value: number; // 0-100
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
  type: 'video' | 'text';
  exercise?: string;
  score: number;
  issues?: BiomechIssue[];
  summary?: string;
  steps?: string[];
  physics?: PhysicsMetrics;
  signature?: BioSignature;
  biomechanics?: AdvancedBiomechanics;
}

export interface ChatMessage {
  role: 'user' | 'system' | 'assistant';
  content: string;
  timestamp: number;
}