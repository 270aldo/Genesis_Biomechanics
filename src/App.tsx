// ============================================
// GENESIS BIOMECHANICS - MAIN APP
// ============================================

import React, { useEffect, useState } from 'react';
import {
  BrainCircuit,
  UserCircle2,
  Type,
  Camera,
  Video,
  Zap,
  RotateCcw,
  BarChart3,
  Settings2,
  LogIn,
} from 'lucide-react';

import {
  BlazeCore,
  GhostPlayer,
  Dashboard,
  ChatInterface,
  AnalysisReport,
  AuthModal,
  UserMenu,
  QuotaDisplay,
  UpgradeModal,
} from './components';
import { useAppUIStore, useAnalysisStore, useQuotaStore, useAuthStore } from './stores';
import { analysisService, authService, quotaService } from './services';
import { USER_STATS } from './utils/constants';
import type { InputMode, PlanTier } from './types';

const App: React.FC = () => {
  // UI State from Zustand
  const {
    activeTab,
    setActiveTab,
    appState,
    setAppState,
    coreState,
    setCoreState,
    inputMode,
    setInputMode,
    inputText,
    setInputText,
    showGhostMode,
    setShowGhostMode,
    chatOpen,
    setChatOpen,
    reset,
  } = useAppUIStore();

  // Analysis State
  const { currentResult, setCurrentResult, addToHistory } = useAnalysisStore();

  // Auth State
  const { user, setUser, clearUser, isAuthenticated } = useAuthStore();

  // Quota State
  const {
    plan,
    canAnalyze,
    decrementAnalysis,
    analysesRemaining,
    analysesLimit,
    setQuota,
  } = useQuotaStore();

  // Modal States
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Initialize auth listener
  useEffect(() => {
    const unsubscribe = authService.onAuthStateChange(async (authUser) => {
      if (authUser) {
        setUser({
          id: authUser.id,
          email: authUser.email || '',
          name: authUser.user_metadata?.name,
          avatar_url: authUser.user_metadata?.avatar_url,
        });

        // Sync quota from server
        try {
          const quota = await quotaService.getQuota(authUser.id);
          setQuota(quota);
        } catch (error) {
          console.error('Failed to fetch quota:', error);
        }
      } else {
        clearUser();
      }
    });

    // Check current session on mount
    authService.getCurrentUser().then(async (authUser) => {
      if (authUser) {
        setUser({
          id: authUser.id,
          email: authUser.email || '',
          name: authUser.user_metadata?.name,
          avatar_url: authUser.user_metadata?.avatar_url,
        });

        const quota = await quotaService.getQuota(authUser.id);
        setQuota(quota);
      }
    });

    return () => unsubscribe();
  }, [setUser, clearUser, setQuota]);

  // Start Analysis
  const startAnalysis = async () => {
    // Check quota
    if (!canAnalyze()) {
      setShowUpgradeModal(true);
      return;
    }

    setAppState('scanning');
    setCoreState('processing');

    try {
      const result = await analysisService.analyze({
        inputMode,
        textInput: inputText,
      });

      // Consume quota
      if (user?.id) {
        await quotaService.consumeAnalysis(user.id);
        const newQuota = await quotaService.getQuota(user.id);
        setQuota(newQuota);
      } else {
        decrementAnalysis();
      }

      // Update state
      setCurrentResult(result);
      addToHistory(result);
      setAppState('results');
      setCoreState('speaking');

      if (result.type === 'video') {
        setShowGhostMode(true);
      }

      // Save to history if authenticated
      if (user?.id) {
        quotaService.saveAnalysisHistory(user.id, {
          inputMode,
          exercise: result.exercise,
          score: result.score || 0,
          data: result,
        });
      }

      setTimeout(() => setCoreState('idle'), 2000);
    } catch (error) {
      console.error('Analysis failed:', error);
      setAppState('input');
      setCoreState('idle');
    }
  };

  // Reset handler
  const handleReset = () => {
    reset();
    setCurrentResult(null);
  };

  // Handle login click
  const handleLoginClick = () => {
    setAuthMode('login');
    setShowAuthModal(true);
  };

  // Handle register click
  const handleRegisterClick = () => {
    setAuthMode('register');
    setShowAuthModal(true);
  };

  // Handle upgrade plan
  const handleUpgradePlan = async (newPlan: PlanTier) => {
    if (!user?.id) {
      setShowUpgradeModal(false);
      setShowAuthModal(true);
      return;
    }

    try {
      const newQuota = await quotaService.upgradePlan(newPlan, user.id);
      setQuota(newQuota);
    } catch (error) {
      console.error('Failed to upgrade plan:', error);
      throw error;
    }
  };

  // Input mode config
  const inputModes: { id: InputMode; icon: typeof Type; label: string }[] = [
    { id: 'text', icon: Type, label: 'Text' },
    { id: 'photo', icon: Camera, label: 'Photo' },
    { id: 'video', icon: Video, label: 'Video' },
  ];

  return (
    <div className="min-h-screen bg-[#020202] text-white font-sans selection:bg-ngx-500/30 relative flex flex-col items-center">
      {/* GLOBAL HEADER */}
      <header className="fixed top-0 w-full z-50 px-6 py-4 flex justify-between items-center bg-[#020202]/90 backdrop-blur-xl border-b border-white/5 max-w-md mx-auto">
        <div className="flex items-center gap-2">
          <BrainCircuit className="text-ngx-500" size={24} />
          <span className="font-bold tracking-tight text-lg">
            GENESIS{' '}
            <span className="text-[10px] align-top text-neutral-400 ml-1 border border-neutral-800 bg-neutral-900 px-1.5 py-0.5 rounded">
              NGX
            </span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          {/* Quota Indicator */}
          <QuotaDisplay
            compact
            onUpgradeClick={() => setShowUpgradeModal(true)}
            onLoginClick={handleLoginClick}
          />

          {/* User Menu or Login Button */}
          {isAuthenticated() ? (
            <UserMenu
              onOpenSettings={() => setActiveTab('settings')}
              onOpenUpgrade={() => setShowUpgradeModal(true)}
            />
          ) : (
            <button
              onClick={handleLoginClick}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-ngx-500/20 border border-ngx-500/50 text-ngx-300 text-sm font-medium hover:bg-ngx-500/30 transition-colors"
            >
              <LogIn size={16} />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}
        </div>
      </header>

      {/* CONTENT CONTAINER */}
      <main className="w-full max-w-md flex-1 pt-24 px-4 pb-28 relative">
        {activeTab === 'dashboard' ? (
          <Dashboard stats={USER_STATS} />
        ) : activeTab === 'settings' ? (
          <div className="space-y-6">
            <h2 className="text-xl font-bold">Settings</h2>

            {/* Quota Display Full */}
            <QuotaDisplay
              onUpgradeClick={() => setShowUpgradeModal(true)}
              onLoginClick={handleLoginClick}
            />

            {/* Account Section */}
            <div className="glass-panel rounded-xl p-4">
              <h3 className="text-sm font-medium text-white mb-4">Account</h3>
              {isAuthenticated() ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-ngx-400 to-ngx-600 flex items-center justify-center">
                      {user?.avatar_url ? (
                        <img
                          src={user.avatar_url}
                          alt={user.name || 'User'}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <UserCircle2 className="w-6 h-6 text-white" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-white">{user?.name || 'User'}</p>
                      <p className="text-sm text-gray-400">{user?.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => authService.signOut().then(clearUser)}
                    className="w-full py-2 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-sm hover:bg-red-500/20 transition-colors"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-gray-400">
                    Sign in to save your progress and sync across devices.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={handleLoginClick}
                      className="flex-1 py-2 bg-ngx-500 text-white rounded-lg text-sm font-medium hover:bg-ngx-400 transition-colors"
                    >
                      Sign In
                    </button>
                    <button
                      onClick={handleRegisterClick}
                      className="flex-1 py-2 bg-white/10 text-white rounded-lg text-sm font-medium hover:bg-white/20 transition-colors"
                    >
                      Create Account
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Blaze Core - The AI Face */}
            <BlazeCore state={coreState} />

            {/* A. INPUT STATE */}
            {appState === 'input' && (
              <div className="flex-1 flex flex-col justify-end space-y-6 animate-in slide-in-from-bottom-8 duration-500">
                <div className="text-center">
                  <h1 className="text-3xl font-black mb-1 italic tracking-tight">
                    TRAIN <span className="text-ngx-500">SMART</span>
                  </h1>
                  <p className="text-neutral-500 text-sm">NGX Biomechanics V5.0</p>
                </div>

                <div className="bg-[#050505] border border-white/10 rounded-3xl p-1 shadow-2xl overflow-hidden group">
                  <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-900/40 rounded-t-[20px]">
                    {inputModes.map((mode) => (
                      <button
                        key={mode.id}
                        onClick={() => setInputMode(mode.id)}
                        className={`py-3 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all duration-300 ${
                          inputMode === mode.id
                            ? 'bg-neutral-800 text-white shadow-lg border border-white/5'
                            : 'text-neutral-500 hover:text-neutral-300'
                        }`}
                      >
                        <mode.icon
                          size={18}
                          className={inputMode === mode.id ? 'text-ngx-400' : ''}
                        />
                      </button>
                    ))}
                  </div>

                  <div className="p-6 min-h-[180px] flex flex-col items-center justify-center bg-black border-t border-white/5 relative">
                    {inputMode === 'text' ? (
                      <textarea
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Describe your pain or goal..."
                        className="w-full h-32 bg-transparent text-center resize-none outline-none text-white text-lg placeholder:text-neutral-700 font-medium"
                      />
                    ) : (
                      <div className="text-center space-y-4 animate-in zoom-in duration-300">
                        <div
                          className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto border-2 border-dashed transition-all ${
                            inputMode === 'video'
                              ? 'border-ngx-500/30 bg-ngx-500/5'
                              : 'border-neutral-700 bg-neutral-900'
                          }`}
                        >
                          {inputMode === 'video' ? (
                            <Video size={32} className="text-ngx-500" />
                          ) : (
                            <Camera size={32} className="text-neutral-500" />
                          )}
                        </div>
                        <p className="text-neutral-500 text-xs font-mono tracking-widest uppercase">
                          {inputMode === 'video' ? 'REC MAX 60s' : 'UPLOAD JPG/PNG'}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <button
                      onClick={startAnalysis}
                      disabled={!canAnalyze()}
                      className="w-full py-4 rounded-2xl bg-white text-black font-black tracking-wide flex items-center justify-center gap-2 hover:bg-ngx-50 transition-all active:scale-[0.98] shadow-[0_0_20px_rgba(255,255,255,0.2)] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Zap size={18} className="fill-black" /> INITIATE SCAN
                    </button>
                    {!canAnalyze() && (
                      <p className="text-center text-xs text-red-400 mt-2">
                        No analyses remaining.{' '}
                        <button
                          onClick={() => setShowUpgradeModal(true)}
                          className="text-ngx-400 hover:text-ngx-300 underline"
                        >
                          Upgrade your plan
                        </button>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* B. SCANNING STATE */}
            {appState === 'scanning' && (
              <div className="flex-1 flex flex-col items-center justify-center space-y-8 mt-12">
                <div className="text-ngx-500 font-mono text-xs tracking-[0.3em] animate-pulse">
                  NGX KINEMATICS ENGINE
                </div>
                <div className="w-64 h-1 bg-neutral-800 rounded-full overflow-hidden relative">
                  <div className="absolute inset-y-0 left-0 bg-ngx-500 animate-[translateX_1.5s_ease-in-out_infinite] w-1/3 rounded-full shadow-[0_0_15px_rgba(109,0,255,0.8)]"></div>
                </div>
              </div>
            )}

            {/* C. RESULTS STATE */}
            {appState === 'results' && currentResult && (
              <div className="flex-1 animate-in slide-in-from-bottom-10 space-y-4 duration-500">
                {/* Header */}
                <div className="flex items-end justify-between px-2">
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      Analysis Complete
                    </h2>
                    <p className="text-xs text-neutral-400 font-mono uppercase tracking-wider">
                      {currentResult.exercise}
                    </p>
                  </div>
                  <button
                    onClick={handleReset}
                    className="text-xs text-neutral-500 hover:text-white flex items-center gap-1 bg-neutral-900 px-3 py-1.5 rounded-lg border border-white/10 transition-colors"
                  >
                    <RotateCcw size={12} /> RESET
                  </button>
                </div>

                {/* DYNAMIC CONTENT */}
                {currentResult.type === 'video' ? (
                  <>
                    <GhostPlayer
                      showGhostMode={showGhostMode}
                      setShowGhostMode={setShowGhostMode}
                      result={currentResult}
                    />
                    {!chatOpen ? (
                      <AnalysisReport
                        result={currentResult}
                        onOpenChat={() => setChatOpen(true)}
                      />
                    ) : (
                      <ChatInterface onClose={() => setChatOpen(false)} />
                    )}
                  </>
                ) : (
                  <div className="bg-[#0A0A0A] border border-white/10 rounded-3xl p-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-ngx-500/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
                    <p className="text-neutral-300 text-sm leading-relaxed mb-4 border-l-2 border-ngx-500 pl-4 font-medium">
                      {currentResult.summary}
                    </p>
                    <div className="space-y-3">
                      {currentResult.steps?.map((s, i) => (
                        <div
                          key={i}
                          className="flex gap-3 text-sm text-white bg-white/5 p-3 rounded-xl border border-white/5"
                        >
                          <span className="text-ngx-400 font-bold font-mono">{i + 1}.</span>
                          {s}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* BOTTOM NAVIGATION */}
      <div className="fixed bottom-0 w-full z-40">
        <div className="absolute inset-0 bg-[#020202]/80 backdrop-blur-xl border-t border-white/5"></div>

        <div className="relative flex justify-around items-center max-w-md mx-auto px-6 pb-8 pt-4">
          <button
            onClick={() => setActiveTab('train')}
            className={`flex flex-col items-center gap-1 transition-all duration-300 ${
              activeTab === 'train'
                ? 'text-ngx-400 scale-110'
                : 'text-neutral-600 hover:text-white'
            }`}
          >
            <Zap size={24} className={activeTab === 'train' ? 'fill-ngx-500/20' : ''} />
            <span className="text-[10px] font-bold tracking-widest">TRAIN</span>
          </button>

          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center gap-1 transition-all duration-300 ${
              activeTab === 'dashboard'
                ? 'text-ngx-400 scale-110'
                : 'text-neutral-600 hover:text-white'
            }`}
          >
            <BarChart3
              size={24}
              className={activeTab === 'dashboard' ? 'fill-ngx-500/20' : ''}
            />
            <span className="text-[10px] font-bold tracking-widest">STATS</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center gap-1 transition-all duration-300 ${
              activeTab === 'settings'
                ? 'text-ngx-400 scale-110'
                : 'text-neutral-600 hover:text-white'
            }`}
          >
            <Settings2 size={24} />
            <span className="text-[10px] font-bold tracking-widest">CONFIG</span>
          </button>
        </div>
      </div>

      {/* AUTH MODAL */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={() => setShowAuthModal(false)}
        initialMode={authMode}
      />

      {/* UPGRADE MODAL */}
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        currentPlan={plan}
        onSelectPlan={handleUpgradePlan}
      />
    </div>
  );
};

export default App;
