// ============================================
// GENESIS BIOMECHANICS - QUOTA API ENDPOINT
// Server-side quota management
// Deploy to: Vercel Edge Functions / Netlify Functions
// ============================================

interface QuotaResponse {
  success: boolean;
  data?: {
    plan: 'free' | 'genesis_basic' | 'genesis_pro';
    analysesRemaining: number;
    analysesLimit: number;
    chatMessagesRemaining: number;
    chatMessagesLimit: number;
    resetAt: string | null;
    features: {
      ghostPlayer: boolean;
      advancedMetrics: boolean;
      exportPdf: boolean;
      extendedHistory: boolean;
      unlimitedChat: boolean;
    };
  };
  error?: { code: string; message: string };
}

// Plan configurations
const PLAN_CONFIGS = {
  free: {
    analysesPerMonth: 5,
    chatMessagesPerAnalysis: 3,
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
    features: {
      ghostPlayer: true,
      advancedMetrics: true,
      exportPdf: true,
      extendedHistory: true,
      unlimitedChat: true,
    },
  },
};

/**
 * Main handler for quota endpoint
 */
export default async function handler(request: Request): Promise<Response> {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Content-Type': 'application/json',
  };

  // Handle CORS preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers });
  }

  const url = new URL(request.url);
  const userId = url.searchParams.get('userId');

  try {
    if (request.method === 'GET') {
      // Get quota for user
      const quota = await getQuota(userId);
      return new Response(
        JSON.stringify({ success: true, data: quota }),
        { status: 200, headers }
      );
    }

    if (request.method === 'POST') {
      const body = await request.json();

      if (url.pathname.endsWith('/decrement')) {
        // Decrement analysis count
        const success = await decrementAnalysis(userId || body.userId);
        return new Response(
          JSON.stringify({ success }),
          { status: success ? 200 : 429, headers }
        );
      }

      if (url.pathname.endsWith('/upgrade')) {
        // Upgrade plan
        const { plan } = body;
        const quota = await upgradePlan(userId || body.userId, plan);
        return new Response(
          JSON.stringify({ success: true, data: quota }),
          { status: 200, headers }
        );
      }
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: { code: 'BAD_REQUEST', message: 'Invalid request' },
      }),
      { status: 400, headers }
    );
  } catch (error) {
    console.error('[API] Quota error:', error);

    return new Response(
      JSON.stringify({
        success: false,
        error: {
          code: 'QUOTA_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      }),
      { status: 500, headers }
    );
  }
}

/**
 * Get quota for user
 * In production, this would query Supabase
 */
async function getQuota(userId: string | null) {
  // TODO: Query from Supabase
  // For now, return default free quota

  const plan = 'free' as const;
  const config = PLAN_CONFIGS[plan];

  const resetAt = new Date();
  resetAt.setMonth(resetAt.getMonth() + 1);
  resetAt.setDate(1);
  resetAt.setHours(0, 0, 0, 0);

  return {
    plan,
    analysesRemaining: config.analysesPerMonth,
    analysesLimit: config.analysesPerMonth,
    chatMessagesRemaining: config.chatMessagesPerAnalysis,
    chatMessagesLimit: config.chatMessagesPerAnalysis,
    resetAt: resetAt.toISOString(),
    features: config.features,
  };
}

/**
 * Decrement analysis count
 */
async function decrementAnalysis(userId: string | null): Promise<boolean> {
  // TODO: Update in Supabase
  // For now, always return true
  return true;
}

/**
 * Upgrade user plan
 */
async function upgradePlan(userId: string | null, plan: keyof typeof PLAN_CONFIGS) {
  const config = PLAN_CONFIGS[plan];

  const resetAt = new Date();
  resetAt.setMonth(resetAt.getMonth() + 1);
  resetAt.setDate(1);
  resetAt.setHours(0, 0, 0, 0);

  return {
    plan,
    analysesRemaining: config.analysesPerMonth,
    analysesLimit: config.analysesPerMonth,
    chatMessagesRemaining: config.chatMessagesPerAnalysis,
    chatMessagesLimit: config.chatMessagesPerAnalysis,
    resetAt: resetAt.toISOString(),
    features: config.features,
  };
}

// For Vercel Edge Runtime
export const config = {
  runtime: 'edge',
};
