// ============================================
// GENESIS BIOMECHANICS - QUOTA DISPLAY
// Shows remaining analyses and upgrade CTA
// ============================================

import React from 'react';
import { Zap, AlertTriangle, Lock, Sparkles } from 'lucide-react';
import { useQuotaStore, useAuthStore } from '../../stores/appStore';

interface QuotaDisplayProps {
  compact?: boolean;
  onUpgradeClick?: () => void;
  onLoginClick?: () => void;
}

export const QuotaDisplay: React.FC<QuotaDisplayProps> = ({
  compact = false,
  onUpgradeClick,
  onLoginClick,
}) => {
  const { user } = useAuthStore();
  const { plan, analysesRemaining, analysesLimit, chatMessagesRemaining, resetAt } =
    useQuotaStore();

  const isUnlimited = analysesLimit === -1;
  const isLow = !isUnlimited && analysesRemaining <= 2;
  const isDepleted = !isUnlimited && analysesRemaining === 0;

  const getQuotaPercentage = () => {
    if (isUnlimited) return 100;
    return Math.round((analysesRemaining / analysesLimit) * 100);
  };

  const getResetText = () => {
    if (!resetAt) return '';
    const date = new Date(resetAt);
    const days = Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (days === 1) return 'Resets tomorrow';
    if (days <= 7) return `Resets in ${days} days`;
    return `Resets ${date.toLocaleDateString()}`;
  };

  // Compact mode for inline display
  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {isDepleted ? (
          <div className="flex items-center gap-1.5 px-2 py-1 bg-red-500/20 border border-red-500/50 rounded-lg">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
            <span className="text-xs text-red-300">No analyses left</span>
          </div>
        ) : isUnlimited ? (
          <div className="flex items-center gap-1.5 px-2 py-1 bg-ngx-500/20 border border-ngx-500/50 rounded-lg">
            <Sparkles className="w-3.5 h-3.5 text-ngx-400" />
            <span className="text-xs text-ngx-300">Unlimited</span>
          </div>
        ) : (
          <div
            className={`flex items-center gap-1.5 px-2 py-1 rounded-lg ${
              isLow
                ? 'bg-yellow-500/20 border border-yellow-500/50'
                : 'bg-white/5 border border-white/10'
            }`}
          >
            <Zap
              className={`w-3.5 h-3.5 ${isLow ? 'text-yellow-400' : 'text-gray-400'}`}
            />
            <span
              className={`text-xs ${isLow ? 'text-yellow-300' : 'text-gray-300'}`}
            >
              {analysesRemaining}/{analysesLimit}
            </span>
          </div>
        )}
      </div>
    );
  }

  // Full display
  return (
    <div className="glass-panel rounded-xl p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-white">Usage</h3>
        {plan !== 'genesis_pro' && (
          <button
            onClick={onUpgradeClick}
            className="text-xs text-ngx-400 hover:text-ngx-300 flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3" />
            Upgrade
          </button>
        )}
      </div>

      {/* Not logged in state */}
      {!user && (
        <div className="text-center py-4">
          <Lock className="w-8 h-8 text-gray-500 mx-auto mb-2" />
          <p className="text-sm text-gray-400 mb-3">
            Sign in to track your usage
          </p>
          <button
            onClick={onLoginClick}
            className="px-4 py-2 bg-ngx-500 hover:bg-ngx-400 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Sign In
          </button>
        </div>
      )}

      {/* Logged in state */}
      {user && (
        <>
          {/* Analyses Progress */}
          <div className="mb-4">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-gray-400">Analyses</span>
              <span className={isDepleted ? 'text-red-400' : 'text-white'}>
                {isUnlimited
                  ? 'Unlimited'
                  : `${analysesRemaining} of ${analysesLimit}`}
              </span>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  isDepleted
                    ? 'bg-red-500'
                    : isLow
                    ? 'bg-yellow-500'
                    : 'bg-gradient-to-r from-ngx-500 to-ngx-400'
                }`}
                style={{ width: `${getQuotaPercentage()}%` }}
              />
            </div>
          </div>

          {/* Chat Messages */}
          <div className="mb-4">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-gray-400">Chat Messages</span>
              <span className="text-white">
                {chatMessagesRemaining === -1
                  ? 'Unlimited'
                  : `${chatMessagesRemaining} remaining`}
              </span>
            </div>
          </div>

          {/* Plan Badge */}
          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <div className="flex items-center gap-2">
              {plan === 'genesis_pro' ? (
                <span className="px-2 py-1 bg-gradient-to-r from-ngx-500 to-purple-500 rounded text-xs font-semibold text-white">
                  GENESIS PRO
                </span>
              ) : plan === 'genesis_basic' ? (
                <span className="px-2 py-1 bg-ngx-500/30 border border-ngx-500/50 rounded text-xs font-medium text-ngx-300">
                  GENESIS BASIC
                </span>
              ) : (
                <span className="px-2 py-1 bg-gray-500/30 rounded text-xs font-medium text-gray-400">
                  FREE PLAN
                </span>
              )}
            </div>
            {resetAt && !isUnlimited && (
              <span className="text-xs text-gray-500">{getResetText()}</span>
            )}
          </div>

          {/* Depleted Warning */}
          {isDepleted && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-red-300 font-medium">
                    You've used all your analyses
                  </p>
                  <p className="text-xs text-red-400/70 mt-1">
                    Upgrade your plan for more analyses or wait until next month.
                  </p>
                </div>
              </div>
              <button
                onClick={onUpgradeClick}
                className="w-full mt-3 py-2 bg-gradient-to-r from-ngx-500 to-purple-500 text-white text-sm font-medium rounded-lg hover:from-ngx-400 hover:to-purple-400 transition-all"
              >
                Upgrade Now
              </button>
            </div>
          )}

          {/* Low Quota Warning */}
          {isLow && !isDepleted && (
            <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-yellow-300 font-medium">
                    Running low on analyses
                  </p>
                  <p className="text-xs text-yellow-400/70 mt-1">
                    You have {analysesRemaining} {analysesRemaining === 1 ? 'analysis' : 'analyses'} left this month.
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
