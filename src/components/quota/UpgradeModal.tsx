// ============================================
// GENESIS BIOMECHANICS - UPGRADE MODAL
// Plan comparison and upgrade flow
// ============================================

import React, { useState } from 'react';
import {
  X,
  Check,
  Sparkles,
  Zap,
  Crown,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import type { PlanTier } from '../../types';
import { config } from '../../config';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlan: PlanTier;
  onSelectPlan: (plan: PlanTier) => Promise<void>;
}

interface PlanFeature {
  text: string;
  included: boolean;
  highlight?: boolean;
}

interface PlanConfig {
  name: string;
  price: string;
  period: string;
  description: string;
  icon: React.ReactNode;
  features: PlanFeature[];
  popular?: boolean;
  buttonText: string;
  buttonVariant: 'default' | 'primary' | 'premium';
}

const PLANS: Record<PlanTier, PlanConfig> = {
  free: {
    name: 'Free',
    price: '$0',
    period: 'forever',
    description: 'Perfect for trying out Genesis',
    icon: <Zap className="w-6 h-6" />,
    buttonText: 'Current Plan',
    buttonVariant: 'default',
    features: [
      { text: '5 analyses per month', included: true },
      { text: '3 chat messages per analysis', included: true },
      { text: 'Basic pose detection', included: true },
      { text: 'Ghost player overlay', included: false },
      { text: 'Advanced biomechanics', included: false },
      { text: 'PDF export', included: false },
      { text: 'Extended history', included: false },
    ],
  },
  genesis_basic: {
    name: 'Genesis Basic',
    price: '$9.99',
    period: '/month',
    description: 'For serious athletes',
    icon: <Sparkles className="w-6 h-6" />,
    buttonText: 'Upgrade to Basic',
    buttonVariant: 'primary',
    popular: true,
    features: [
      { text: '50 analyses per month', included: true, highlight: true },
      { text: '20 chat messages per analysis', included: true, highlight: true },
      { text: 'Advanced pose detection', included: true },
      { text: 'Ghost player overlay', included: true, highlight: true },
      { text: 'Advanced biomechanics', included: true, highlight: true },
      { text: 'PDF export', included: true, highlight: true },
      { text: 'Extended history', included: false },
    ],
  },
  genesis_pro: {
    name: 'Genesis Pro',
    price: '$29.99',
    period: '/month',
    description: 'Unlimited access for pros',
    icon: <Crown className="w-6 h-6" />,
    buttonText: 'Upgrade to Pro',
    buttonVariant: 'premium',
    features: [
      { text: 'Unlimited analyses', included: true, highlight: true },
      { text: 'Unlimited chat messages', included: true, highlight: true },
      { text: 'Priority AI processing', included: true },
      { text: 'Ghost player overlay', included: true },
      { text: 'Advanced biomechanics', included: true },
      { text: 'PDF export', included: true },
      { text: 'Extended history (1 year)', included: true, highlight: true },
    ],
  },
};

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  isOpen,
  onClose,
  currentPlan,
  onSelectPlan,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanTier | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSelectPlan = async (plan: PlanTier) => {
    if (plan === currentPlan) return;

    setSelectedPlan(plan);
    setIsLoading(true);

    try {
      await onSelectPlan(plan);
      onClose();
    } catch (error) {
      console.error('Failed to upgrade plan:', error);
    } finally {
      setIsLoading(false);
      setSelectedPlan(null);
    }
  };

  const getButtonClasses = (variant: string, isCurrent: boolean) => {
    if (isCurrent) {
      return 'bg-gray-500/30 text-gray-400 cursor-not-allowed';
    }

    switch (variant) {
      case 'primary':
        return 'bg-gradient-to-r from-ngx-500 to-ngx-600 text-white hover:from-ngx-400 hover:to-ngx-500';
      case 'premium':
        return 'bg-gradient-to-r from-ngx-500 via-purple-500 to-pink-500 text-white hover:from-ngx-400 hover:via-purple-400 hover:to-pink-400';
      default:
        return 'bg-white/10 text-white hover:bg-white/20';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-5xl bg-ngx-900/95 border border-ngx-500/30 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold text-white">Upgrade Your Plan</h2>
            <p className="text-gray-400 mt-1">
              Choose the perfect plan for your training needs
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-6 h-6 text-gray-400" />
          </button>
        </div>

        {/* Plans Grid */}
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(Object.entries(PLANS) as [PlanTier, PlanConfig][]).map(
              ([planKey, planConfig]) => {
                const isCurrent = planKey === currentPlan;
                const isDowngrade =
                  (planKey === 'free' && currentPlan !== 'free') ||
                  (planKey === 'genesis_basic' && currentPlan === 'genesis_pro');

                return (
                  <div
                    key={planKey}
                    className={`relative rounded-xl border transition-all ${
                      planConfig.popular
                        ? 'border-ngx-500 bg-ngx-500/10'
                        : 'border-white/10 bg-white/5'
                    } ${isCurrent ? 'ring-2 ring-ngx-500/50' : ''}`}
                  >
                    {/* Popular Badge */}
                    {planConfig.popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-ngx-500 text-white text-xs font-bold rounded-full">
                        MOST POPULAR
                      </div>
                    )}

                    {/* Current Badge */}
                    {isCurrent && (
                      <div className="absolute -top-3 right-4 px-3 py-1 bg-green-500 text-white text-xs font-bold rounded-full">
                        CURRENT
                      </div>
                    )}

                    <div className="p-6">
                      {/* Plan Icon & Name */}
                      <div className="flex items-center gap-3 mb-4">
                        <div
                          className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                            planKey === 'genesis_pro'
                              ? 'bg-gradient-to-br from-ngx-500 to-purple-500'
                              : planKey === 'genesis_basic'
                              ? 'bg-ngx-500/30'
                              : 'bg-white/10'
                          }`}
                        >
                          <div
                            className={
                              planKey === 'free' ? 'text-gray-400' : 'text-white'
                            }
                          >
                            {planConfig.icon}
                          </div>
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-white">
                            {planConfig.name}
                          </h3>
                          <p className="text-sm text-gray-400">
                            {planConfig.description}
                          </p>
                        </div>
                      </div>

                      {/* Price */}
                      <div className="mb-6">
                        <span className="text-3xl font-bold text-white">
                          {planConfig.price}
                        </span>
                        <span className="text-gray-400">{planConfig.period}</span>
                      </div>

                      {/* Features */}
                      <ul className="space-y-3 mb-6">
                        {planConfig.features.map((feature, index) => (
                          <li key={index} className="flex items-start gap-2">
                            {feature.included ? (
                              <Check
                                className={`w-5 h-5 shrink-0 ${
                                  feature.highlight
                                    ? 'text-ngx-400'
                                    : 'text-green-400'
                                }`}
                              />
                            ) : (
                              <X className="w-5 h-5 shrink-0 text-gray-600" />
                            )}
                            <span
                              className={`text-sm ${
                                feature.included
                                  ? feature.highlight
                                    ? 'text-white font-medium'
                                    : 'text-gray-300'
                                  : 'text-gray-500'
                              }`}
                            >
                              {feature.text}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {/* Action Button */}
                      <button
                        onClick={() => handleSelectPlan(planKey)}
                        disabled={isCurrent || isLoading || isDowngrade}
                        className={`w-full py-3 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${getButtonClasses(
                          planConfig.buttonVariant,
                          isCurrent || isDowngrade
                        )}`}
                      >
                        {isLoading && selectedPlan === planKey ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Processing...
                          </>
                        ) : isCurrent ? (
                          'Current Plan'
                        ) : isDowngrade ? (
                          'Contact Support'
                        ) : (
                          <>
                            {planConfig.buttonText}
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-white/5 border-t border-white/10">
          <p className="text-center text-sm text-gray-400">
            All plans include secure payment processing. Cancel anytime.{' '}
            <a href="#" className="text-ngx-400 hover:text-ngx-300">
              View terms
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};
