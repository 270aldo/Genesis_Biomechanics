// ============================================
// GENESIS BIOMECHANICS - USER MENU
// User profile dropdown component
// ============================================

import React, { useState, useRef, useEffect } from 'react';
import {
  User,
  LogOut,
  Settings,
  CreditCard,
  History,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { useAuthStore, useQuotaStore } from '../../stores/appStore';
import { authService } from '../../services/auth';

interface UserMenuProps {
  onOpenSettings?: () => void;
  onOpenHistory?: () => void;
  onOpenUpgrade?: () => void;
}

export const UserMenu: React.FC<UserMenuProps> = ({
  onOpenSettings,
  onOpenHistory,
  onOpenUpgrade,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { user, clearUser } = useAuthStore();
  const { plan, analysesRemaining, analysesLimit } = useQuotaStore();

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    try {
      await authService.signOut();
      clearUser();
      setIsOpen(false);
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  const getPlanBadge = () => {
    switch (plan) {
      case 'genesis_pro':
        return (
          <span className="px-2 py-0.5 bg-gradient-to-r from-ngx-500 to-purple-500 rounded text-xs font-medium">
            PRO
          </span>
        );
      case 'genesis_basic':
        return (
          <span className="px-2 py-0.5 bg-ngx-500/30 border border-ngx-500/50 rounded text-xs font-medium text-ngx-300">
            BASIC
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 bg-gray-500/30 rounded text-xs font-medium text-gray-400">
            FREE
          </span>
        );
    }
  };

  const getQuotaDisplay = () => {
    if (analysesLimit === -1) {
      return 'Unlimited analyses';
    }
    return `${analysesRemaining}/${analysesLimit} analyses`;
  };

  if (!user) return null;

  return (
    <div className="relative" ref={menuRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
      >
        {/* Avatar */}
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-ngx-400 to-ngx-600 flex items-center justify-center overflow-hidden">
          {user.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.name || 'User'}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-white font-medium text-sm">
              {(user.name || user.email || 'U').charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        {/* Name & Plan */}
        <div className="hidden sm:block text-left">
          <p className="text-sm font-medium text-white truncate max-w-[120px]">
            {user.name || user.email?.split('@')[0]}
          </p>
          <p className="text-xs text-gray-400">{getQuotaDisplay()}</p>
        </div>

        <ChevronDown
          className={`w-4 h-4 text-gray-400 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-ngx-900/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50">
          {/* User Info Header */}
          <div className="p-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-ngx-400 to-ngx-600 flex items-center justify-center overflow-hidden">
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.name || 'User'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-6 h-6 text-white" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-white truncate">
                  {user.name || 'User'}
                </p>
                <p className="text-sm text-gray-400 truncate">{user.email}</p>
              </div>
              {getPlanBadge()}
            </div>

            {/* Quota Progress */}
            {analysesLimit !== -1 && (
              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">Monthly Analyses</span>
                  <span className="text-white">{getQuotaDisplay()}</span>
                </div>
                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-ngx-500 to-ngx-400 transition-all"
                    style={{
                      width: `${(analysesRemaining / analysesLimit) * 100}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Menu Items */}
          <div className="p-2">
            {plan !== 'genesis_pro' && (
              <button
                onClick={() => {
                  onOpenUpgrade?.();
                  setIsOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-gradient-to-r from-ngx-500/20 to-purple-500/20 border border-ngx-500/30 hover:from-ngx-500/30 hover:to-purple-500/30 transition-all mb-2"
              >
                <Sparkles className="w-5 h-5 text-ngx-400" />
                <span className="text-ngx-300 font-medium">Upgrade Plan</span>
              </button>
            )}

            <button
              onClick={() => {
                onOpenHistory?.();
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors"
            >
              <History className="w-5 h-5 text-gray-400" />
              <span className="text-gray-300">Analysis History</span>
            </button>

            <button
              onClick={() => {
                onOpenSettings?.();
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors"
            >
              <Settings className="w-5 h-5 text-gray-400" />
              <span className="text-gray-300">Settings</span>
            </button>

            <button
              onClick={() => {
                onOpenUpgrade?.();
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors"
            >
              <CreditCard className="w-5 h-5 text-gray-400" />
              <span className="text-gray-300">Billing</span>
            </button>
          </div>

          {/* Sign Out */}
          <div className="p-2 border-t border-white/10">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-red-500/10 transition-colors group"
            >
              <LogOut className="w-5 h-5 text-gray-400 group-hover:text-red-400" />
              <span className="text-gray-300 group-hover:text-red-400">
                Sign Out
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
