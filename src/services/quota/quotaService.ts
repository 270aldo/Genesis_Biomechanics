// ============================================
// GENESIS BIOMECHANICS - QUOTA SERVICE
// Manages usage limits and feature access
// Supabase integration with localStorage fallback
// ============================================

import type { QuotaState, PlanTier, FeatureFlags } from '../../types';
import { config } from '../../config';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { eventBus, emitQuotaDepleted } from '../events';

// Storage keys
const QUOTA_STORAGE_KEY = 'ngx_biomech_quota';
const USAGE_STORAGE_KEY = 'ngx_biomech_usage';

interface UsageLog {
  action: 'analysis' | 'chat' | 'export';
  timestamp: number;
  metadata?: Record<string, unknown>;
}

interface SupabaseQuota {
  id: string;
  user_id: string;
  plan: PlanTier;
  analyses_remaining: number;
  analyses_limit: number;
  chat_messages_remaining: number;
  chat_messages_limit: number;
  reset_at: string | null;
  features: FeatureFlags;
}

class QuotaService {
  private cachedQuota: QuotaState | null = null;
  private cacheExpiry: number = 0;
  private readonly CACHE_TTL = 60000; // 1 minute cache

  /**
   * Get current quota state from Supabase or localStorage
   */
  async getQuota(userId?: string): Promise<QuotaState> {
    // Check cache first
    if (this.cachedQuota && Date.now() < this.cacheExpiry) {
      return this.cachedQuota;
    }

    // If Supabase is configured and user is authenticated, fetch from DB
    if (isSupabaseConfigured() && userId) {
      try {
        const quota = await this.fetchSupabaseQuota(userId);
        if (quota) {
          this.setCachedQuota(quota);
          return quota;
        }
      } catch (error) {
        console.warn('[QuotaService] Failed to fetch quota from Supabase:', error);
      }
    }

    // Fall back to local storage
    const localQuota = this.getLocalQuota();
    this.setCachedQuota(localQuota);
    return localQuota;
  }

  /**
   * Fetch quota from Supabase
   */
  private async fetchSupabaseQuota(userId: string): Promise<QuotaState | null> {
    const { data, error } = await supabase
      .from('quotas')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No quota found, create one
        return this.createSupabaseQuota(userId);
      }
      throw error;
    }

    return this.mapSupabaseToQuotaState(data as SupabaseQuota);
  }

  /**
   * Create initial quota in Supabase
   */
  private async createSupabaseQuota(userId: string): Promise<QuotaState> {
    const defaultQuota = this.getDefaultQuota('free');

    const { data, error } = await supabase
      .from('quotas')
      .insert({
        user_id: userId,
        plan: 'free',
        analyses_remaining: defaultQuota.analysesRemaining,
        analyses_limit: defaultQuota.analysesLimit,
        chat_messages_remaining: defaultQuota.chatMessagesRemaining,
        chat_messages_limit: defaultQuota.chatMessagesLimit,
        reset_at: defaultQuota.resetAt?.toISOString(),
        features: defaultQuota.features,
      })
      .select()
      .single();

    if (error) {
      console.error('[QuotaService] Failed to create quota:', error);
      return defaultQuota;
    }

    return this.mapSupabaseToQuotaState(data as SupabaseQuota);
  }

  /**
   * Map Supabase row to QuotaState
   */
  private mapSupabaseToQuotaState(data: SupabaseQuota): QuotaState {
    return {
      plan: data.plan,
      analysesRemaining: data.analyses_remaining,
      analysesLimit: data.analyses_limit,
      chatMessagesRemaining: data.chat_messages_remaining,
      chatMessagesLimit: data.chat_messages_limit,
      resetAt: data.reset_at ? new Date(data.reset_at) : null,
      features: data.features as FeatureFlags,
    };
  }

  /**
   * Set cached quota with TTL
   */
  private setCachedQuota(quota: QuotaState): void {
    this.cachedQuota = quota;
    this.cacheExpiry = Date.now() + this.CACHE_TTL;
  }

  /**
   * Clear quota cache
   */
  clearCache(): void {
    this.cachedQuota = null;
    this.cacheExpiry = 0;
  }

  /**
   * Get quota from local storage
   */
  private getLocalQuota(): QuotaState {
    try {
      const stored = localStorage.getItem(QUOTA_STORAGE_KEY);
      if (stored) {
        const quota = JSON.parse(stored) as QuotaState;

        // Check if quota needs reset (new month)
        if (quota.resetAt && new Date(quota.resetAt) < new Date()) {
          return this.resetLocalQuota(quota.plan);
        }

        return quota;
      }
    } catch (error) {
      console.warn('[QuotaService] Failed to parse stored quota');
    }

    // Return default free quota
    return this.getDefaultQuota('free');
  }

  /**
   * Get default quota for a plan
   */
  getDefaultQuota(plan: PlanTier): QuotaState {
    const planConfig = config.quotas[plan];
    const resetAt = new Date();
    resetAt.setMonth(resetAt.getMonth() + 1);
    resetAt.setDate(1);
    resetAt.setHours(0, 0, 0, 0);

    return {
      plan,
      analysesRemaining: planConfig.analysesPerMonth,
      analysesLimit: planConfig.analysesPerMonth,
      chatMessagesRemaining: planConfig.chatMessagesPerAnalysis,
      chatMessagesLimit: planConfig.chatMessagesPerAnalysis,
      resetAt,
      features: planConfig.features,
    };
  }

  /**
   * Reset quota for new period
   */
  private resetLocalQuota(plan: PlanTier): QuotaState {
    const quota = this.getDefaultQuota(plan);
    this.saveLocalQuota(quota);
    return quota;
  }

  /**
   * Save quota to local storage
   */
  private saveLocalQuota(quota: QuotaState): void {
    try {
      localStorage.setItem(QUOTA_STORAGE_KEY, JSON.stringify(quota));
    } catch (error) {
      console.error('[QuotaService] Failed to save quota');
    }
  }

  /**
   * Consume an analysis credit
   */
  async consumeAnalysis(userId?: string): Promise<boolean> {
    const quota = await this.getQuota(userId);

    // Unlimited plan
    if (quota.analysesLimit === -1) {
      await this.logUsage(userId, 'analysis');
      return true;
    }

    // Check if quota available
    if (quota.analysesRemaining <= 0) {
      await emitQuotaDepleted(userId || 'anonymous');
      return false;
    }

    // Decrement quota
    const newRemaining = quota.analysesRemaining - 1;

    // Update in Supabase if configured and authenticated
    if (isSupabaseConfigured() && userId) {
      const success = await this.decrementSupabaseAnalysis(userId);
      if (!success) {
        return false;
      }
    } else {
      // Update local storage
      quota.analysesRemaining = newRemaining;
      this.saveLocalQuota(quota);
    }

    // Clear cache to force refresh
    this.clearCache();

    // Log usage
    await this.logUsage(userId, 'analysis');

    // Emit warning if running low
    if (newRemaining === 1) {
      await eventBus.emit('user.quota.warning', {
        remaining: newRemaining,
        type: 'analysis',
      });
    }

    // Emit depleted if now zero
    if (newRemaining === 0) {
      await emitQuotaDepleted(userId || 'anonymous');
    }

    return true;
  }

  /**
   * Decrement analysis in Supabase (uses atomic database function)
   */
  private async decrementSupabaseAnalysis(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('decrement_analysis', {
        p_user_id: userId,
      });

      if (error) {
        console.error('[QuotaService] Failed to decrement analysis:', error);
        return false;
      }

      return data as boolean;
    } catch (error) {
      console.error('[QuotaService] RPC error:', error);
      return false;
    }
  }

  /**
   * Consume a chat message credit
   */
  async consumeChatMessage(userId?: string): Promise<boolean> {
    const quota = await this.getQuota(userId);

    // Unlimited plan
    if (quota.chatMessagesLimit === -1) {
      await this.logUsage(userId, 'chat');
      return true;
    }

    // Check if quota available
    if (quota.chatMessagesRemaining <= 0) {
      return false;
    }

    // Decrement quota
    const newRemaining = quota.chatMessagesRemaining - 1;

    // Update in Supabase if configured and authenticated
    if (isSupabaseConfigured() && userId) {
      const { error } = await supabase
        .from('quotas')
        .update({
          chat_messages_remaining: newRemaining,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        console.error('[QuotaService] Failed to update chat messages:', error);
        return false;
      }
    } else {
      // Update local storage
      quota.chatMessagesRemaining = newRemaining;
      this.saveLocalQuota(quota);
    }

    // Clear cache and log
    this.clearCache();
    await this.logUsage(userId, 'chat');

    return true;
  }

  /**
   * Reset chat messages for new analysis
   */
  async resetChatMessages(userId?: string): Promise<void> {
    const quota = await this.getQuota(userId);
    const planConfig = config.quotas[quota.plan];
    const newLimit = planConfig.chatMessagesPerAnalysis;

    if (isSupabaseConfigured() && userId) {
      await supabase
        .from('quotas')
        .update({
          chat_messages_remaining: newLimit,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);
    } else {
      quota.chatMessagesRemaining = newLimit;
      this.saveLocalQuota(quota);
    }

    this.clearCache();
  }

  /**
   * Check if a feature is available
   */
  async hasFeature(
    feature: keyof FeatureFlags,
    userId?: string
  ): Promise<boolean> {
    const quota = await this.getQuota(userId);
    return quota.features[feature];
  }

  /**
   * Check if user can perform analysis
   */
  async canAnalyze(userId?: string): Promise<boolean> {
    const quota = await this.getQuota(userId);
    return quota.analysesLimit === -1 || quota.analysesRemaining > 0;
  }

  /**
   * Check if user can send chat message
   */
  async canChat(userId?: string): Promise<boolean> {
    const quota = await this.getQuota(userId);
    return quota.chatMessagesLimit === -1 || quota.chatMessagesRemaining > 0;
  }

  /**
   * Upgrade user plan
   */
  async upgradePlan(plan: PlanTier, userId?: string): Promise<QuotaState> {
    const newQuota = this.getDefaultQuota(plan);

    // Update in Supabase if configured and authenticated
    if (isSupabaseConfigured() && userId) {
      const { data, error } = await supabase
        .from('quotas')
        .update({
          plan,
          analyses_remaining: newQuota.analysesRemaining,
          analyses_limit: newQuota.analysesLimit,
          chat_messages_remaining: newQuota.chatMessagesRemaining,
          chat_messages_limit: newQuota.chatMessagesLimit,
          features: newQuota.features,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .select()
        .single();

      if (error) {
        console.error('[QuotaService] Failed to upgrade plan:', error);
        throw new Error('Failed to upgrade plan');
      }

      this.clearCache();
      return this.mapSupabaseToQuotaState(data as SupabaseQuota);
    }

    // Update local storage
    this.saveLocalQuota(newQuota);
    this.clearCache();
    return newQuota;
  }

  /**
   * Log usage for analytics
   */
  private async logUsage(
    userId: string | undefined,
    action: 'analysis' | 'chat' | 'export',
    metadata?: Record<string, unknown>
  ): Promise<void> {
    // Log to Supabase if authenticated
    if (isSupabaseConfigured() && userId) {
      try {
        await supabase.from('usage_logs').insert({
          user_id: userId,
          action,
          metadata: metadata || {},
        });
      } catch (error) {
        console.warn('[QuotaService] Failed to log usage to Supabase:', error);
      }
    }

    // Always log locally as well
    this.logUsageLocal({ action, timestamp: Date.now(), metadata });
  }

  /**
   * Log usage locally
   */
  private logUsageLocal(log: UsageLog): void {
    try {
      const stored = localStorage.getItem(USAGE_STORAGE_KEY);
      const logs: UsageLog[] = stored ? JSON.parse(stored) : [];
      logs.push(log);

      // Keep only last 100 logs
      const trimmed = logs.slice(-100);
      localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(trimmed));
    } catch (error) {
      console.warn('[QuotaService] Failed to log usage locally');
    }
  }

  /**
   * Get usage statistics
   */
  async getUsageStats(userId?: string): Promise<{
    analysesToday: number;
    analysesThisWeek: number;
    analysesThisMonth: number;
  }> {
    // Fetch from Supabase if authenticated
    if (isSupabaseConfigured() && userId) {
      try {
        const now = new Date();
        const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

        // Get today's count
        const { count: todayCount } = await supabase
          .from('usage_logs')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('action', 'analysis')
          .gte('created_at', dayAgo.toISOString());

        // Get week's count
        const { count: weekCount } = await supabase
          .from('usage_logs')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('action', 'analysis')
          .gte('created_at', weekAgo.toISOString());

        // Get month's count
        const { count: monthCount } = await supabase
          .from('usage_logs')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('action', 'analysis')
          .gte('created_at', monthStart.toISOString());

        return {
          analysesToday: todayCount || 0,
          analysesThisWeek: weekCount || 0,
          analysesThisMonth: monthCount || 0,
        };
      } catch (error) {
        console.warn('[QuotaService] Failed to fetch usage stats:', error);
      }
    }

    // Fall back to local stats
    return this.getLocalUsageStats();
  }

  /**
   * Get local usage statistics
   */
  private getLocalUsageStats(): {
    analysesToday: number;
    analysesThisWeek: number;
    analysesThisMonth: number;
  } {
    try {
      const stored = localStorage.getItem(USAGE_STORAGE_KEY);
      const logs: UsageLog[] = stored ? JSON.parse(stored) : [];

      const now = Date.now();
      const dayAgo = now - 24 * 60 * 60 * 1000;
      const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      const analysisLogs = logs.filter((l) => l.action === 'analysis');

      return {
        analysesToday: analysisLogs.filter((l) => l.timestamp > dayAgo).length,
        analysesThisWeek: analysisLogs.filter((l) => l.timestamp > weekAgo).length,
        analysesThisMonth: analysisLogs.filter((l) => l.timestamp > monthStart.getTime()).length,
      };
    } catch {
      return { analysesToday: 0, analysesThisWeek: 0, analysesThisMonth: 0 };
    }
  }

  /**
   * Get analysis history
   */
  async getAnalysisHistory(
    userId: string,
    limit: number = 10
  ): Promise<Array<{
    id: string;
    exercise: string;
    score: number;
    createdAt: Date;
  }>> {
    if (!isSupabaseConfigured()) {
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('analysis_history')
        .select('id, exercise, score, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        throw error;
      }

      return (data || []).map((row) => ({
        id: row.id,
        exercise: row.exercise || 'Unknown Exercise',
        score: row.score,
        createdAt: new Date(row.created_at),
      }));
    } catch (error) {
      console.error('[QuotaService] Failed to fetch analysis history:', error);
      return [];
    }
  }

  /**
   * Save analysis to history
   */
  async saveAnalysisHistory(
    userId: string,
    result: {
      inputMode: 'video' | 'photo' | 'text';
      exercise?: string;
      score: number;
      data: unknown;
    }
  ): Promise<void> {
    if (!isSupabaseConfigured()) {
      return;
    }

    try {
      await supabase.from('analysis_history').insert({
        user_id: userId,
        input_mode: result.inputMode,
        exercise: result.exercise,
        score: result.score,
        result: result.data,
      });
    } catch (error) {
      console.error('[QuotaService] Failed to save analysis history:', error);
    }
  }

  /**
   * Sync local quota to Supabase when user signs in
   */
  async syncLocalToSupabase(userId: string): Promise<void> {
    if (!isSupabaseConfigured()) return;

    try {
      const localQuota = this.getLocalQuota();

      // Check if user already has a quota in Supabase
      const { data: existing } = await supabase
        .from('quotas')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (!existing) {
        // Create quota from local state
        await supabase.from('quotas').insert({
          user_id: userId,
          plan: localQuota.plan,
          analyses_remaining: localQuota.analysesRemaining,
          analyses_limit: localQuota.analysesLimit,
          chat_messages_remaining: localQuota.chatMessagesRemaining,
          chat_messages_limit: localQuota.chatMessagesLimit,
          reset_at: localQuota.resetAt?.toISOString(),
          features: localQuota.features,
        });
      }

      this.clearCache();
    } catch (error) {
      console.error('[QuotaService] Failed to sync local quota:', error);
    }
  }
}

// Singleton instance
export const quotaService = new QuotaService();
