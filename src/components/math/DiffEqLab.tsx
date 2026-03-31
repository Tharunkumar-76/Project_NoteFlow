'use client';

import { useState, useEffect, useRef } from 'react';
import { MousePointerClick, RefreshCcw } from 'lucide-react';

export default function DiffEqLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [eqType, setEqType] = useState<'dy_dx=x' | 'dy_dx=y' | 'dy_dx=x-y' | 'dy_dx=-x*y'>('dy_dx=x');
  const [pathStart, setPathStart] = useState<{x: number, y: number} | null>(null);

  const getSlope = (x: number, y: number, type: string) => {
    switch (type) {
      case 'dy_dx=x': return x;
      case 'dy_dx=y': return y;
      case 'dy_dx=x-y': return x - y;
      case 'dy_dx=-x*y': return -x * y;
      default: return 0;
    }
  };

  const drawFieldAndPath = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    
    ctx.clearRect(0, 0, rect.width, rect.height);

    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const scale = 50; // pixels per unit
    const extentX = Math.ceil(cx / scale);
    const extentY = Math.ceil(cy / scale);

    // Draw Axes
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cy); ctx.lineTo(rect.width, cy);
    ctx.moveTo(cx, 0); ctx.lineTo(cx, rect.height);
    ctx.stroke();

    // Draw Slope Field
    ctx.strokeStyle = '#94a3b8'; // Slate 400
    ctx.lineWidth = 2;
    const segmentLength = 10;

    for (let i = -extentX; i <= extentX; i += 0.5) {
      for (let j = -extentY; j <= extentY; j += 0.5) {
        const slope = getSlope(i, j, eqType);
        const theta = Math.atan(slope);
        
        const px = cx + i * scale;
        const py = cy - j * scale;

        const dx = (segmentLength / 2) * Math.cos(theta);
        const dy = (segmentLength / 2) * Math.sin(theta);

        ctx.beginPath();
        ctx.moveTo(px - dx, py + dy); // Note: +dy because canvas y is inverted
        ctx.lineTo(px + dx, py - dy);
        ctx.stroke();
      }
    }

    // Euler's Method Path Drawing
    if (pathStart) {
      ctx.strokeStyle = '#10b981'; // Emerald 500
      ctx.lineWidth = 3;
      ctx.beginPath();
      
      let currX = pathStart.x;
      let currY = pathStart.y;
      const stepSize = 0.05;
      const maxSteps = 400;

      // Draw forward
      ctx.moveTo(cx + currX * scale, cy - currY * scale);
      for (let i = 0; i < maxSteps; i++) {
        if (Math.abs(currX) > extentX || Math.abs(currY) > extentY) break;
        const slope = getSlope(currX, currY, eqType);
        currY += slope * stepSize;
        currX += stepSize;
        ctx.lineTo(cx + currX * scale, cy - currY * scale);
      }
      ctx.stroke();

      // Draw backward
      currX = pathStart.x;
      currY = pathStart.y;
      ctx.beginPath();
      ctx.moveTo(cx + currX * scale, cy - currY * scale);
      for (let i = 0; i < maxSteps; i++) {
        if (Math.abs(currX) > extentX || Math.abs(currY) > extentY) break;
        const slope = getSlope(currX, currY, eqType);
        currY -= slope * stepSize; // subtract because moving backwards in x
        currX -= stepSize;
        ctx.lineTo(cx + currX * scale, cy - currY * scale);
      }
      ctx.stroke();

      // Draw Start Point
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(cx + pathStart.x * scale, cy - pathStart.y * scale, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  };

  useEffect(() => {
    drawFieldAndPath();
  }, [eqType, pathStart]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const scale = 50;

    const x = (e.clientX - rect.left - cx) / scale;
    const y = -(e.clientY - rect.top - cy) / scale;
    setPathStart({ x, y });
  };

  return (
    <div className="flex h-full gap-6 max-lg:flex-col">
      <div className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 relative overflow-hidden shadow-inner">
        <canvas 
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="w-full h-full cursor-crosshair"
        />
        {!pathStart && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg border border-slate-200 text-sm font-bold text-slate-600 flex items-center gap-2 pointer-events-none animate-pulse">
            <MousePointerClick className="w-4 h-4 text-emerald-500" />
            Click anywhere to plot a solution trajectory
          </div>
        )}
      </div>

      <div className="w-80 flex flex-col gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-emerald-500 rounded-full inline-block" />
            Differential Equation
          </h3>
          
          <div className="flex flex-col gap-3">
            {[
              { id: 'dy_dx=x', label: "dy/dx = x", desc: "Parabolic Trajectories" },
              { id: 'dy_dx=y', label: "dy/dx = y", desc: "Exponential Growth" },
              { id: 'dy_dx=x-y', label: "dy/dx = x - y", desc: "Linear Asymptote" },
              { id: 'dy_dx=-x*y', label: "dy/dx = -xy", desc: "Bell Curve Pattern" }
            ].map(eq => (
              <label key={eq.id} className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${eqType === eq.id ? 'border-emerald-500 bg-emerald-50/50 shadow-sm' : 'border-slate-200 hover:border-emerald-200 hover:bg-slate-50'}`}>
                <input 
                  type="radio" 
                  name="eqType" 
                  value={eq.id} 
                  checked={eqType === eq.id} 
                  onChange={(e) => {
                    setEqType(e.target.value as any);
                    setPathStart(null); // Clear path on eq change
                  }}
                  className="mt-1 w-4 h-4 text-emerald-600 border-slate-300 focus:ring-emerald-500" 
                />
                <div>
                  <div className="font-mono font-bold text-slate-800 text-sm">{eq.label}</div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">{eq.desc}</div>
                </div>
              </label>
            ))}
          </div>

          <button 
            onClick={() => setPathStart(null)}
            disabled={!pathStart}
            className="w-full mt-4 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            <RefreshCcw className="w-4 h-4" /> Clear Trajectory
          </button>
        </div>

        <div className="bg-emerald-50/50 rounded-2xl border border-emerald-100 p-5 flex-1">
          <h4 className="text-xs font-bold text-emerald-800 uppercase mb-2">Euler's Method</h4>
          <p className="text-[13px] text-emerald-900/70 leading-relaxed mb-4">
            A differential equation gives you the <strong>slope</strong> (dy/dx) at any coordinate (x,y). The gray dashes represent these slopes.
          </p>
          <p className="text-[13px] text-emerald-900/70 leading-relaxed">
            By dropping a dot, the computer calculates a tiny step forward based on the local slope, recalculates the new slope, and repeats. This draws the <strong className="text-emerald-700">numerical solution</strong> path.
          </p>
        </div>
      </div>
    </div>
  );
}
