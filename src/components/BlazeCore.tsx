import React from 'react';
import { CoreState } from '../types';

interface BlazeCoreProps {
  state: CoreState;
}

const BlazeCore: React.FC<BlazeCoreProps> = ({ state }) => {
  const getColors = () => {
    switch(state) {
      case 'processing': return 'from-ngx-400 via-purple-500 to-fuchsia-600';
      case 'aligning': return 'from-indigo-400 via-ngx-500 to-purple-600';
      case 'speaking': return 'from-fuchsia-400 via-ngx-500 to-violet-500';
      default: return 'from-ngx-600/50 to-purple-900/50';
    }
  };

  return (
    <div className="relative w-24 h-24 flex items-center justify-center mx-auto transition-all duration-1000 mb-6 mt-4 z-10">
      {/* Outer Ring - Spins on Processing/Aligning */}
      <div className={`absolute inset-0 rounded-full border border-white/10 ${state === 'processing' || state === 'aligning' ? 'animate-spin-slow' : 'opacity-30'}`}></div>
      
      {/* Inner Mechanical Ring */}
      <div className={`absolute inset-2 rounded-full border-2 border-dashed border-ngx-500/30 ${state === 'processing' ? 'animate-reverse-spin' : 'rotate-45'}`}></div>
      
      {/* Glow Field */}
      <div className={`absolute inset-0 bg-gradient-to-br ${getColors()} opacity-30 blur-2xl rounded-full animate-pulse-fast transition-colors duration-700`}></div>
      
      {/* Core Kernel */}
      <div className={`w-12 h-12 bg-gradient-to-tr ${getColors()} rounded-full shadow-[0_0_40px_rgba(109,0,255,0.6)] relative overflow-hidden transition-all duration-700 transform ${state === 'speaking' ? 'scale-125' : 'scale-100'}`}>
        <div className="absolute inset-0 bg-white/30 animate-pulse"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-white blur-sm rounded-full"></div>
      </div>

      {/* Status Label */}
      {state !== 'idle' && (
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
           <span className="text-[10px] font-mono tracking-[0.2em] text-ngx-400 uppercase animate-pulse flex items-center gap-2">
             <span className="w-1.5 h-1.5 bg-ngx-500 rounded-full"></span> {state}
           </span>
        </div>
      )}
    </div>
  );
};

export default BlazeCore;