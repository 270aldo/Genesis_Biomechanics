// ============================================
// GENESIS BIOMECHANICS - MAIN APP
// ============================================

import React from 'react';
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
} from 'lucide-react';

import { BlazeCore, GhostPlayer, Dashboard, ChatInterface, AnalysisReport } from './components';
import { useAppUIStore, useAnalysisStore, useQuotaStore } from './stores';
import { analysisService } from './services';
import { USER_STATS } from './utils/constants';
import type { InputMode } from './types';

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

  // Quota State
  const { canAnalyze, decrementAnalysis, analysesRemaining, analysesLimit } = useQuotaStore();

  // Start Analysis
  const startAnalysis = async () => {
    // Check quota
    if (!canAnalyze()) {
      // TODO: Show upgrade modal
      console.log('Quota exceeded');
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
      decrementAnalysis();

      // Update state
      setCurrentResult(result);
      addToHistory(result);
      setAppState('results');
      setCoreState('speaking');

      if (result.type === 'video') {
        setShowGhostMode(true);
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
          <div className="text-[10px] text-neutral-500 font-mono">
            {analysesRemaining}/{analysesLimit}
          </div>
          <button className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center border border-white/10 hover:border-ngx-500/50 transition-colors">
            <UserCircle2 size={18} />
          </button>
        </div>
      </header>

      {/* CONTENT CONTAINER */}
      <main className="w-full max-w-md flex-1 pt-24 px-4 pb-28 relative">
        {activeTab === 'dashboard' ? (
          <Dashboard stats={USER_STATS} />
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
    </div>
  );
};

export default App;
