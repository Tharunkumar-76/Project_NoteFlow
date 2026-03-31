'use client';

import Link from 'next/link';
import { ArrowRight, Sparkles, BrainCircuit } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function Hero({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [tickerIndex, setTickerIndex] = useState(0);
  const tickerItems = [
    "Team Zweikern won First Prize in Techseva Hackathon 🏆",
    "Sree Kavya secured 47 Lakhs CTC at Amazon 🌟",
    "CS Dept shared the latest exam syllabus 📋",
    "Sanjay is reviewing 'Operating Systems' 📖",
    "Registration open for SRASS 2026 Symposium 🎓",
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % tickerItems.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [tickerItems.length]);

  return (
    <section className="relative w-full pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden flex flex-col items-center justify-center text-center px-4">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-3xl pointer-events-none -z-10 animate-pulse"></div>

      {/* Vel Tech Seal Logo */}
      <div className="mb-8 animate-slide-down-fade opacity-0 [animation-delay:200ms] flex justify-center">
        <img 
          src="/images/veltech-seal.png" 
          alt="Vel Tech Seal" 
          className="w-24 h-24 md:w-32 md:h-32 object-contain drop-shadow-xl hover:scale-105 transition-transform duration-500"
          onError={(e) => {
             // Fallback if image isn't available
             (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
      </div>

      <div className="max-w-4xl mx-auto space-y-8 relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50/50 border border-blue-100 text-sm font-medium text-blue-800 animate-slide-up-fade opacity-0 drop-shadow-sm">
          <Sparkles className="w-4 h-4 text-blue-600" />
          <span>NoteFlow</span>
          <span className="w-1 h-1 bg-zinc-300 rounded-full mx-1"></span>
          <span>VelTech University</span>
        </div>

        <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-zinc-900 leading-[1.1] animate-slide-up-fade opacity-0 [animation-delay:150ms]">
          The Premier <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 animate-text-gradient">
            Academic Platform
          </span>
        </h1>

        <p className="text-lg md:text-xl text-zinc-600 max-w-2xl mx-auto animate-slide-up-fade opacity-0 [animation-delay:300ms]">
          Share notes, collaborate with peers, and build knowledge together. Designed exclusively for the Vel Tech student community.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4 animate-slide-up-fade opacity-0 [animation-delay:450ms]">
          <Link 
            href={isLoggedIn ? "/dashboard" : "/login"}
            className="group relative flex items-center justify-center gap-2 rounded-full px-8 py-3.5 text-base font-semibold text-white shadow-xl hover:shadow-2xl hover:-translate-y-0.5 transition-all bg-[var(--primary)] overflow-hidden w-full sm:w-auto btn-press"
          >
            <span className="relative z-10 flex items-center gap-2">
              {isLoggedIn ? "Go to Dashboard" : "Get Started Now"} 
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 z-0"></div>
            <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-[shimmerSweep_1.5s_ease-out] z-0"></div>
          </Link>
        </div>

        {/* Live Activity Ticker */}
        <div className="mt-12 pt-8 border-t border-zinc-200/60 animate-slide-up-fade opacity-0 [animation-delay:600ms]">
          <div className="flex items-center justify-center gap-3 text-sm text-zinc-500 font-medium">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
            Live Activity: 
            <span className="text-zinc-700 transition-opacity duration-500 ease-in-out">
              {tickerItems[tickerIndex]}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
