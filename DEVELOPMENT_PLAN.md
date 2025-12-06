# Genesis Biomechanics - Plan de Desarrollo

## Resumen Ejecutivo

Este documento define el roadmap técnico para transformar Genesis Biomechanics de prototipo a lead magnet funcional, con integración real de IA y conectividad al ecosistema GENESIS.

---

## Arquitectura Propuesta

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENTE (React)                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                 │
│  │  MediaPipe  │  │   UI/UX     │  │   Estado    │                 │
│  │  (Pose Est.)│  │ Componentes │  │   Local     │                 │
│  └──────┬──────┘  └─────────────┘  └──────┬──────┘                 │
│         │                                  │                         │
│         ▼                                  ▼                         │
│  ┌─────────────────────────────────────────────────────┐           │
│  │              Services Layer (TypeScript)             │           │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────┐ │           │
│  │  │AnalysisS.│ │ QuotaS.  │ │ AuthS.   │ │EventBus│ │           │
│  │  └──────────┘ └──────────┘ └──────────┘ └────────┘ │           │
│  └─────────────────────────────────────────────────────┘           │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼ API Calls
┌─────────────────────────────────────────────────────────────────────┐
│                      BACKEND (Edge Functions)                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                 │
│  │   Gemini    │  │   Quota     │  │   Auth      │                 │
│  │   Proxy     │  │   Manager   │  │   Service   │                 │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘                 │
└─────────┼────────────────┼────────────────┼─────────────────────────┘
          │                │                │
          ▼                ▼                ▼
┌─────────────────┐ ┌─────────────┐ ┌─────────────────────────────────┐
│   Gemini API    │ │  Database   │ │         GENESIS API             │
│   (Google)      │ │ (Supabase)  │ │    (Multi-Agent System)         │
└─────────────────┘ └─────────────┘ │  ┌─────┐ ┌─────┐ ┌─────┐      │
                                     │  │Ag.1 │ │Ag.2 │ │...  │      │
                                     │  └─────┘ └─────┘ └─────┘      │
                                     └─────────────────────────────────┘
```

---

## FASE 1: Arquitectura Base y Servicios Core
**Duración estimada: Sprint 1**

### 1.1 Reestructurar Proyecto

```
Genesis_Biomechanics/
├── src/
│   ├── components/          # UI Components (existentes)
│   ├── services/            # NEW: Lógica de negocio
│   │   ├── analysis/        # Análisis biomecánico
│   │   ├── quota/           # Sistema de límites
│   │   ├── auth/            # Autenticación
│   │   └── events/          # Event bus para GENESIS
│   ├── hooks/               # NEW: Custom hooks
│   ├── stores/              # NEW: Estado global (Zustand)
│   ├── types/               # Tipos TypeScript
│   ├── utils/               # Utilidades
│   └── config/              # Configuración
├── api/                     # NEW: Edge functions (Vercel/Netlify)
│   ├── analyze.ts           # Proxy a Gemini
│   ├── quota.ts             # Verificación de cuota
│   └── auth.ts              # Autenticación
└── ...
```

### 1.2 Dependencias a Agregar

```json
{
  "dependencies": {
    "@google/generative-ai": "^0.21.0",
    "@mediapipe/tasks-vision": "^0.10.0",
    "@supabase/supabase-js": "^2.x",
    "zustand": "^4.x",
    "zod": "^3.x"
  }
}
```

### 1.3 Entregables Fase 1
- [x] Estructura de carpetas reorganizada
- [x] Zustand store para estado global
- [x] Event bus básico para comunicación
- [x] Configuración de variables de entorno segura
- [x] Tipos actualizados para nuevas features

**Estado: COMPLETADA** (Commit: 3516135)

---

## FASE 2: Integración Real con Gemini API
**Duración estimada: Sprint 2-3**

### 2.1 Pipeline de Análisis

```
┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│   Captura    │───▶│  MediaPipe   │───▶│   Gemini     │───▶│   Resultado  │
│   Video      │    │  Keypoints   │    │   Analysis   │    │   UI         │
└──────────────┘    └──────────────┘    └──────────────┘    └──────────────┘
      │                    │                    │                    │
      ▼                    ▼                    ▼                    ▼
   Frames              33 puntos           Insights            BioSignature
   @30fps              3D + conf.          biomecánicos        + Issues
```

### 2.2 MediaPipe Integration

```typescript
// services/analysis/poseDetector.ts
import { PoseLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

export class PoseDetector {
  private landmarker: PoseLandmarker | null = null;

  async initialize() {
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
    );

    this.landmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: 'pose_landmarker_heavy.task',
        delegate: 'GPU'
      },
      runningMode: 'VIDEO',
      numPoses: 1
    });
  }

  detectPose(videoFrame: HTMLVideoElement, timestamp: number) {
    return this.landmarker?.detectForVideo(videoFrame, timestamp);
  }
}
```

### 2.3 Gemini Analysis Service

```typescript
// services/analysis/geminiAnalyzer.ts
interface BiomechanicsPrompt {
  exercise: string;
  keypoints: PoseLandmark[];
  frameSequence: KeypointFrame[];
}

export class GeminiAnalyzer {
  async analyzeMovement(data: BiomechanicsPrompt): Promise<AnalysisResult> {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      body: JSON.stringify({
        model: 'gemini-2.0-flash',
        contents: [{
          parts: [
            { text: this.buildPrompt(data) },
            { inlineData: { mimeType: 'application/json', data: JSON.stringify(data.keypoints) }}
          ]
        }]
      })
    });

    return this.parseResponse(await response.json());
  }

  private buildPrompt(data: BiomechanicsPrompt): string {
    return `
      Eres un experto biomecánico de NGX. Analiza estos keypoints de ${data.exercise}:

      EVALÚA:
      1. Ángulos articulares (cadera, rodilla, tobillo)
      2. Alineación de columna
      3. Distribución de peso (GRF estimado)
      4. Patrones de movimiento problemáticos

      RESPONDE EN JSON:
      {
        "score": 0-100,
        "bioSignature": { "stability", "power", "symmetry", "mobility" },
        "issues": [{ "time", "title", "severity", "desc", "coordinates" }],
        "physics": { "velocity", "peakForce", "rom" },
        "recommendations": []
      }
    `;
  }
}
```

### 2.4 Backend Proxy (Seguridad)

```typescript
// api/analyze.ts (Edge Function)
import { GoogleGenerativeAI } from '@google/generative-ai';

export default async function handler(req: Request) {
  // 1. Verificar autenticación
  const user = await verifyAuth(req);
  if (!user) return new Response('Unauthorized', { status: 401 });

  // 2. Verificar cuota
  const hasQuota = await checkQuota(user.id);
  if (!hasQuota) return new Response('Quota exceeded', { status: 429 });

  // 3. Llamar a Gemini
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const result = await model.generateContent(req.body.contents);

  // 4. Decrementar cuota
  await decrementQuota(user.id);

  // 5. Emitir evento para GENESIS
  await emitEvent('analysis.completed', { userId: user.id, result });

  return Response.json(result);
}
```

### 2.5 Entregables Fase 2
- [x] PoseDetector service con MediaPipe
- [x] GeminiAnalyzer service
- [x] API proxy segura (api/analyze.ts)
- [x] Integración con UI existente
- [x] Manejo de errores y fallbacks (mock mode)
- [ ] Tests de integración (pendiente)

**Estado: COMPLETADA** (Commit: 5dbaba2)

---

## FASE 3: Sistema de Límites y Autenticación
**Duración estimada: Sprint 3-4**

### 3.1 Modelo de Datos (Supabase)

```sql
-- Usuarios
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  genesis_user_id UUID -- Link a sistema GENESIS
);

-- Cuotas
CREATE TABLE quotas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  plan TEXT DEFAULT 'free', -- 'free' | 'genesis_basic' | 'genesis_pro'
  analyses_remaining INT DEFAULT 5,
  analyses_limit INT DEFAULT 5,
  reset_at TIMESTAMPTZ,
  features JSONB DEFAULT '{"ghostPlayer": false, "advancedMetrics": false}'
);

-- Uso
CREATE TABLE usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  action TEXT NOT NULL, -- 'analysis' | 'chat' | 'export'
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 3.2 Tiers y Límites

| Feature | Free (Lead Magnet) | Genesis Basic | Genesis Pro |
|---------|-------------------|---------------|-------------|
| Análisis/mes | 5 | 50 | Unlimited |
| Ghost Player | Solo 1 | Si | Si |
| Historial | 7 días | 30 días | Forever |
| Chat con Blaze | 3 msgs/análisis | 20 msgs | Unlimited |
| Export PDF | No | Si | Si |
| Métricas avanzadas | No | Básicas | Completas |
| Agentes GENESIS | Solo Biomech | 3 agentes | 10 agentes |

### 3.3 Quota Service

```typescript
// services/quota/quotaService.ts
import { supabase } from '@/lib/supabase';

export interface QuotaState {
  canAnalyze: boolean;
  remaining: number;
  limit: number;
  resetAt: Date;
  features: FeatureFlags;
}

export class QuotaService {
  async getQuota(userId: string): Promise<QuotaState> {
    const { data } = await supabase
      .from('quotas')
      .select('*')
      .eq('user_id', userId)
      .single();

    return {
      canAnalyze: data.analyses_remaining > 0,
      remaining: data.analyses_remaining,
      limit: data.analyses_limit,
      resetAt: new Date(data.reset_at),
      features: data.features
    };
  }

  async consumeAnalysis(userId: string): Promise<boolean> {
    const { error } = await supabase.rpc('decrement_analysis', {
      p_user_id: userId
    });
    return !error;
  }
}
```

### 3.4 UI de Límites

```typescript
// components/QuotaIndicator.tsx
export const QuotaIndicator: React.FC<{ quota: QuotaState }> = ({ quota }) => {
  const percentage = (quota.remaining / quota.limit) * 100;

  return (
    <div className="glass-panel p-3 rounded-xl">
      <div className="flex justify-between text-xs mb-2">
        <span className="text-neutral-400">Análisis restantes</span>
        <span className="text-ngx-400 font-bold">{quota.remaining}/{quota.limit}</span>
      </div>
      <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-ngx-500 transition-all"
          style={{ width: `${percentage}%` }}
        />
      </div>
      {quota.remaining === 0 && (
        <button className="mt-3 w-full py-2 bg-ngx-600 rounded-lg text-xs font-bold">
          Desbloquear con GENESIS
        </button>
      )}
    </div>
  );
};
```

### 3.5 Entregables Fase 3
- [x] Autenticación con Supabase Auth (src/services/auth/)
- [x] Modelo de datos de cuotas (supabase/schema.sql)
- [x] QuotaService completo (src/services/quota/)
- [x] UI de indicador de límites (QuotaDisplay, UpgradeModal)
- [x] Lógica de bloqueo cuando se agota cuota
- [x] Paywall/Upsell a GENESIS (UpgradeModal)
- [x] Edge function de verificación (api/quota.ts)

**Estado: COMPLETADA** (Commit: 5763ee9)

---

## FASE 4: Conectividad con GENESIS (Multi-Agente)
**Duración estimada: Sprint 4-5**

### 4.1 Patrón de Comunicación: Event-Driven

```
Genesis Biomechanics                    GENESIS Platform
      │                                       │
      │  ┌─────────────────────────────────┐ │
      │  │         Event Bus (Redis/NATS)  │ │
      │  └─────────────────────────────────┘ │
      │         │                   │        │
      ▼         ▼                   ▼        ▼
┌──────────┐  Events:           ┌──────────────────┐
│Biomech   │  • analysis.done   │  Agent Router    │
│Agent     │  • user.quota.low  │                  │
│          │  • upgrade.clicked │  ┌────┐ ┌────┐   │
└──────────┘                    │  │Nutr│ │Recov│  │
                                │  └────┘ └────┘   │
                                │  ┌────┐ ┌────┐   │
                                │  │Prog│ │Psych│  │
                                │  └────┘ └────┘   │
                                └──────────────────┘
```

### 4.2 Event Types

```typescript
// services/events/types.ts
export type GenesisEvent =
  | { type: 'biomech.analysis.completed'; payload: AnalysisResult }
  | { type: 'biomech.issue.detected'; payload: BiomechIssue }
  | { type: 'user.quota.depleted'; payload: { userId: string } }
  | { type: 'user.upgrade.requested'; payload: { userId: string; plan: string } }
  | { type: 'genesis.recommendation'; payload: AgentRecommendation };

export interface AgentRecommendation {
  fromAgent: 'nutrition' | 'recovery' | 'programming' | 'psychology' | 'biomech';
  toAgent?: string;
  priority: 'low' | 'medium' | 'high';
  message: string;
  actionRequired: boolean;
  data: Record<string, unknown>;
}
```

### 4.3 Event Emitter Service

```typescript
// services/events/eventBus.ts
export class GenesisEventBus {
  private endpoint: string;

  constructor() {
    this.endpoint = process.env.GENESIS_EVENT_ENDPOINT!;
  }

  async emit(event: GenesisEvent): Promise<void> {
    await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GENESIS_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        source: 'genesis-biomechanics',
        timestamp: Date.now(),
        ...event
      })
    });
  }

  // Para recibir recomendaciones de otros agentes
  subscribe(callback: (event: GenesisEvent) => void): void {
    // WebSocket o SSE connection a GENESIS
  }
}
```

### 4.4 Cross-Agent Intelligence

```typescript
// Ejemplo: Después de detectar knee valgus
async function handleAnalysisComplete(result: AnalysisResult) {
  const eventBus = new GenesisEventBus();

  // Emitir resultado principal
  await eventBus.emit({
    type: 'biomech.analysis.completed',
    payload: result
  });

  // Si hay issues de alta severidad, notificar a agentes relevantes
  for (const issue of result.issues?.filter(i => i.severity === 'high') ?? []) {
    if (issue.title.includes('Valgus') || issue.title.includes('Glute')) {
      // Notificar al agente de Programming para ajustar entrenamiento
      await eventBus.emit({
        type: 'biomech.issue.detected',
        payload: {
          ...issue,
          recommendation: 'Incluir activación de glúteo medio en warm-up'
        }
      });
    }
  }
}
```

### 4.5 Teaser de GENESIS en UI

```typescript
// components/GenesisTeaser.tsx
export const GenesisTeaser: React.FC = () => {
  const agents = [
    { id: 'nutrition', name: 'Nutrition AI', icon: Apple, locked: true },
    { id: 'recovery', name: 'Recovery AI', icon: Moon, locked: true },
    { id: 'programming', name: 'Program AI', icon: Dumbbell, locked: true },
    // ... más agentes
  ];

  return (
    <div className="glass-panel p-4 rounded-2xl border border-ngx-500/30">
      <h3 className="text-sm font-bold text-ngx-400 mb-3">
        Desbloquea el poder completo de GENESIS
      </h3>
      <div className="grid grid-cols-5 gap-2 mb-4">
        {agents.map(agent => (
          <div key={agent.id} className="relative">
            <agent.icon className="text-neutral-600" size={24} />
            {agent.locked && (
              <Lock size={10} className="absolute -top-1 -right-1 text-neutral-500" />
            )}
          </div>
        ))}
      </div>
      <p className="text-xs text-neutral-400 mb-3">
        10 agentes IA trabajando juntos para optimizar cada aspecto de tu entrenamiento
      </p>
      <button className="w-full py-3 bg-gradient-to-r from-ngx-600 to-purple-600 rounded-xl font-bold text-sm">
        Conocer GENESIS
      </button>
    </div>
  );
};
```

### 4.6 Entregables Fase 4
- [x] GenesisEventBus service (estructura básica en src/services/events/)
- [x] Tipos de eventos definidos (src/types/)
- [ ] Integración post-análisis con eventos
- [ ] UI teaser de GENESIS
- [ ] Webhook receiver para recomendaciones
- [ ] Deep linking a GENESIS platform

**Estado: PENDIENTE** - Event bus base creado, falta integración con plataforma GENESIS

---

## Cronograma Sugerido

```
Semana 1-2:  FASE 1 - Arquitectura Base
Semana 3-5:  FASE 2 - Integración Gemini + MediaPipe
Semana 5-7:  FASE 3 - Sistema de Límites
Semana 7-9:  FASE 4 - Conectividad GENESIS
Semana 10:   Testing, QA, Deploy
```

---

## Stack Tecnológico Final

| Capa | Tecnología |
|------|------------|
| Frontend | React 19, TypeScript, Tailwind, Zustand |
| Pose Estimation | MediaPipe Tasks Vision |
| AI Analysis | Gemini 2.0 Flash API |
| Backend | Vercel Edge Functions / Supabase Functions |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Events | Supabase Realtime / Redis |
| Analytics | Posthog / Mixpanel |

---

## Métricas de Éxito (Lead Magnet)

| Métrica | Target |
|---------|--------|
| Signup rate | >40% de visitantes |
| Analysis completion | >80% inician análisis |
| Quota depletion | >60% agotan cuota free |
| Upgrade click-through | >15% click en "Conocer GENESIS" |
| Conversion a GENESIS | >5% de usuarios free |

---

## Siguientes Pasos Inmediatos

### Completados:
- [x] **Aprobar plan** - Plan aprobado e implementación iniciada
- [x] **Setup inicial** - Estructura de carpetas, dependencias, Zustand
- [x] **Spike técnico** - MediaPipe + Gemini integrados con mock fallback
- [x] **Auth + Quotas** - Sistema completo con Supabase

### Pendientes:
1. **Configurar Supabase en producción** - Crear proyecto, ejecutar schema.sql
2. **Configurar variables de entorno** - GEMINI_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY
3. **Deploy a Vercel/Netlify** - Edge functions para API proxy
4. **Completar Fase 4** - Integración real con GENESIS platform
5. **Tests e2e** - Playwright o Cypress para flujos críticos

---

## Progreso General

| Fase | Estado | Commit |
|------|--------|--------|
| Fase 1: Arquitectura | ✅ Completada | 3516135 |
| Fase 2: Gemini + MediaPipe | ✅ Completada | 5dbaba2 |
| Fase 3: Auth + Quotas | ✅ Completada | 5763ee9 |
| Fase 4: GENESIS Connect | ⏳ Pendiente | - |

---

*Documento generado para NGX Genesis Biomechanics*
*Última actualización: 2024-12-06*
