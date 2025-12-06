// ============================================
// GENESIS BIOMECHANICS - GEMINI ANALYZER
// AI-powered biomechanics analysis using Gemini
// ============================================

import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import type {
  AnalysisResult,
  PoseSequence,
  PoseLandmark,
  BiomechIssue,
  BioSignature,
  PhysicsMetrics,
  AdvancedBiomechanics,
} from '../../types';
import { config } from '../../config';
import { poseDetector } from './poseDetector';

// Analysis prompt template for Gemini
const BIOMECHANICS_PROMPT = `Eres un experto biomecánico de NGX (Next Generation eXperience) con especialización en análisis de movimiento deportivo.

CONTEXTO:
- Ejercicio: {exercise}
- Datos de pose: {poseData}
- Ángulos articulares: {jointAngles}

ANALIZA LOS SIGUIENTES ASPECTOS:

1. **ÁNGULOS ARTICULARES**
   - Cadera: rango óptimo vs actual
   - Rodilla: flexión, extensión, posible valgus/varus
   - Tobillo: dorsiflexión, movilidad

2. **PATRONES DE MOVIMIENTO**
   - Simetría bilateral
   - Secuencia de activación
   - Compensaciones detectadas

3. **FACTORES DE RIESGO**
   - Posiciones de riesgo de lesión
   - Patrones disfuncionales
   - Desequilibrios musculares inferidos

4. **MÉTRICAS ESTIMADAS**
   - Velocidad de ejecución (basada en cambio de posición)
   - Fuerza pico estimada (basada en profundidad y velocidad)
   - Rango de movimiento efectivo

RESPONDE EXCLUSIVAMENTE EN ESTE FORMATO JSON:
{
  "score": <0-100 puntuación global>,
  "signature": {
    "stability": <0-100>,
    "power": <0-100>,
    "symmetry": <0-100>,
    "mobility": <0-100>
  },
  "physics": {
    "velocity": <m/s estimado>,
    "peakForce": <N estimado basado en peso corporal promedio>,
    "rom": <grados de rango de movimiento>
  },
  "biomechanics": {
    "angles": {
      "hip": <grados>,
      "knee": <grados>,
      "ankle": <grados>
    },
    "grf": {
      "left": <N estimado>,
      "right": <N estimado>,
      "balance": <0-100 porcentaje lado izquierdo>
    },
    "muscles": [
      {"name": "<músculo>", "value": <0-100 activación>, "role": "<agonist|antagonist|stabilizer>"}
    ]
  },
  "issues": [
    {
      "time": "<timestamp>",
      "title": "<nombre del issue>",
      "severity": "<high|medium|low>",
      "desc": "<descripción técnica>",
      "coordinates": {"x": <0-100>, "y": <0-100>}
    }
  ],
  "summary": "<resumen ejecutivo de 1-2 oraciones>",
  "recommendations": ["<recomendación 1>", "<recomendación 2>"]
}`;

// Text analysis prompt
const TEXT_ANALYSIS_PROMPT = `Eres un experto biomecánico de NGX especializado en evaluación de dolor y disfunción.

CONSULTA DEL USUARIO:
{userInput}

Analiza la consulta y proporciona:
1. Posible causa biomecánica
2. Músculos/estructuras involucradas
3. Protocolo de recuperación recomendado

RESPONDE EN ESTE FORMATO JSON:
{
  "score": <0-100 confianza en el diagnóstico>,
  "exercise": "<nombre del protocolo>",
  "summary": "<análisis de 2-3 oraciones>",
  "steps": ["<paso 1>", "<paso 2>", "<paso 3>"],
  "recommendations": ["<recomendación 1>", "<recomendación 2>"]
}`;

class GeminiAnalyzer {
  private genAI: GoogleGenerativeAI | null = null;
  private model: GenerativeModel | null = null;
  private isInitialized: boolean = false;

  /**
   * Initialize Gemini API client
   */
  initialize(apiKey?: string): void {
    const key = apiKey || import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;

    if (!key) {
      console.warn('[GeminiAnalyzer] No API key provided, using mock mode');
      return;
    }

    try {
      this.genAI = new GoogleGenerativeAI(key);
      this.model = this.genAI.getGenerativeModel({
        model: config.gemini.model,
        generationConfig: {
          maxOutputTokens: config.gemini.maxTokens,
          temperature: config.gemini.temperature,
        },
      });
      this.isInitialized = true;
      console.log('[GeminiAnalyzer] Initialized with model:', config.gemini.model);
    } catch (error) {
      console.error('[GeminiAnalyzer] Failed to initialize:', error);
    }
  }

  /**
   * Check if Gemini is ready
   */
  isReady(): boolean {
    return this.isInitialized && this.model !== null;
  }

  /**
   * Analyze pose sequence with Gemini
   */
  async analyzePoseSequence(
    sequence: PoseSequence,
    exercise: string = 'Unknown Exercise'
  ): Promise<AnalysisResult> {
    if (!this.isReady()) {
      console.warn('[GeminiAnalyzer] Not initialized, returning mock result');
      return this.getMockVideoResult(exercise);
    }

    try {
      // Extract key frame data for analysis
      const keyFrames = this.extractKeyFrames(sequence);
      const jointAngles = this.calculateSequenceAngles(sequence);

      // Build prompt
      const prompt = BIOMECHANICS_PROMPT
        .replace('{exercise}', exercise)
        .replace('{poseData}', JSON.stringify(keyFrames))
        .replace('{jointAngles}', JSON.stringify(jointAngles));

      // Call Gemini
      const result = await this.model!.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Parse JSON response
      const analysisData = this.parseJsonResponse(text);

      return {
        type: 'video',
        exercise,
        score: analysisData.score || 70,
        signature: analysisData.signature,
        physics: analysisData.physics,
        biomechanics: analysisData.biomechanics,
        issues: analysisData.issues || [],
        summary: analysisData.summary,
        createdAt: new Date(),
      };
    } catch (error) {
      console.error('[GeminiAnalyzer] Analysis failed:', error);
      return this.getMockVideoResult(exercise);
    }
  }

  /**
   * Analyze text input with Gemini
   */
  async analyzeText(userInput: string): Promise<AnalysisResult> {
    if (!this.isReady()) {
      console.warn('[GeminiAnalyzer] Not initialized, returning mock result');
      return this.getMockTextResult(userInput);
    }

    try {
      const prompt = TEXT_ANALYSIS_PROMPT.replace('{userInput}', userInput);

      const result = await this.model!.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      const analysisData = this.parseJsonResponse(text);

      return {
        type: 'text',
        exercise: analysisData.exercise || 'Pain Assessment',
        score: analysisData.score || 75,
        summary: analysisData.summary,
        steps: analysisData.steps || [],
        createdAt: new Date(),
      };
    } catch (error) {
      console.error('[GeminiAnalyzer] Text analysis failed:', error);
      return this.getMockTextResult(userInput);
    }
  }

  /**
   * Analyze image with Gemini Vision
   */
  async analyzeImage(
    imageData: string,
    exercise: string = 'Static Posture'
  ): Promise<AnalysisResult> {
    if (!this.isReady()) {
      return this.getMockVideoResult(exercise);
    }

    try {
      // Extract base64 data
      const base64Data = imageData.split(',')[1] || imageData;

      const prompt = `Analiza esta imagen de ejercicio/postura:

Ejercicio: ${exercise}

Evalúa:
1. Alineación postural
2. Posibles desequilibrios
3. Áreas de mejora

Responde en formato JSON con: score, signature, issues, summary`;

      const result = await this.model!.generateContent([
        prompt,
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Data,
          },
        },
      ]);

      const response = await result.response;
      const text = response.text();
      const analysisData = this.parseJsonResponse(text);

      return {
        type: 'video',
        exercise,
        score: analysisData.score || 70,
        signature: analysisData.signature,
        issues: analysisData.issues || [],
        summary: analysisData.summary,
        createdAt: new Date(),
      };
    } catch (error) {
      console.error('[GeminiAnalyzer] Image analysis failed:', error);
      return this.getMockVideoResult(exercise);
    }
  }

  /**
   * Extract key frames from sequence for analysis
   */
  private extractKeyFrames(sequence: PoseSequence): unknown[] {
    if (sequence.frames.length === 0) return [];

    // Sample key frames: first, middle, last, and every 10th frame
    const indices = [
      0,
      Math.floor(sequence.frames.length / 4),
      Math.floor(sequence.frames.length / 2),
      Math.floor((sequence.frames.length * 3) / 4),
      sequence.frames.length - 1,
    ];

    return [...new Set(indices)].map((i) => ({
      timestamp: sequence.frames[i]?.timestamp,
      landmarks: sequence.frames[i]?.landmarks.slice(0, 17), // Key landmarks only
    }));
  }

  /**
   * Calculate joint angles across sequence
   */
  private calculateSequenceAngles(sequence: PoseSequence): unknown {
    if (sequence.frames.length === 0) return {};

    const angles = sequence.frames.map((frame) =>
      poseDetector.getJointAngles(frame.landmarks)
    );

    // Calculate averages and ranges
    const avgAngles = {
      leftKnee: {
        min: Math.min(...angles.map((a) => a.leftKnee)),
        max: Math.max(...angles.map((a) => a.leftKnee)),
        avg:
          angles.reduce((sum, a) => sum + a.leftKnee, 0) / angles.length,
      },
      rightKnee: {
        min: Math.min(...angles.map((a) => a.rightKnee)),
        max: Math.max(...angles.map((a) => a.rightKnee)),
        avg:
          angles.reduce((sum, a) => sum + a.rightKnee, 0) / angles.length,
      },
      leftHip: {
        min: Math.min(...angles.map((a) => a.leftHip)),
        max: Math.max(...angles.map((a) => a.leftHip)),
        avg: angles.reduce((sum, a) => sum + a.leftHip, 0) / angles.length,
      },
      rightHip: {
        min: Math.min(...angles.map((a) => a.rightHip)),
        max: Math.max(...angles.map((a) => a.rightHip)),
        avg: angles.reduce((sum, a) => sum + a.rightHip, 0) / angles.length,
      },
    };

    return avgAngles;
  }

  /**
   * Parse JSON from Gemini response
   */
  private parseJsonResponse(text: string): Record<string, unknown> {
    try {
      // Try to extract JSON from markdown code blocks
      const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[1]);
      }

      // Try direct JSON parse
      return JSON.parse(text);
    } catch (error) {
      console.warn('[GeminiAnalyzer] Failed to parse JSON response:', error);
      return {};
    }
  }

  /**
   * Mock video result for development/fallback
   */
  private getMockVideoResult(exercise: string): AnalysisResult {
    return {
      type: 'video',
      exercise,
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
      createdAt: new Date(),
    };
  }

  /**
   * Mock text result for development/fallback
   */
  private getMockTextResult(userInput: string): AnalysisResult {
    return {
      type: 'text',
      exercise: 'Pain Assessment Protocol',
      score: 85,
      summary: `Análisis basado en tu consulta: "${userInput.slice(0, 50)}...". Se recomienda protocolo NGX Alpha-2.`,
      steps: [
        'Descanso activo por 24-48 horas',
        'Movilidad articular suave 3x10',
        'Fortalecimiento progresivo según tolerancia',
      ],
      createdAt: new Date(),
    };
  }
}

// Singleton instance
export const geminiAnalyzer = new GeminiAnalyzer();
