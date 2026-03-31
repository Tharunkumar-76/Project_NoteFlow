'use client';

import { useState, useEffect, useRef } from 'react';
import { RotateCw, Maximize2, MoveVertical, RotateCcw } from 'lucide-react';

export default function MatrixLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [matrix, setMatrix] = useState({
    a: 1, b: 0,
    c: 0, d: 1
  });

  const [mousePos, setMousePos] = useState({ x: 1, y: 1 });

  // Math utility to multiply 2x2 matrix by 2x1 vector
  const applyTransform = (x: number, y: number) => {
    return {
      x: matrix.a * x + matrix.b * y,
      y: matrix.c * x + matrix.d * y
    };
  };

  const drawGridAndSquare = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // High DPI Canvas setup
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    
    ctx.clearRect(0, 0, rect.width, rect.height);

    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const scale = 50; // pixels per unit

    // Draw Background Grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for(let i = 0; i < rect.width; i+=scale) {
      ctx.moveTo(i, 0); ctx.lineTo(i, rect.height);
    }
    for(let i = 0; i < rect.height; i+=scale) {
      ctx.moveTo(0, i); ctx.lineTo(rect.width, i);
    }
    ctx.stroke();

    // Draw Axes
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, 0); ctx.lineTo(cx, rect.height);
    ctx.moveTo(0, cy); ctx.lineTo(rect.width, cy);
    ctx.stroke();

    // Draw Transformed Grid Lines
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)'; // Primary Blue
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for(let i = -10; i <= 10; i++) {
      // Horizontal transformed
      let p1 = applyTransform(-10, i);
      let p2 = applyTransform(10, i);
      ctx.moveTo(cx + p1.x * scale, cy - p1.y * scale);
      ctx.lineTo(cx + p2.x * scale, cy - p2.y * scale);
      
      // Vertical transformed
      p1 = applyTransform(i, -10);
      p2 = applyTransform(i, 10);
      ctx.moveTo(cx + p1.x * scale, cy - p1.y * scale);
      ctx.lineTo(cx + p2.x * scale, cy - p2.y * scale);
    }
    ctx.stroke();

    // Draw Unit Square (Transformed)
    const O = { x: cx, y: cy };
    const iHat = applyTransform(1, 0);
    const jHat = applyTransform(0, 1);
    const ijSum = applyTransform(1, 1);

    ctx.fillStyle = 'rgba(59, 130, 246, 0.2)'; // Blue fill
    ctx.strokeStyle = '#2563eb'; // Blue stroke
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(O.x, O.y);
    ctx.lineTo(O.x + iHat.x * scale, O.y - iHat.y * scale);
    ctx.lineTo(O.x + ijSum.x * scale, O.y - ijSum.y * scale);
    ctx.lineTo(O.x + jHat.x * scale, O.y - jHat.y * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Draw i-hat vector (Red)
    drawArrow(ctx, O.x, O.y, O.x + iHat.x * scale, O.y - iHat.y * scale, '#ef4444');
    
    // Draw j-hat vector (Green)
    drawArrow(ctx, O.x, O.y, O.x + jHat.x * scale, O.y - jHat.y * scale, '#10b981');

    // Draw Interactive Mouse Vector if applicable
    if (mousePos.x !== 0 || mousePos.y !== 0) {
      const transMouse = applyTransform(mousePos.x, mousePos.y);
      drawArrow(ctx, O.x, O.y, O.x + transMouse.x * scale, O.y - transMouse.y * scale, '#f59e0b');
      
      // Original mouse vector dotted
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
      ctx.beginPath();
      ctx.moveTo(O.x, O.y);
      ctx.lineTo(O.x + mousePos.x * scale, O.y - mousePos.y * scale);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  };

  const drawArrow = (ctx: CanvasRenderingContext2D, fromx: number, fromy: number, tox: number, toy: number, color: string) => {
    const headlen = 10; // length of head in pixels
    const dx = tox - fromx;
    const dy = toy - fromy;
    const angle = Math.atan2(dy, dx);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fromx, fromy);
    ctx.lineTo(tox, toy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tox, toy);
    ctx.lineTo(tox - headlen * Math.cos(angle - Math.PI / 6), toy - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(tox - headlen * Math.cos(angle + Math.PI / 6), toy - headlen * Math.sin(angle + Math.PI / 6));
    ctx.lineTo(tox, toy);
    ctx.fill();
  };

  useEffect(() => {
    drawGridAndSquare();
  }, [matrix, mousePos]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const scale = 50;
    
    // Convert to math coordinates
    const mx = (e.clientX - rect.left - cx) / scale;
    const my = -(e.clientY - rect.top - cy) / scale;
    setMousePos({ x: mx, y: my });
  };

  const presets = [
    { name: 'Identity', m: { a: 1, b: 0, c: 0, d: 1 }, icon: Maximize2 },
    { name: 'Shear X', m: { a: 1, b: 1, c: 0, d: 1 }, icon: MoveVertical },
    { name: 'Rotate 90°', m: { a: 0, b: -1, c: 1, d: 0 }, icon: RotateCcw },
    { name: 'Scale 2x', m: { a: 2, b: 0, c: 0, d: 2 }, icon: Maximize2 },
  ];

  return (
    <div className="flex h-full gap-6 max-lg:flex-col">
      {/* Visualizer Canvas */}
      <div className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 relative overflow-hidden flex flex-col shadow-inner">
        <div className="p-3 border-b border-slate-200 bg-white/50 backdrop-blur-md absolute top-0 w-full z-10 flex justify-between items-center text-xs font-bold text-slate-500 uppercase tracking-widest">
          <span>Transformation Space</span>
          <span className="text-amber-500 flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"/> Interactive Vector</span>
        </div>
        <canvas 
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setMousePos({x: 0, y: 0})}
          className="w-full h-full cursor-crosshair mt-11"
        />
        
        {/* Legend */}
        <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur-sm p-3 rounded-xl border border-slate-200 shadow-sm text-xs font-semibold flex flex-col gap-2">
          <div className="flex items-center gap-2"><div className="w-3 h-3 bg-red-500 rounded-sm" /> i-hat (1,0)</div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 bg-emerald-500 rounded-sm" /> j-hat (0,1)</div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 bg-amber-500 rounded-sm" /> Target Vector</div>
        </div>
      </div>

      {/* Control Panel */}
      <div className="w-80 flex flex-col gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-500 rounded-full inline-block" />
            Transformation Matrix
          </h3>
          
          <div className="grid grid-cols-2 gap-3 mb-1">
            <input type="number" step="0.5" value={matrix.a} onChange={e => setMatrix({...matrix, a: parseFloat(e.target.value) || 0})} className="p-3 rounded-xl border border-slate-200 text-center font-mono text-lg focus:ring-2 ring-blue-500 outline-none hover:border-blue-300 transition-colors bg-slate-50" />
            <input type="number" step="0.5" value={matrix.b} onChange={e => setMatrix({...matrix, b: parseFloat(e.target.value) || 0})} className="p-3 rounded-xl border border-slate-200 text-center font-mono text-lg focus:ring-2 ring-blue-500 outline-none hover:border-blue-300 transition-colors bg-slate-50" />
            <input type="number" step="0.5" value={matrix.c} onChange={e => setMatrix({...matrix, c: parseFloat(e.target.value) || 0})} className="p-3 rounded-xl border border-slate-200 text-center font-mono text-lg focus:ring-2 ring-blue-500 outline-none hover:border-blue-300 transition-colors bg-slate-50" />
            <input type="number" step="0.5" value={matrix.d} onChange={e => setMatrix({...matrix, d: parseFloat(e.target.value) || 0})} className="p-3 rounded-xl border border-slate-200 text-center font-mono text-lg focus:ring-2 ring-blue-500 outline-none hover:border-blue-300 transition-colors bg-slate-50" />
          </div>
          
          {/* Decorative Brackets */}
          <div className="absolute pointer-events-none top-[65px] left-6 right-6 bottom-[180px] border-l-2 border-r-2 border-slate-300 rounded-lg opacity-50"></div>
          
          <div className="text-center mt-3 text-xs font-bold text-slate-400">
            Determinant: {(matrix.a * matrix.d - matrix.b * matrix.c).toFixed(2)}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex-1">
          <h3 className="font-bold text-slate-800 mb-4 text-sm uppercase tracking-wide">Quick Presets</h3>
          <div className="flex flex-col gap-2">
            {presets.map((preset, idx) => {
              const Icon = preset.icon;
              return (
                <button
                  key={idx}
                  onClick={() => setMatrix(preset.m)}
                  className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 text-slate-600 hover:text-blue-700 transition-all text-left font-semibold text-sm group"
                >
                  <div className="p-1.5 bg-white rounded-md shadow-sm group-hover:bg-blue-100">
                    <Icon className="w-4 h-4" />
                  </div>
                  {preset.name}
                </button>
              )
            })}
          </div>

          <div className="mt-6 p-4 rounded-xl bg-blue-50/50 border border-blue-100">
             <h4 className="text-xs font-bold text-blue-800 uppercase mb-1">What is this?</h4>
             <p className="text-[13px] text-blue-900/70 leading-snug">
               A matrix acts as a function altering 2D space. The red arrow shows where the unit X-axis moves, and the green arrow shows the Y-axis. Every point in space follows them linearly.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}
