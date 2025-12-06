// ============================================
// GENESIS BIOMECHANICS - ANALYZE API ENDPOINT
// Server-side proxy for Gemini API (security)
// Deploy to: Vercel Edge Functions / Netlify Functions
// ============================================

import { GoogleGenerativeAI } from '@google/generative-ai';

// Types
interface AnalyzeRequest {
  inputMode: 'video' | 'photo' | 'text';
  exercise?: string;
  textInput?: string;
  imageData?: string;
  poseSequence?: {
    frames: Array<{
      timestamp: number;
      landmarks: Array<{ x: number; y: number; z: number; visibility?: number }>;
    }>;
    duration: number;
    fps: number;
  };
}

interface ApiResponse {
  success: boolean;
  data?: unknown;
  error?: { code: string; message: string };
}

// Configuration
const GEMINI_MODEL = 'gemini-2.0-flash';

// Prompts
const VIDEO_ANALYSIS_PROMPT = `Eres un experto biomecánico de NGX. Analiza los datos de pose del ejercicio: {exercise}.

Datos de pose: {poseData}

Responde en JSON con:
{
  "score": 0-100,
  "signature": {"stability": 0-100, "power": 0-100, "symmetry": 0-100, "mobility": 0-100},
  "physics": {"velocity": m/s, "peakForce": N, "rom": grados},
  "biomechanics": {
    "angles": {"hip": grados, "knee": grados, "ankle": grados},
    "grf": {"left": N, "right": N, "balance": 0-100},
    "muscles": [{"name": "", "value": 0-100, "role": "agonist|antagonist|stabilizer"}]
  },
  "issues": [{"time": "", "title": "", "severity": "high|medium|low", "desc": "", "coordinates": {"x": 0-100, "y": 0-100}}],
  "summary": ""
}`;

const TEXT_ANALYSIS_PROMPT = `Eres un experto biomecánico de NGX. Analiza esta consulta:

{userInput}

Responde en JSON con:
{
  "score": 0-100,
  "exercise": "nombre del protocolo",
  "summary": "análisis en 2-3 oraciones",
  "steps": ["paso 1", "paso 2", "paso 3"]
}`;

/**
 * Main handler for analyze endpoint
 * Compatible with Vercel Edge Functions
 */
export default async function handler(request: Request): Promise<Response> {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Content-Type': 'application/json',
  };

  // Handle CORS preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers });
  }

  // Only allow POST
  if (request.method !== 'POST') {
    return new Response(
      JSON.stringify({
        success: false,
        error: { code: 'METHOD_NOT_ALLOWED', message: 'Only POST allowed' },
      }),
      { status: 405, headers }
    );
  }

  try {
    // Parse request body
    const body: AnalyzeRequest = await request.json();

    // Validate API key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          success: false,
          error: { code: 'CONFIG_ERROR', message: 'API key not configured' },
        }),
        { status: 500, headers }
      );
    }

    // Initialize Gemini
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

    let result;

    switch (body.inputMode) {
      case 'text':
        result = await analyzeText(model, body.textInput || '');
        break;

      case 'photo':
        result = await analyzeImage(model, body.imageData || '', body.exercise);
        break;

      case 'video':
      default:
        result = await analyzeVideo(model, body.poseSequence, body.exercise);
        break;
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: result,
      }),
      { status: 200, headers }
    );
  } catch (error) {
    console.error('[API] Analysis error:', error);

    return new Response(
      JSON.stringify({
        success: false,
        error: {
          code: 'ANALYSIS_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      }),
      { status: 500, headers }
    );
  }
}

/**
 * Analyze text input
 */
async function analyzeText(
  model: ReturnType<GoogleGenerativeAI['getGenerativeModel']>,
  userInput: string
): Promise<unknown> {
  const prompt = TEXT_ANALYSIS_PROMPT.replace('{userInput}', userInput);

  const result = await model.generateContent(prompt);
  const response = await result.response;
  const text = response.text();

  return parseJsonResponse(text);
}

/**
 * Analyze image input
 */
async function analyzeImage(
  model: ReturnType<GoogleGenerativeAI['getGenerativeModel']>,
  imageData: string,
  exercise?: string
): Promise<unknown> {
  const base64Data = imageData.split(',')[1] || imageData;

  const prompt = `Analiza esta imagen de ${exercise || 'postura/ejercicio'}.
Evalúa alineación, posibles desequilibrios y áreas de mejora.
Responde en JSON con: score, signature, issues, summary`;

  const result = await model.generateContent([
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

  return parseJsonResponse(text);
}

/**
 * Analyze video/pose sequence
 */
async function analyzeVideo(
  model: ReturnType<GoogleGenerativeAI['getGenerativeModel']>,
  poseSequence: AnalyzeRequest['poseSequence'],
  exercise?: string
): Promise<unknown> {
  const prompt = VIDEO_ANALYSIS_PROMPT
    .replace('{exercise}', exercise || 'Unknown Exercise')
    .replace('{poseData}', JSON.stringify(poseSequence?.frames?.slice(0, 10) || []));

  const result = await model.generateContent(prompt);
  const response = await result.response;
  const text = response.text();

  return parseJsonResponse(text);
}

/**
 * Parse JSON from Gemini response
 */
function parseJsonResponse(text: string): unknown {
  try {
    // Try to extract JSON from markdown code blocks
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[1]);
    }

    // Try direct JSON parse
    return JSON.parse(text);
  } catch {
    // Return as-is if not JSON
    return { rawResponse: text };
  }
}

// For Vercel Edge Runtime
export const config = {
  runtime: 'edge',
};
