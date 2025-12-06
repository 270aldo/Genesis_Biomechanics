// ============================================
// GENESIS BIOMECHANICS - QUOTA SERVICE
// Manages usage limits and feature access
// ============================================

import type { QuotaState, PlanTier, FeatureFlags } from '../../types';
import { config } from '../../config';
import { eventBus, emitQuotaDepleted } from '../events';

// Storage keys
const QUOTA_STORAGE_KEY = 'ngx_biomech_quota';
const USAGE_STORAGE_KEY = 'ngx_biomech_usage';

interface UsageLog {
  action: 'analysis' | 'chat' | 'export';
  timestamp: number;
  metadata?: Record<string, unknown>;
}

class QuotaService {
  /**
   * Get current quota state from storage or API
   */
  async getQuota(userId?: string): Promise<QuotaState> {
    // If user is authenticated, fetch from API
    if (userId) {
      try {
        const response = await fetch(`${config.api.quotaCheck}?userId=${userId}`);
        if (response.ok) {
          return await response.json();
        }
      } catch (error) {
        console.warn('[QuotaService] Failed to fetch quota from API, using local');
      }
    }

    // Fall back to local storage
    return this.getLocalQuota();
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
      this.logUsage({ action: 'analysis', timestamp: Date.now() });
      return true;
    }

    // Check if quota available
    if (quota.analysesRemaining <= 0) {
      await emitQuotaDepleted(userId || 'anonymous');
      return false;
    }

    // Decrement quota
    quota.analysesRemaining -= 1;
    this.saveLocalQuota(quota);
    this.logUsage({ action: 'analysis', timestamp: Date.now() });

    // Emit warning if running low
    if (quota.analysesRemaining === 1) {
      await eventBus.emit('user.quota.warning', {
        remaining: quota.analysesRemaining,
        type: 'analysis',
      });
    }

    // Emit depleted if now zero
    if (quota.analysesRemaining === 0) {
      await emitQuotaDepleted(userId || 'anonymous');
    }

    return true;
  }

  /**
   * Consume a chat message credit
   */
  async consumeChatMessage(userId?: string): Promise<boolean> {
    const quota = await this.getQuota(userId);

    // Unlimited plan
    if (quota.chatMessagesLimit === -1) {
      this.logUsage({ action: 'chat', timestamp: Date.now() });
      return true;
    }

    // Check if quota available
    if (quota.chatMessagesRemaining <= 0) {
      return false;
    }

    // Decrement quota
    quota.chatMessagesRemaining -= 1;
    this.saveLocalQuota(quota);
    this.logUsage({ action: 'chat', timestamp: Date.now() });

    return true;
  }

  /**
   * Reset chat messages for new analysis
   */
  resetChatMessages(userId?: string): void {
    const quota = this.getLocalQuota();
    const planConfig = config.quotas[quota.plan];
    quota.chatMessagesRemaining = planConfig.chatMessagesPerAnalysis;
    this.saveLocalQuota(quota);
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
  async upgradePlan(plan: PlanTier, userId?: string): Promise<void> {
    const quota = this.getDefaultQuota(plan);
    this.saveLocalQuota(quota);

    // If authenticated, sync with server
    if (userId) {
      try {
        await fetch(`${config.api.quotaCheck}/upgrade`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, plan }),
        });
      } catch (error) {
        console.warn('[QuotaService] Failed to sync upgrade with server');
      }
    }
  }

  /**
   * Log usage for analytics
   */
  private logUsage(log: UsageLog): void {
    try {
      const stored = localStorage.getItem(USAGE_STORAGE_KEY);
      const logs: UsageLog[] = stored ? JSON.parse(stored) : [];
      logs.push(log);

      // Keep only last 100 logs
      const trimmed = logs.slice(-100);
      localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(trimmed));
    } catch (error) {
      console.warn('[QuotaService] Failed to log usage');
    }
  }

  /**
   * Get usage statistics
   */
  getUsageStats(): { analysesToday: number; analysesThisWeek: number } {
    try {
      const stored = localStorage.getItem(USAGE_STORAGE_KEY);
      const logs: UsageLog[] = stored ? JSON.parse(stored) : [];

      const now = Date.now();
      const dayAgo = now - 24 * 60 * 60 * 1000;
      const weekAgo = now - 7 * 24 * 60 * 60 * 1000;

      const analysisLogs = logs.filter((l) => l.action === 'analysis');

      return {
        analysesToday: analysisLogs.filter((l) => l.timestamp > dayAgo).length,
        analysesThisWeek: analysisLogs.filter((l) => l.timestamp > weekAgo).length,
      };
    } catch {
      return { analysesToday: 0, analysesThisWeek: 0 };
    }
  }
}

// Singleton instance
export const quotaService = new QuotaService();
