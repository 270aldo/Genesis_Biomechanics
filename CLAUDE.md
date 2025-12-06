# CLAUDE.md - Genesis Biomechanics AI

This document provides guidance for AI assistants working with this codebase.

## Project Overview

**Genesis NGX Biomechanics** is a React-based fitness AI application that provides spatial movement analysis and biomechanical feedback. It uses Gemini 3.0 (via AI Studio) for analyzing video, photo, and text inputs to provide personalized exercise form feedback, injury prevention insights, and training recommendations.

### Key Features
- **Video Analysis**: Capture and analyze movement patterns with kinematics engine
- **Ghost Player**: Overlay comparison between user movement and ideal form
- **Bio-Signature**: Radar chart visualization of power, mobility, symmetry, and stability
- **Chat Interface**: Real-time AI coaching via "Blaze" assistant
- **Dashboard**: User stats including readiness, bio-score, and muscle strain tracking

## Tech Stack

- **Framework**: React 19.2 with TypeScript
- **Build Tool**: Vite 6.2
- **Styling**: Tailwind CSS (via CDN with custom configuration)
- **Icons**: Lucide React
- **Fonts**: Inter (sans-serif), JetBrains Mono (monospace)
- **AI Integration**: Gemini API (configured via `GEMINI_API_KEY` in `.env.local`)

## Project Structure

```
Genesis_Biomechanics/
├── App.tsx              # Main application component with state management
├── index.tsx            # React entry point
├── index.html           # HTML template with Tailwind config & custom styles
├── types.ts             # TypeScript type definitions
├── constants.ts         # Mock data and initial state constants
├── components/
│   ├── AnalysisReport.tsx  # Detailed biomechanics analysis display
│   ├── BlazeCore.tsx       # AI visualization orb (processing states)
│   ├── ChatInterface.tsx   # Real-time chat with Blaze AI
│   ├── Dashboard.tsx       # User stats and progress tracking
│   └── GhostPlayer.tsx     # Video player with ghost overlay comparison
├── package.json
├── tsconfig.json
├── vite.config.ts
└── metadata.json        # AI Studio app metadata
```

## Development Commands

```bash
npm install     # Install dependencies
npm run dev     # Start dev server on port 3000
npm run build   # Production build to dist/
npm run preview # Preview production build
```

## Architecture & State Management

### Application States
The app uses React `useState` for state management with these primary states:

| State | Type | Values | Purpose |
|-------|------|--------|---------|
| `appState` | AppState | `'input'` \| `'scanning'` \| `'results'` | Main workflow stage |
| `coreState` | CoreState | `'idle'` \| `'processing'` \| `'aligning'` \| `'speaking'` | AI visualization state |
| `inputMode` | InputMode | `'video'` \| `'photo'` \| `'text'` | User input type |
| `activeTab` | Tab | `'train'` \| `'dashboard'` \| `'settings'` | Navigation |

### Workflow
1. **Input Stage**: User selects input mode and provides data
2. **Scanning Stage**: Simulated AI processing with loading animation
3. **Results Stage**: Display analysis with GhostPlayer (video) or text feedback

## Key Type Definitions

Located in `types.ts`:

- **AnalysisResult**: Core result structure with score, issues, physics metrics
- **BiomechIssue**: Movement faults with severity, description, coordinates
- **BioSignature**: 4-axis scoring (stability, power, symmetry, mobility)
- **AdvancedBiomechanics**: Joint angles, ground reaction forces, muscle activation
- **ChatMessage**: Chat interface messages with role and timestamp

## Component Guidelines

### BlazeCore
- Visual AI indicator with state-based animations
- Color gradients change based on `CoreState`
- Uses CSS animations: `spin-slow`, `reverse-spin`, `pulse-fast`

### GhostPlayer
- SVG-based skeleton visualization
- Blend/Split view modes for comparison
- Interactive nodes for fault inspection
- Playback controls with timeline scrubber

### AnalysisReport
- Radar chart for Bio-Signature (custom SVG)
- Physics metrics grid
- Ground Reaction Force balance visualization
- Neuromuscular firing display with role-based coloring

### Dashboard
- Readiness card with progress indicator
- Weekly trend bar chart
- Muscle strain load progress bars

## Styling Conventions

### Color Palette
The primary brand color is **NGX Violet**:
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
- Strict typing for state values using union types

### React Patterns
- Functional components with React.FC typing
- State colocated in App.tsx (prop drilling to children)
- useEffect for side effects (timers, scroll behavior)
- Conditional rendering based on `appState` and `activeTab`

### Naming
- **Components**: PascalCase (`BlazeCore.tsx`)
- **Types/Interfaces**: PascalCase (`AnalysisResult`)
- **State variables**: camelCase (`showGhostMode`)
- **Constants**: SCREAMING_SNAKE_CASE (`MOCK_VIDEO_RESULT`)

## Environment Setup

1. Create `.env.local` in project root
2. Add: `GEMINI_API_KEY=your_api_key_here`
3. The key is exposed to client via Vite's `define` config

## Important Notes for AI Assistants

### When Modifying Code
- Preserve the existing Tailwind styling patterns
- Maintain type safety - update `types.ts` when adding new data structures
- Keep state management in `App.tsx` unless complexity warrants extraction
- Use Lucide icons consistently (import from `lucide-react`)

### Current Limitations
- Mock data in `constants.ts` - real Gemini integration pending
- Settings tab not implemented
- Photo input mode UI only (no processing)
- Chat responses are simulated

### Future Integration Points
- `startAnalysis()` in App.tsx: Replace setTimeout with actual Gemini API call
- `handleSend()` in ChatInterface: Connect to conversational AI
- Camera/video capture: Utilize `requestFramePermissions` from metadata.json

### Testing Considerations
- No test framework currently configured
- Components are stateless where possible (testable via props)
- Mock data available in constants.ts for development

## Path Aliases

TypeScript path alias configured:
```typescript
"@/*": ["./*"]  // Use @/ to reference from project root
```

## Port Configuration

Dev server runs on `0.0.0.0:3000` (accessible from any network interface).
