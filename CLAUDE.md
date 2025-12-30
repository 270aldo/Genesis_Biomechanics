# CLAUDE.md - Genesis Biomechanics AI

This document provides guidance for AI assistants working with this codebase.

## Project Overview

**Genesis NGX Biomechanics** is a React-based fitness AI application that provides spatial movement analysis and biomechanical feedback. It uses Gemini 2.0 Flash (via AI Studio) for analyzing video, photo, and text inputs with MediaPipe for pose estimation. The app includes a quota/subscription system and integrates with the broader GENESIS multi-agent platform.

### Key Features
- **Video Analysis**: Capture and analyze movement patterns using MediaPipe pose estimation + Gemini AI
- **Ghost Player**: Overlay comparison between user movement and ideal form
- **Bio-Signature**: Radar chart visualization of power, mobility, symmetry, and stability
- **Chat Interface**: Real-time AI coaching via "Blaze" assistant
- **Dashboard**: User stats including readiness, bio-score, and muscle strain tracking
- **Authentication**: Supabase Auth with email/password, magic link, and OAuth support
- **Quota System**: Tiered plans (free, genesis_basic, genesis_pro) with usage limits

## Tech Stack

| Category | Technology |
|----------|------------|
| Framework | React 19.2 with TypeScript |
| Build Tool | Vite 6.2 |
| State Management | Zustand 5.0 |
| Styling | Tailwind CSS (via CDN with custom configuration) |
| Icons | Lucide React |
| Fonts | Inter (sans-serif), JetBrains Mono (monospace) |
| AI Analysis | Gemini 2.0 Flash API (@google/generative-ai) |
| Pose Estimation | MediaPipe Tasks Vision |
| Backend/Auth | Supabase (PostgreSQL + Auth) |
| Validation | Zod |

## Project Structure

```
Genesis_Biomechanics/
├── src/
│   ├── main.tsx              # React entry point
│   ├── App.tsx               # Root component
│   ├── components/           # UI Components
│   │   ├── index.ts          # Component exports
│   │   ├── AnalysisReport.tsx
│   │   ├── BlazeCore.tsx     # AI visualization orb
│   │   ├── ChatInterface.tsx
│   │   ├── Dashboard.tsx
│   │   ├── GhostPlayer.tsx   # Video overlay comparison
│   │   ├── auth/             # Authentication components
│   │   │   ├── AuthModal.tsx
│   │   │   └── UserMenu.tsx
│   │   └── quota/            # Quota/upgrade components
│   │       ├── QuotaDisplay.tsx
│   │       └── UpgradeModal.tsx
│   ├── services/             # Business logic layer
│   │   ├── index.ts          # Service exports
│   │   ├── analysis/         # Biomechanics analysis
│   │   │   ├── analysisService.ts   # Main orchestrator
│   │   │   ├── poseDetector.ts      # MediaPipe integration
│   │   │   └── geminiAnalyzer.ts    # Gemini AI integration
│   │   ├── auth/             # Authentication
│   │   │   └── authService.ts
│   │   ├── quota/            # Usage limits
│   │   │   └── quotaService.ts
│   │   └── events/           # GENESIS event bus
│   │       └── eventBus.ts
│   ├── stores/               # Zustand state stores
│   │   ├── index.ts
│   │   └── appStore.ts       # UI, Analysis, Auth, Quota stores
│   ├── types/                # TypeScript definitions
│   │   └── index.ts
│   ├── config/               # Application configuration
│   │   └── index.ts          # API endpoints, quotas, features
│   ├── lib/                  # External library setup
│   │   ├── supabase.ts       # Supabase client
│   │   └── database.types.ts # Generated DB types
│   └── utils/                # Utilities
│       ├── index.ts
│       └── constants.ts
├── api/                      # Edge functions (Vercel/Netlify)
│   ├── analyze.ts            # Gemini API proxy
│   └── quota.ts              # Quota verification
├── supabase/
│   └── schema.sql            # Database schema
├── index.html                # HTML template with Tailwind config
├── package.json
├── tsconfig.json
├── vite.config.ts
├── .env.example              # Environment template
├── DEVELOPMENT_PLAN.md       # Roadmap and phase tracking
└── metadata.json             # AI Studio app metadata
```

## Development Commands

```bash
npm install       # Install dependencies
npm run dev       # Start dev server on port 3000
npm run build     # TypeScript check + production build
npm run preview   # Preview production build
npm run lint      # ESLint check
npm run type-check # TypeScript type checking only
```

## Architecture

### State Management (Zustand)

The app uses four separate Zustand stores in `src/stores/appStore.ts`:

| Store | Purpose | Persisted |
|-------|---------|-----------|
| `useAppUIStore` | UI state (tabs, view mode, modals) | No |
| `useAnalysisStore` | Analysis results and history | Yes |
| `useAuthStore` | Current user, auth loading state | Yes |
| `useQuotaStore` | Plan limits, remaining quota, features | Yes |

Example usage:
```typescript
import { useAppUIStore, useAnalysisStore } from '@/stores';

const { activeTab, setActiveTab } = useAppUIStore();
const { currentResult, setCurrentResult } = useAnalysisStore();
```

### Services Layer

Services are singleton instances that encapsulate business logic:

| Service | File | Purpose |
|---------|------|---------|
| `analysisService` | `services/analysis/analysisService.ts` | Orchestrates pose detection + AI analysis |
| `poseDetector` | `services/analysis/poseDetector.ts` | MediaPipe pose landmark detection |
| `geminiAnalyzer` | `services/analysis/geminiAnalyzer.ts` | Gemini API calls and prompt building |
| `authService` | `services/auth/authService.ts` | Supabase auth + mock fallback |
| `quotaService` | `services/quota/quotaService.ts` | Usage tracking and limit enforcement |
| `eventBus` | `services/events/eventBus.ts` | GENESIS platform event communication |

### Analysis Pipeline

```
Video Frame → MediaPipe PoseLandmarker → 33 Keypoints → Gemini Analysis → AnalysisResult
     ↓              ↓                         ↓              ↓
  30fps        3D coords +            Pose sequence      BioSignature,
               confidence              JSON payload       Issues, Physics
```

### Application States

| State | Type | Values | Purpose |
|-------|------|--------|---------|
| `appState` | AppState | `'input'` \| `'scanning'` \| `'results'` | Main workflow stage |
| `coreState` | CoreState | `'idle'` \| `'processing'` \| `'aligning'` \| `'speaking'` | AI visualization state |
| `inputMode` | InputMode | `'video'` \| `'photo'` \| `'text'` | User input type |
| `activeTab` | Tab | `'train'` \| `'dashboard'` \| `'settings'` | Navigation |

## Key Type Definitions

Located in `src/types/index.ts`:

### Core Types
- **User**: User profile with email, name, genesisUserId link
- **PlanTier**: `'free'` | `'genesis_basic'` | `'genesis_pro'`
- **QuotaState**: Plan limits, remaining quota, feature flags
- **FeatureFlags**: ghostPlayer, advancedMetrics, exportPdf, etc.

### Analysis Types
- **AnalysisResult**: Score, issues, physics, bioSignature, biomechanics
- **BiomechIssue**: Movement faults with severity and coordinates
- **BioSignature**: 4-axis scoring (stability, power, symmetry, mobility)
- **PoseLandmark**: MediaPipe keypoint with x, y, z, visibility
- **PoseSequence**: Array of PoseFrames with timestamp

### Event Types
- **GenesisEvent**: Typed events for multi-agent communication
- **AgentRecommendation**: Cross-agent recommendations

## Environment Setup

1. Copy `.env.example` to `.env.local`
2. Configure required variables:

```bash
# Gemini API (required)
GEMINI_API_KEY=your_gemini_api_key
VITE_GEMINI_API_KEY=your_gemini_api_key  # For client-side dev only

# Supabase (optional - app works without in mock mode)
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# GENESIS Platform (optional)
VITE_GENESIS_EVENT_URL=https://your-genesis-api/events
```

### Supabase Setup

1. Create a Supabase project at https://supabase.com
2. Run `supabase/schema.sql` in the SQL Editor
3. Enable email auth in Authentication settings
4. Add environment variables

## Quota System & Plans

| Feature | Free | Genesis Basic | Genesis Pro |
|---------|------|---------------|-------------|
| Analyses/month | 5 | 50 | Unlimited |
| Chat messages/analysis | 3 | 20 | Unlimited |
| Ghost Player | 1 use | Yes | Yes |
| History | 7 days | 30 days | Forever |
| Advanced Metrics | No | Basic | Full |
| Export PDF | No | Yes | Yes |

Plan configuration is in `src/config/index.ts`.

## Styling Conventions

### Color Palette (NGX Violet)
```
ngx-400: #8F33FF (lighter)
ngx-500: #6D00FF (primary)
ngx-600: #5500CC (darker)
ngx-900: #2A0066 (deep background)
```

### CSS Classes
- `.glass-panel`: Glassmorphism effect with blur backdrop
- `.no-scrollbar`: Hide scrollbars cross-browser
- Standard Tailwind utilities with custom theme extensions

### Animation Classes
```css
animate-spin-slow    /* 3s rotation */
animate-reverse-spin /* 4s reverse rotation */
animate-pulse-fast   /* 1.5s pulse */
```

## Code Conventions

### TypeScript
- All components use explicit type annotations
- Props interfaces defined above component declarations
- Use `@/` path alias for imports from src/
- Strict typing for state values using union types

### React Patterns
- Functional components with React.FC typing
- Zustand stores for global state (not prop drilling)
- Services for side effects and API calls
- useEffect for initialization and cleanup

### Naming
- **Components**: PascalCase (`BlazeCore.tsx`)
- **Services**: camelCase singleton (`analysisService`)
- **Types/Interfaces**: PascalCase (`AnalysisResult`)
- **Stores**: use[Name]Store (`useAppUIStore`)
- **Constants**: camelCase or SCREAMING_SNAKE_CASE

## Important Notes for AI Assistants

### When Modifying Code
- Import from `@/` (e.g., `import { User } from '@/types'`)
- Use Zustand stores, not useState for global state
- Services are singletons - don't instantiate, import directly
- Preserve Tailwind styling patterns
- Update `src/types/index.ts` when adding new data structures
- Use Lucide icons consistently (import from `lucide-react`)

### Development Modes

**With Supabase** (Production-like):
- Full authentication with email/password, OAuth
- Quota enforced via database
- Analysis history persisted

**Without Supabase** (Development):
- Mock auth with localStorage
- Local quota tracking via Zustand persist
- Analysis still works with Gemini API

**Without Gemini** (Demo mode):
- Set `config.features.enableGemini = false`
- Uses mock analysis results from constants

### Current Implementation Status

| Phase | Status | Description |
|-------|--------|-------------|
| Phase 1 | Complete | Architecture restructure, Zustand, services |
| Phase 2 | Complete | Gemini API + MediaPipe integration |
| Phase 3 | Complete | Supabase auth + quota system |
| Phase 4 | Pending | GENESIS multi-agent integration |

### Future Integration Points
- `eventBus.emit()`: Connect to GENESIS platform events
- `GenesisTeaser` component: Upsell to full platform
- Cross-agent recommendations from nutrition, recovery, etc.

### Testing Considerations
- No test framework currently configured
- Services have mock modes for isolated testing
- Zustand stores are testable via shallow mounting
- Mock data available in `src/utils/constants.ts`

## Path Aliases

```typescript
"@/*": ["./src/*"]  // Use @/ to reference from src/
```

Example:
```typescript
import { analysisService } from '@/services';
import { useAuthStore } from '@/stores';
import type { User } from '@/types';
```

## Port Configuration

Dev server runs on `0.0.0.0:3000` (accessible from any network interface).

## Database Schema

Key tables in Supabase (see `supabase/schema.sql`):

| Table | Purpose |
|-------|---------|
| `users` | Extended profile (linked to auth.users) |
| `quotas` | Plan, limits, feature flags per user |
| `usage_logs` | Action tracking (analysis, chat, export) |
| `analysis_history` | Stored analysis results |

Row Level Security (RLS) is enabled - users can only access their own data.

## Quick Reference

### Start Analysis
```typescript
import { analysisService } from '@/services';

await analysisService.initialize();
const result = await analysisService.analyze({
  inputMode: 'video',
  exercise: 'Back Squat',
  poseSequence: capturedSequence,
});
```

### Check Quota
```typescript
import { useQuotaStore } from '@/stores';

const { canAnalyze, analysesRemaining, decrementAnalysis } = useQuotaStore();

if (canAnalyze()) {
  await runAnalysis();
  decrementAnalysis();
}
```

### Auth Flow
```typescript
import { authService } from '@/services';

await authService.signUp(email, password, name);
await authService.signIn(email, password);
await authService.signOut();
```
