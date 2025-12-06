import React, { useState, useEffect } from 'react';
import { Ghost, Layers, MoveHorizontal, Scan, AlertTriangle, Play, Pause, X, Target, Rewind, FastForward } from 'lucide-react';
import { ViewMode } from '../types';

interface GhostPlayerProps {
  showGhostMode: boolean;
  setShowGhostMode: (val: boolean) => void;
  result: any;
}

const GhostPlayer: React.FC<GhostPlayerProps> = ({ showGhostMode, setShowGhostMode, result }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('BLEND');
  const [ghostOpacity, setGhostOpacity] = useState(50);
  const [isAligning, setIsAligning] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0); // 0 to 100
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  // Simulation: Trigger alignment
  useEffect(() => {
    if (showGhostMode) {
      setIsAligning(true);
      const timer = setTimeout(() => setIsAligning(false), 1200);
      return () => clearTimeout(timer);
    }
  }, [showGhostMode]);

  // Simulation: Playback
  useEffect(() => {
    let interval: any;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTime(prev => (prev >= 100 ? 0 : prev + 1));
      }, 50);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  return (
    <div className="relative w-full aspect-[4/5] bg-black rounded-3xl overflow-hidden border border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.5)] group mb-4">
      
      {/* --- A. BASE LAYER: RAW USER FEED --- */}
      <div className={`absolute inset-0 transition-all duration-500 bg-[#050505] overflow-hidden ${showGhostMode && viewMode === 'SPLIT' ? 'w-1/2 border-r border-ngx-500/30' : 'w-full'}`}>
        {/* Fake Video Background */}
        <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-neutral-800 via-neutral-950 to-black"></div>
        
        {/* SVG Overlay: User Skeleton & Bar Path */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
           {/* Bar Path History */}
           <path d="M 50 120 Q 45 180 50 250" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="1" fill="none" strokeDasharray="4 4" />
           <path d="M 50 250 Q 55 300 60 350" stroke="rgba(239, 68, 68, 0.6)" strokeWidth="2" fill="none" /> 
           
           {/* Moving Barbell Tracker */}
           <circle cx="50%" cy="30%" r="4" fill="#fbbf24" className={isPlaying ? "animate-pulse" : ""}>
              <animate attributeName="cy" values="30%;80%;30%" dur="4s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.2 1; 0.4 0 0.2 1" />
           </circle>

           {/* User Skeleton (Faulty Leg) */}
           <g className="opacity-80">
             <line x1="50%" y1="20%" x2="50%" y2="55%" stroke="#8F33FF" strokeWidth="2" /> {/* Spine NGX Color */}
             <line x1="50%" y1="55%" x2="40%" y2="80%" stroke="#8F33FF" strokeWidth="2" />
             <line x1="50%" y1="55%" x2="58%" y2="80%" stroke="#ef4444" strokeWidth="2" strokeDasharray="4 2" /> {/* Bad Leg Red */}
           </g>
        </svg>

        {/* INTERACTIVE NODES */}
        <div className="absolute top-[55%] left-[62%] w-8 h-8 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
           <div className="absolute inset-0 bg-amber-500/20 rounded-full blur-md"></div>
           <div className="absolute inset-2 bg-amber-500/50 rounded-full animate-pulse"></div>
        </div>
        
        <button 
          onClick={() => { setSelectedNode('knee'); setIsPlaying(false); }}
          className="absolute top-[80%] left-[58%] -translate-x-1/2 -translate-y-1/2 w-10 h-10 z-20 group/node focus:outline-none"
        >
          <Scan className="text-red-500 w-full h-full opacity-60 animate-[spin_4s_linear_infinite]" />
          <div className="absolute inset-2 bg-red-500 rounded-full animate-ping opacity-40"></div>
          <div className="absolute inset-3 bg-red-500 rounded-full border border-white transition-transform group-hover/node:scale-110"></div>
        </button>
      </div>

      {/* --- B. GHOST LAYER --- */}
      {showGhostMode && !isAligning && (
        <div 
          className={`absolute inset-0 pointer-events-none transition-all duration-500 ${viewMode === 'SPLIT' ? 'left-1/2 w-1/2 bg-neutral-900' : 'w-full'}`}
          style={{ opacity: viewMode === 'BLEND' ? ghostOpacity / 100 : 1 }}
        >
          {viewMode === 'BLEND' && (
            <defs>
              <pattern id="errorPattern" patternUnits="userSpaceOnUse" width="4" height="4">
                <path d="M-1,1 l2,-2 M0,4 l4,-4 M3,5 l2,-2" stroke="#ef4444" strokeWidth="1" opacity="0.5" />
              </pattern>
            </defs>
          )}

          <svg className="absolute inset-0 w-full h-full z-20">
             {viewMode === 'BLEND' && (
               <path 
                 d="M 50% 55% L 58% 80% L 50% 80% Z" 
                 fill="url(#errorPattern)" 
                 stroke="none"
                 className="animate-pulse"
               />
             )}
             
             {/* Pro Skeleton (Green) */}
             <g>
                <line x1="50%" y1="20%" x2="50%" y2="55%" stroke="#10b981" strokeWidth="2" strokeDasharray="4 2" />
                <line x1="50%" y1="55%" x2="50%" y2="80%" stroke="#10b981" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
                <circle cx="50%" cy="80%" r="6" stroke="#10b981" strokeWidth="2" fill="none" className="animate-ping" />
             </g>
          </svg>

          {viewMode === 'SPLIT' && (
             <div className="absolute inset-0 flex items-center justify-center opacity-20 font-bold tracking-widest text-ngx-400 rotate-90 md:rotate-0">
               NGX_PRO_MODEL
             </div>
          )}
        </div>
      )}

      {/* --- C. OVERLAY: ALIGNMENT --- */}
      {isAligning && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm z-30">
           <Scan className="text-ngx-500 w-12 h-12 animate-pulse mb-2" />
           <div className="text-ngx-400 font-mono text-xs tracking-widest">CALIBRATING KINEMATICS...</div>
        </div>
      )}

      {/* --- D. POPUPS --- */}
      {selectedNode && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 bg-black/95 border border-red-500/30 p-4 rounded-2xl backdrop-blur-xl z-50 animate-in zoom-in duration-200 shadow-2xl">
           <div className="flex justify-between mb-2">
              <h4 className="text-xs font-bold text-red-500 uppercase tracking-widest flex items-center gap-2">
                <AlertTriangle size={12}/> Biomech Fault
              </h4>
              <button onClick={() => setSelectedNode(null)}><X size={14} className="text-neutral-500 hover:text-white" /></button>
           </div>
           <div className="flex items-end justify-between mb-1">
              <span className="text-2xl font-black text-white">12° <span className="text-xs font-normal text-neutral-400">Valgus</span></span>
              <div className="h-6 w-6 rounded-full border border-red-500/50 flex items-center justify-center">
                  <div className="w-[1px] h-4 bg-red-500 rotate-12"></div>
              </div>
           </div>
           <p className="text-[10px] text-neutral-400 leading-relaxed border-t border-white/5 pt-2 mt-2">
             Medial collapse under load. Glute Medius firing delayed. 
           </p>
        </div>
      )}

      {/* --- E. CONTROLS BAR --- */}
      <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black via-black/90 to-transparent z-40">
         
         {/* Timeline Scrubber */}
         <div className="mb-3 flex items-center gap-3">
            <span className="text-[9px] font-mono text-ngx-400">0:00</span>
            <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden relative">
               <div className="absolute inset-y-0 left-0 bg-ngx-500" style={{ width: `${currentTime}%` }}></div>
               {/* Marker for Error */}
               <div className="absolute top-0 bottom-0 left-[60%] w-0.5 bg-red-500"></div> 
            </div>
            <span className="text-[9px] font-mono text-white">0:01</span>
         </div>

         <div className="flex justify-between items-center">
            {/* Play/Ghost Controls */}
            <div className="flex items-center gap-2">
               <button onClick={() => setIsPlaying(!isPlaying)} className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">
                  {isPlaying ? <Pause size={12} fill="currentColor"/> : <Play size={12} fill="currentColor"/>}
               </button>
               <button 
                 onClick={() => setShowGhostMode(!showGhostMode)} 
                 className={`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-all flex items-center gap-1.5 ${showGhostMode ? 'bg-ngx-600 text-white border-ngx-500' : 'bg-transparent text-neutral-400 border-white/10'}`}
               >
                  <Ghost size={12} /> {showGhostMode ? 'ON' : 'OFF'}
               </button>
            </div>

            {/* View Mode Toggle */}
            {showGhostMode && (
                <div className="flex bg-white/5 rounded-full p-0.5 border border-white/5">
                    <button onClick={() => setViewMode('BLEND')} className={`p-1.5 rounded-full ${viewMode==='BLEND' ? 'bg-ngx-500 text-white' : 'text-neutral-500'}`}><Layers size={12}/></button>
                    <button onClick={() => setViewMode('SPLIT')} className={`p-1.5 rounded-full ${viewMode==='SPLIT' ? 'bg-ngx-500 text-white' : 'text-neutral-500'}`}><MoveHorizontal size={12}/></button>
                </div>
            )}
         </div>
      </div>
    </div>
  );
};

export default GhostPlayer;