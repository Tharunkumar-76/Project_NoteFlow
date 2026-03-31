'use client';

import { useState } from 'react';
import { SquareFunction, Activity, LocateFixed, Waypoints } from 'lucide-react';
import MatrixLab from '@/components/math/MatrixLab';
import DiffEqLab from '@/components/math/DiffEqLab';
import ComplexLab from '@/components/math/ComplexLab';

export default function EngineeringMathLab() {
  const [activeTab, setActiveTab] = useState<'matrix' | 'diffeq' | 'complex'>('matrix');

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-800 flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-lg">
              <SquareFunction className="w-6 h-6" />
            </div>
            Engineering Math Lab
          </h1>
          <p className="text-slate-500 mt-2 font-medium">
            Interactive visual tools for mastering core engineering mathematics.
          </p>
        </div>
      </div>

      {/* Lab Module Selector */}
      <div className="flex gap-2 mb-6 p-1 bg-slate-200/50 rounded-2xl w-fit max-w-full overflow-x-auto scrollbar-hide">
        <button
          onClick={() => setActiveTab('matrix')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
            activeTab === 'matrix'
              ? 'bg-white text-blue-600 shadow-md ring-1 ring-slate-200/50'
              : 'text-slate-500 hover:text-slate-700 hover:bg-white/50'
          }`}
        >
          <Waypoints className="w-4 h-4" />
          Matrix Transformations
        </button>
        <button
          onClick={() => setActiveTab('diffeq')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
            activeTab === 'diffeq'
              ? 'bg-white text-emerald-600 shadow-md ring-1 ring-slate-200/50'
              : 'text-slate-500 hover:text-slate-700 hover:bg-white/50'
          }`}
        >
          <Activity className="w-4 h-4" />
          Differential Equations
        </button>
        <button
          onClick={() => setActiveTab('complex')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
            activeTab === 'complex'
              ? 'bg-white text-purple-600 shadow-md ring-1 ring-slate-200/50'
              : 'text-slate-500 hover:text-slate-700 hover:bg-white/50'
          }`}
        >
          <LocateFixed className="w-4 h-4" />
          Complex Phasors
        </button>
      </div>

      {/* Lab Working Area */}
      <div className="flex-1 rounded-3xl border border-slate-200/60 bg-white/70 backdrop-blur-3xl shadow-[0_8px_40px_-12px_rgba(0,0,0,0.1)] overflow-hidden flex flex-col relative">
        {/* Subtle Background Elements */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.05),transparent_50%)] pointer-events-none" />
        
        <div className="flex-1 p-6 relative z-10 overflow-auto">
          {activeTab === 'matrix' && <MatrixLab />}
          {activeTab === 'diffeq' && <DiffEqLab />}
          {activeTab === 'complex' && <ComplexLab />}
        </div>
      </div>
    </div>
  );
}
