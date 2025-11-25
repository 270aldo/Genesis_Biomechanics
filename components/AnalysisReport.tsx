import React from 'react';
import { AnalysisResult } from '../types';
import { Activity, Zap, Move, Shield, MessageSquare, Share2, Download, Scale, Maximize2, GitCommit } from 'lucide-react';

interface AnalysisReportProps {
  result: AnalysisResult;
  onOpenChat: () => void;
}

const AnalysisReport: React.FC<AnalysisReportProps> = ({ result, onOpenChat }) => {
  if (result.type !== 'video' || !result.signature) return null;

  const { signature, physics, biomechanics } = result;

  // Simple SVG Radar Chart Calculation
  // Points: Top (Power), Right (Mobility), Bottom (Symmetry), Left (Stability)
  // Center is 50,50. Max radius 40.
  const getPoint = (value: number, angle: number) => {
    const r = (value / 100) * 40;
    const rad = (angle - 90) * (Math.PI / 180);
    return `${50 + r * Math.cos(rad)},${50 + r * Math.sin(rad)}`;
  };

  const polyPoints = [
    getPoint(signature.power, 0),     // Top
    getPoint(signature.mobility, 90), // Right
    getPoint(signature.symmetry, 180),// Bottom
    getPoint(signature.stability, 270)// Left
  ].join(' ');

  return (
    <div className="animate-in slide-in-from-bottom-10 duration-700 space-y-6">
      
      {/* 1. NGX Bio-Signature Card */}
      <div className="glass-panel p-5 rounded-3xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-3 opacity-20">
            <Activity className="text-ngx-500" size={40} />
        </div>
        <h3 className="text-sm font-bold text-ngx-400 uppercase tracking-widest mb-4">NGX Bio-Signature</h3>
        
        <div className="flex items-center gap-6">
            {/* Radar Chart */}
            <div className="relative w-32 h-32 flex-shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-0">
                    {/* Background Grid */}
                    <circle cx="50" cy="50" r="40" stroke="#333" fill="none" strokeWidth="0.5" />
                    <circle cx="50" cy="50" r="25" stroke="#333" fill="none" strokeWidth="0.5" />
                    <line x1="50" y1="10" x2="50" y2="90" stroke="#333" strokeWidth="0.5" />
                    <line x1="10" y1="50" x2="90" y2="50" stroke="#333" strokeWidth="0.5" />
                    
                    {/* Data Shape */}
                    <polygon points={polyPoints} fill="rgba(109, 0, 255, 0.3)" stroke="#6D00FF" strokeWidth="2" />
                    
                    {/* Dots */}
                    <circle cx={getPoint(signature.power, 0).split(',')[0]} cy={getPoint(signature.power, 0).split(',')[1]} r="1.5" fill="white" />
                    <circle cx={getPoint(signature.mobility, 90).split(',')[0]} cy={getPoint(signature.mobility, 90).split(',')[1]} r="1.5" fill="white" />
                </svg>
                {/* Labels */}
                <span className="absolute top-0 left-1/2 -translate-x-1/2 text-[8px] text-white bg-black px-1 rounded">POWER</span>
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 text-[8px] text-white bg-black px-1 rounded">SYM</span>
                <span className="absolute top-1/2 right-0 translate-x-1/2 text-[8px] text-white bg-black px-1 rounded">MOB</span>
                <span className="absolute top-1/2 left-0 -translate-x-1/2 text-[8px] text-white bg-black px-1 rounded">STAB</span>
            </div>

            {/* Score & Primary Insight */}
            <div className="flex-1">
                <div className="text-4xl font-black text-white italic tracking-tighter mb-1">{result.score}</div>
                <div className="text-xs text-neutral-400 mb-2">Overall Score</div>
                <div className="text-[11px] leading-tight text-neutral-300 border-l-2 border-ngx-500 pl-2">
                    High power output detected, but stability is compromised in the eccentric phase.
                </div>
            </div>
        </div>
      </div>

      {/* 2. Physics Engine Data */}
      {physics && (
        <div className="grid grid-cols-3 gap-2">
            <div className="glass-panel p-3 rounded-2xl flex flex-col items-center justify-center">
                <Zap size={16} className="text-yellow-400 mb-1" />
                <span className="text-lg font-bold text-white">{physics.peakForce}N</span>
                <span className="text-[9px] text-neutral-500 uppercase">Peak Force</span>
            </div>
            <div className="glass-panel p-3 rounded-2xl flex flex-col items-center justify-center">
                <Move size={16} className="text-cyan-400 mb-1" />
                <span className="text-lg font-bold text-white">{physics.velocity}m/s</span>
                <span className="text-[9px] text-neutral-500 uppercase">Velocity</span>
            </div>
            <div className="glass-panel p-3 rounded-2xl flex flex-col items-center justify-center">
                <Shield size={16} className="text-red-400 mb-1" />
                <span className="text-lg font-bold text-white">{physics.rom}°</span>
                <span className="text-[9px] text-neutral-500 uppercase">R.O.M.</span>
            </div>
        </div>
      )}

      {/* 3. Advanced Telemetry (New Section) */}
      {biomechanics && (
        <div className="space-y-4">
            <h4 className="text-xs font-bold text-neutral-500 px-1 uppercase tracking-wider flex items-center gap-2">
                <GitCommit size={14} className="text-ngx-500" /> Advanced Telemetry
            </h4>
            
            {/* Kinematics & Kinetics Grid */}
            <div className="grid grid-cols-2 gap-3">
                {/* Kinetics: GRF Balance */}
                <div className="glass-panel p-4 rounded-2xl">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <Scale size={14} className="text-ngx-400" />
                            <span className="text-[10px] font-bold text-white uppercase">G.R.F. Balance</span>
                        </div>
                        <span className="text-[9px] font-mono text-neutral-400">
                             {biomechanics.grf.balance}% / {100 - biomechanics.grf.balance}%
                        </span>
                    </div>
                    
                    <div className="flex justify-between text-[10px] text-neutral-400 mb-1 font-mono">
                        <span>L: {biomechanics.grf.left}N</span>
                        <span>R: {biomechanics.grf.right}N</span>
                    </div>

                    {/* Segmented Bar with Center Marker */}
                    <div className="relative h-2 w-full bg-neutral-800 rounded-full overflow-hidden flex">
                        <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-black/80 z-20"></div>
                        <div style={{width: `${biomechanics.grf.balance}%`}} className="bg-ngx-500 shadow-[0_0_10px_#6D00FF] h-full transition-all duration-1000"></div>
                        <div style={{width: `${100 - biomechanics.grf.balance}%`}} className="bg-neutral-600 h-full transition-all duration-1000"></div>
                    </div>

                    {Math.abs(biomechanics.grf.balance - 50) > 5 && (
                        <div className="mt-2 text-[9px] text-rose-300 text-center font-bold bg-rose-900/30 py-1 rounded border border-rose-500/20 shadow-[0_0_15px_rgba(244,63,94,0.1)]">
                            ⚠️ IMBALANCE DETECTED
                        </div>
                    )}
                </div>

                {/* Kinematics: Angles */}
                <div className="glass-panel p-4 rounded-2xl flex flex-col justify-between">
                    <div className="flex items-center gap-2 mb-3">
                        <Maximize2 size={14} className="text-ngx-400" />
                        <span className="text-[10px] font-bold text-white uppercase">Max Flexion</span>
                    </div>
                    <div className="space-y-3">
                        {/* Hip */}
                        <div>
                            <div className="flex justify-between items-end mb-1">
                                <span className="text-[10px] text-neutral-400">Hip Hinge</span>
                                <span className="text-xs text-white font-mono font-bold">{biomechanics.angles.hip}°</span>
                            </div>
                            <div className="h-1 w-full bg-neutral-800 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${Math.min((biomechanics.angles.hip / 130) * 100, 100)}%` }}></div>
                            </div>
                        </div>
                        {/* Knee */}
                        <div>
                            <div className="flex justify-between items-end mb-1">
                                <span className="text-[10px] text-neutral-400">Knee Flexion</span>
                                <span className="text-xs text-white font-mono font-bold">{biomechanics.angles.knee}°</span>
                            </div>
                            <div className="h-1 w-full bg-neutral-800 rounded-full overflow-hidden">
                                <div className="h-full bg-ngx-500 rounded-full" style={{ width: `${Math.min((biomechanics.angles.knee / 140) * 100, 100)}%` }}></div>
                            </div>
                        </div>
                        {/* Ankle */}
                        <div>
                            <div className="flex justify-between items-end mb-1">
                                <span className="text-[10px] text-neutral-400">Ankle Mobility</span>
                                <span className="text-xs text-white font-mono font-bold">{biomechanics.angles.ankle}°</span>
                            </div>
                            <div className="h-1 w-full bg-neutral-800 rounded-full overflow-hidden">
                                <div className="h-full bg-cyan-500 rounded-full" style={{ width: `${Math.min((biomechanics.angles.ankle / 45) * 100, 100)}%` }}></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Neuromuscular: Muscle Activation */}
            <div className="glass-panel p-4 rounded-2xl">
                 <div className="flex items-center gap-2 mb-3">
                    <Zap size={14} className="text-ngx-400" />
                    <span className="text-[10px] font-bold text-white uppercase">Neuromuscular Firing</span>
                </div>
                <div className="space-y-3">
                    {biomechanics.muscles.map((muscle, i) => {
                        let barColor = 'bg-neutral-600';
                        let textColor = 'text-neutral-500';
                        let borderColor = 'border-neutral-700/50';
                        let badgeBg = 'bg-white/5';

                        if (muscle.role === 'agonist') {
                            barColor = 'bg-gradient-to-r from-ngx-600 to-ngx-400 shadow-[0_0_10px_rgba(109,0,255,0.4)]';
                            textColor = 'text-ngx-300';
                            borderColor = 'border-ngx-500/30';
                            badgeBg = 'bg-ngx-500/10';
                        } else if (muscle.role === 'stabilizer') {
                            barColor = 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.4)]';
                            textColor = 'text-cyan-300';
                            borderColor = 'border-cyan-500/30';
                            badgeBg = 'bg-cyan-500/10';
                        } else if (muscle.role === 'antagonist') {
                            barColor = 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.4)]';
                            textColor = 'text-rose-300';
                            borderColor = 'border-rose-500/30';
                            badgeBg = 'bg-rose-500/10';
                        }

                        return (
                        <div key={i}>
                            <div className="flex justify-between items-end text-[10px] mb-1">
                                <span className="text-white font-medium tracking-wide">{muscle.name}</span>
                                <div className="flex items-center gap-2">
                                    <span className={`uppercase text-[9px] font-bold ${textColor} ${badgeBg} border ${borderColor} px-2 py-0.5 rounded-md tracking-wider`}>{muscle.role}</span>
                                    <span className="font-mono text-white min-w-[3ch] text-right font-bold">{muscle.value}%</span>
                                </div>
                            </div>
                            <div className="h-1.5 w-full bg-neutral-800 rounded-full overflow-hidden">
                                <div 
                                    className={`h-full rounded-full transition-all duration-1000 ${barColor}`} 
                                    style={{ width: `${muscle.value}%` }}
                                ></div>
                            </div>
                        </div>
                        );
                    })}
                </div>
            </div>
        </div>
      )}

      {/* 4. Detailed Faults List */}
      <div>
        <h4 className="text-xs font-bold text-neutral-500 mb-3 px-1 uppercase tracking-wider">Detection Log</h4>
        <div className="space-y-2">
            {result.issues?.map((issue, i) => (
            <div key={i} className="bg-neutral-900/50 border border-white/5 p-4 rounded-xl flex items-start gap-4 hover:border-white/10 transition-colors">
                <span className="font-mono text-xs text-ngx-400 mt-1">{issue.time}</span>
                <div className="flex-1">
                    <div className="flex justify-between items-center mb-1">
                        <h5 className="text-sm font-bold text-white">{issue.title}</h5>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${issue.severity === 'high' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                            {issue.severity} Priority
                        </span>
                    </div>
                    <p className="text-xs text-neutral-400 leading-relaxed">{issue.desc}</p>
                </div>
            </div>
            ))}
        </div>
      </div>

      {/* 5. Action Buttons */}
      <div className="grid grid-cols-2 gap-3 pt-2">
        <button onClick={onOpenChat} className="bg-ngx-600 hover:bg-ngx-500 text-white p-4 rounded-2xl flex items-center justify-center gap-2 font-bold text-sm transition-colors shadow-[0_0_20px_rgba(109,0,255,0.3)]">
            <MessageSquare size={18} /> Ask Blaze
        </button>
        <div className="flex gap-2">
            <button className="flex-1 bg-white/5 hover:bg-white/10 text-white rounded-2xl flex items-center justify-center border border-white/10 transition-colors">
                <Share2 size={18} />
            </button>
            <button className="flex-1 bg-white/5 hover:bg-white/10 text-white rounded-2xl flex items-center justify-center border border-white/10 transition-colors">
                <Download size={18} />
            </button>
        </div>
      </div>

    </div>
  );
};

export default AnalysisReport;