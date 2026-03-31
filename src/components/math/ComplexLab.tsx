'use client';

import { useState, useEffect, useRef } from 'react';
import { RefreshCcw, Orbit } from 'lucide-react';

export default function ComplexLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Base complex number (z)
  const [z, setZ] = useState({ r: 2, theta: Math.PI / 4 }); // Polar form: r * e^(i*theta)
  // Multiplier complex number (w)
  const [w, setW] = useState({ r: 1.5, theta: Math.PI / 3 });
  
  const [interactingWith, setInteractingWith] = useState<'z' | 'w' | null>(null);

  const drawPolarGrid = () => {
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
    const scale = 50; // pixels per unit (max radius ~ 5)

    // Draw Polar Circles
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    for(let r = 1; r <= 8; r++) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * scale, 0, 2 * Math.PI);
      ctx.stroke();
    }

    // Draw Angles (every 30 deg / PI/6)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    for(let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * 8 * scale, cy - Math.sin(angle) * 8 * scale);
      ctx.stroke();
    }

    // Draw Axes Highlight
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, cy); ctx.lineTo(rect.width, cy); // Real Axis
    ctx.moveTo(cx, 0); ctx.lineTo(cx, rect.height); // Imaginary Axis
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#64748b';
    ctx.font = '12px inherit';
    ctx.fillText('Real (Re)', rect.width - 60, cy - 10);
    ctx.fillText('Imaginary (Im)', cx + 10, 20);

    // Calculate Cartesian coordinates
    const zx = z.r * Math.cos(z.theta);
    const zy = z.r * Math.sin(z.theta);
    
    const wx = w.r * Math.cos(w.theta);
    const wy = w.r * Math.sin(w.theta);

    // Product (z * w) -> Multiply radii, add angles
    const pw = {
      r: z.r * w.r,
      theta: z.theta + w.theta
    };
    const px = pw.r * Math.cos(pw.theta);
    const py = pw.r * Math.sin(pw.theta);

    // Draw Product Vector (Purple)
    drawVector(ctx, cx, cy, cx + px * scale, cy - py * scale, '#9333ea', 4);
    
    // Draw Arcs to show angle addition
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, -z.theta, true);
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)'; // Blue arc
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 40, -z.theta, -(z.theta + w.theta), true);
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.5)'; // Pink arc
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draw Input Vectors
    drawVectorWithGrip(ctx, cx, cy, cx + zx * scale, cy - zy * scale, '#3b82f6', interactingWith === 'z'); // Blue (z)
    drawVectorWithGrip(ctx, cx, cy, cx + wx * scale, cy - wy * scale, '#ec4899', interactingWith === 'w'); // Pink (w)

    // Data Tooltips
    ctx.fillStyle = '#3b82f6';
    ctx.fillText(`Z: r=${z.r.toFixed(1)} θ=${(z.theta * 180 / Math.PI).toFixed(0)}°`, cx + zx * scale + 15, cy - zy * scale);
    
    ctx.fillStyle = '#ec4899';
    ctx.fillText(`W: r=${w.r.toFixed(1)} θ=${(w.theta * 180 / Math.PI).toFixed(0)}°`, cx + wx * scale + 15, cy - wy * scale);
    
    ctx.fillStyle = '#9333ea';
    ctx.font = 'bold 12px inherit';
    ctx.fillText(`Z×W: r=${pw.r.toFixed(1)} θ=${(pw.theta * 180 / Math.PI).toFixed(0)}°`, cx + px * scale + 15, cy - py * scale);
  };

  const drawVector = (ctx: CanvasRenderingContext2D, fromx: number, fromy: number, tox: number, toy: number, color: string, w: number) => {
    const headlen = 12;
    const dx = tox - fromx;
    const dy = toy - fromy;
    const angle = Math.atan2(dy, dx);
    // Line segment
    ctx.setLineDash([5, 5]); // Dashed Product line
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(fromx, fromy);
    ctx.lineTo(tox, toy);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Arrow head
    ctx.beginPath();
    ctx.moveTo(tox, toy);
    ctx.lineTo(tox - headlen * Math.cos(angle - Math.PI / 6), toy - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(tox - headlen * Math.cos(angle + Math.PI / 6), toy - headlen * Math.sin(angle + Math.PI / 6));
    ctx.lineTo(tox, toy);
    ctx.fill();
  };

  const drawVectorWithGrip = (ctx: CanvasRenderingContext2D, fromx: number, fromy: number, tox: number, toy: number, color: string, isHovered: boolean) => {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fromx, fromy);
    ctx.lineTo(tox, toy);
    ctx.stroke();

    // Interactive Grip Point
    ctx.beginPath();
    ctx.arc(tox, toy, isHovered ? 10 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    if(isHovered) {
      ctx.beginPath();
      ctx.arc(tox, toy, 14, 0, Math.PI * 2);
      ctx.strokeStyle = color + '80'; // 50% opacity
      ctx.stroke();
    }
  };

  useEffect(() => {
    drawPolarGrid();
  }, [z, w, interactingWith]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const scale = 50;

    const mx = (e.clientX - rect.left - cx) / scale;
    const my = -(e.clientY - rect.top - cy) / scale;

    // Check distance to grip points
    const zx = z.r * Math.cos(z.theta);
    const zy = z.r * Math.sin(z.theta);
    const distZ = Math.hypot(mx - zx, my - zy);

    const wx = w.r * Math.cos(w.theta);
    const wy = w.r * Math.sin(w.theta);
    const distW = Math.hypot(mx - wx, my - wy);

    // Snap distance ~ 0.5 units
    if (distZ < 0.5) setInteractingWith('z');
    else if (distW < 0.5) setInteractingWith('w');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactingWith) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const scale = 50;

    const mx = (e.clientX - rect.left - cx) / scale;
    const my = -(e.clientY - rect.top - cy) / scale;

    // Convert back to polar
    let r = Math.hypot(mx, my);
    // Clamp r slightly for demo aesthetics so it stays on screen
    r = Math.min(Math.max(r, 0.5), 6); 
    
    let theta = Math.atan2(my, mx);
    if (theta < 0) theta += 2 * Math.PI;

    if (interactingWith === 'z') {
      setZ({ r, theta });
    } else {
      setW({ r, theta });
    }
  };

  const handlePointerUp = () => {
    setInteractingWith(null);
  };

  return (
    <div className="flex h-full gap-6 max-lg:flex-col">
      <div className="flex-1 rounded-2xl border border-slate-200 bg-slate-900 relative overflow-hidden flex flex-col shadow-inner">
        <canvas 
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
        />
        
        {/* Instruction overlay */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none">
          <div className="bg-slate-800/80 backdrop-blur-md px-4 py-2 rounded-xl border border-slate-700/50 flex flex-col gap-1 shadow-lg pointer-events-auto">
             <div className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">Interactive Phasors</div>
             <div className="text-sm font-medium text-slate-200 flex items-center gap-2">
                <Orbit className="w-4 h-4 text-purple-400" />
                Drag the <span className="text-blue-400 font-bold">Blue</span> or <span className="text-pink-400 font-bold">Pink</span> dots.
             </div>
          </div>
        </div>
      </div>

      <div className="w-80 flex flex-col gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-purple-500 rounded-full inline-block" />
            Complex Multiplication
          </h3>
          
          <div className="space-y-4">
            {/* Z Vector Data */}
            <div className="p-3 rounded-xl border border-blue-100 bg-blue-50/50">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-sm text-blue-700">Vector Z (Blue)</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="bg-white p-2 rounded-lg border border-blue-100/50">r: {z.r.toFixed(2)}</div>
                <div className="bg-white p-2 rounded-lg border border-blue-100/50">θ: {(z.theta * 180 / Math.PI).toFixed(0)}°</div>
              </div>
            </div>

            {/* W Vector Data */}
            <div className="p-3 rounded-xl border border-pink-100 bg-pink-50/50">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-sm text-pink-700">Vector W (Pink)</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="bg-white p-2 rounded-lg border border-pink-100/50">r: {w.r.toFixed(2)}</div>
                <div className="bg-white p-2 rounded-lg border border-pink-100/50">θ: {(w.theta * 180 / Math.PI).toFixed(0)}°</div>
              </div>
            </div>

            {/* The Math Concept */}
            <div className="relative py-2 text-center text-slate-400 font-black">
               ×
            </div>

            {/* Result Vector */}
            <div className="p-4 rounded-xl border-2 border-purple-200 bg-purple-50">
              <div className="flex justify-between items-center mb-3">
                <span className="font-black text-sm text-purple-800 tracking-wide uppercase">Product (Z×W)</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-3 text-sm text-purple-900 border-b border-purple-100 pb-2">
                  <span className="font-bold w-20">Radius:</span>
                  <span className="font-mono bg-white px-2 py-0.5 rounded shadow-sm">{(z.r * w.r).toFixed(2)}</span>
                  <span className="text-[10px] text-purple-600">(Multiply z.r * w.r)</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-purple-900">
                  <span className="font-bold w-20">Angle:</span>
                  <span className="font-mono bg-white px-2 py-0.5 rounded shadow-sm">{((z.theta + w.theta) * 180 / Math.PI).toFixed(0)}°</span>
                  <span className="text-[10px] text-purple-600">(Add angles)</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        <div className="bg-purple-50/50 rounded-2xl border border-purple-100 p-5 flex-1 shadow-sm">
          <h4 className="text-[13px] font-black tracking-widest text-purple-800 uppercase mb-3">Why it matters?</h4>
          <p className="text-[13px] text-purple-900/80 leading-relaxed">
            In electrical engineering, Alternating Current (AC) signals are represented as rotating complex vectors called <strong className="text-purple-700 bg-purple-100 px-1 rounded">Phasors</strong>. 
          </p>
          <div className="h-px bg-purple-200 w-full my-3" />
          <p className="text-[13px] text-purple-900/80 leading-relaxed font-medium">
            Multiplying complex numbers visually proves Euler's Formula: The lengths multiply, and the rotation angles add together.
          </p>
        </div>
      </div>
    </div>
  );
}
