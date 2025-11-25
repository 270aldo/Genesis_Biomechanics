import React from 'react';
import { Battery, Flame, TrendingUp, Layers } from 'lucide-react';
import { UserStats } from '../types';

interface DashboardProps {
  stats: UserStats;
}

const Dashboard: React.FC<DashboardProps> = ({ stats }) => {
  return (
    <div className="space-y-4 pt-2 animate-in fade-in slide-in-from-bottom-4 pb-24">
      {/* 1. Readiness Card */}
      <div className="bg-gradient-to-br from-neutral-900 to-black border border-white/10 p-5 rounded-3xl flex items-center justify-between shadow-xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-ngx-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="z-10">
              <p className="text-xs text-neutral-400 font-bold uppercase mb-1 flex items-center gap-2">
                  <Battery size={14} className="text-green-400"/> System Readiness
              </p>
              <h3 className="text-4xl font-black text-white italic">{stats.readiness}%</h3>
              <p className="text-[10px] text-neutral-500 mt-1">Performance Optimal</p>
          </div>
          <div className="w-16 h-16 rounded-full border-4 border-neutral-800 flex items-center justify-center relative z-10">
              <Flame className="text-white" size={20} />
              <div 
                className="absolute inset-0 border-4 border-green-500 rounded-full border-l-transparent rotate-45"
                style={{ clipPath: `inset(0 0 0 0)` }} 
              ></div>
          </div>
      </div>

      {/* 2. Technical Progress (Bar Chart) */}
      <div className="glass-panel p-5 rounded-3xl shadow-lg">
        <div className="flex justify-between mb-4">
            <h3 className="font-bold text-white flex gap-2 text-sm">
                <TrendingUp size={18} className="text-ngx-500"/> Neural Drive
            </h3>
            <span className="text-[10px] bg-neutral-800 px-2 py-1 rounded text-neutral-400">7 Days</span>
        </div>
        <div className="h-32 flex items-end gap-2 px-1">
            {stats.weeklyTrend.map((h, i) => (
                <div key={i} className="flex-1 flex flex-col justify-end group">
                    <div 
                        className="w-full bg-gradient-to-t from-ngx-900/30 to-ngx-500 rounded-t-sm group-hover:brightness-125 transition-all relative" 
                        style={{ height: `${h}%` }}
                    >
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] opacity-0 group-hover:opacity-100 transition-opacity text-ngx-400">
                            {h}
                        </div>
                    </div>
                </div>
            ))}
        </div>
      </div>

      {/* 3. Muscle Balance */}
      <div className="glass-panel p-5 rounded-3xl shadow-lg">
        <h3 className="text-white font-bold mb-4 flex items-center gap-2 text-sm">
            <Layers size={18} className="text-amber-500" /> Muscle Strain Load
        </h3>
        <div className="space-y-4">
            {stats.muscles.map((muscle, i) => (
                <div key={i}>
                    <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-neutral-300 font-medium">{muscle.name}</span>
                        <span className="text-neutral-500 font-mono">{muscle.value}%</span>
                    </div>
                    <div className="h-2 w-full bg-neutral-900 rounded-full overflow-hidden">
                        <div 
                            className={`h-full ${muscle.color} rounded-full transition-all duration-1000 ease-out`} 
                            style={{ width: `${muscle.value}%` }}
                        ></div>
                    </div>
                </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;