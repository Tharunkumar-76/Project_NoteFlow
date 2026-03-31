'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldX, Clock, MessageCircleQuestion, LogOut, RefreshCcw } from 'lucide-react';

function formatSuspensionCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m ${seconds}s`;
}

interface Props {
  until?: string;
  reason: string;
}

export default function SuspendedClient({ until, reason }: Props) {
  const router = useRouter();
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const targetTime = until ? new Date(until).getTime() : null;

  useEffect(() => {
    if (!targetTime) return; // No countdown for indefinite suspensions

    const updateTime = () => {
      const remaining = targetTime - Date.now();
      if (remaining <= 0) {
        // Time expired, let's refresh to lift suspension serverside
        router.refresh();
      } else {
        setTimeLeft(remaining);
      }
    };

    updateTime();
    const intervalId = setInterval(updateTime, 1000);
    return () => clearInterval(intervalId);
  }, [targetTime, router]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    router.refresh();
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  const handleSignout = async () => {
    setIsSigningOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/login';
    } catch {
      setIsSigningOut(false);
    }
  };

  const handleContactAdmin = () => {
    window.location.href = 'mailto:admin@veltech.edu.in?subject=Suspension Appeal';
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden relative">
      <div className="absolute inset-0 bg-[url('/noise.png')] opacity-10 mix-blend-screen pointer-events-none" />
      
      {/* Decorative Blur Orbs */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-rose-600/20 rounded-full blur-[120px] mix-blend-screen animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-red-800/20 rounded-full blur-[150px] mix-blend-screen animate-pulse" style={{ animationDuration: '12s' }} />
      
      <div className="w-full max-w-md relative z-10 slide-up" style={{ animationDuration: '0.8s' }}>
        
        {/* Main Card */}
        <div className="bg-(--bg)/40 backdrop-blur-2xl border border-(--border)/50 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-linear-to-b from-rose-500/5 to-transparent pointer-events-none" />
          
          <div className="relative text-center mb-8">
            <div className="mx-auto w-20 h-20 rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center mb-5 shadow-[0_0_40px_-10px_rgba(244,63,94,0.3)]">
              <ShieldX className="w-10 h-10 text-rose-500" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-(--fg) tracking-tight">Access Revoked</h1>
            <p className="text-(--muted-fg) text-[15px] mt-2 leading-relaxed">
              {until 
                ? 'Your account has been temporarily suspended from accessing the NoteFlow platform.'
                : 'Your account has been suspended from accessing the NoteFlow platform.'}
            </p>
          </div>

          <div className="mb-6 py-4 px-5 rounded-2xl bg-(--bg)/60 border border-(--border) relative group-hover:border-rose-500/30 transition-colors">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-rose-500 rounded-l-2xl" />
            <p className="text-[11px] text-rose-500 font-bold uppercase tracking-widest mb-1.5 ml-2">Reason for Suspension</p>
            <p className="text-[15px] font-medium text-(--fg) leading-relaxed ml-2">{reason}</p>
          </div>

          {until ? (
            <div className="bg-rose-500 text-white rounded-2xl p-5 shadow-[0_8px_32px_-10px_rgba(244,63,94,0.5)] border border-rose-400/40 relative overflow-hidden flex flex-col items-center justify-center mb-8">
              <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.03] mix-blend-overlay" />
              <Clock className="w-6 h-6 mb-2 animate-pulse text-rose-100" />
              <p className="text-[11px] font-bold uppercase tracking-widest text-rose-200 mb-1">Time Remaining</p>
              <span className="text-3xl font-mono font-black tracking-tight drop-shadow-md">
                {formatSuspensionCountdown(timeLeft)}
              </span>
            </div>
          ) : (
            <div className="bg-rose-900/60 text-white rounded-2xl p-5 border border-rose-500/30 relative overflow-hidden flex flex-col items-center justify-center mb-8">
              <ShieldX className="w-6 h-6 mb-2 text-rose-300" />
              <p className="text-[11px] font-bold uppercase tracking-widest text-rose-300 mb-1">Suspension Duration</p>
              <span className="text-2xl font-bold tracking-tight text-rose-100">Indefinite</span>
              <p className="text-rose-300/80 text-xs mt-2">Contact support to appeal this decision</p>
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="w-full py-3.5 bg-(--bg) text-(--fg) border border-(--border) hover:bg-(--accent) hover:border-(--accent-border) font-bold rounded-xl text-[15px] transition-all flex items-center justify-center gap-2 group disabled:opacity-70"
            >
              <RefreshCcw className={`w-4 h-4 text-(--muted-fg) group-hover:text-(--fg) ${isRefreshing ? 'animate-spin' : ''}`} />
              Check Status Now
            </button>
            
            <button
              onClick={handleSignout}
              disabled={isSigningOut}
              className="w-full py-3.5 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 hover:text-rose-400 border border-transparent font-bold rounded-xl text-[15px] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
            >
              <LogOut className="w-4 h-4" />
              {isSigningOut ? 'Signing out...' : 'Sign Out & Switch Account'}
            </button>
          </div>
        </div>

        {/* Footer Link */}
        <div className="mt-8 text-center text-sm font-medium">
          <button 
            onClick={handleContactAdmin}
            className="text-(--muted-fg) hover:text-rose-400 transition-colors inline-flex items-center gap-1.5"
          >
            <MessageCircleQuestion className="w-4 h-4" />
            Believe this is a mistake? Contact Support
          </button>
        </div>
      </div>
    </div>
  );
}
