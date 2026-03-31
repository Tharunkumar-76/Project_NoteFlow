'use client';

import React from 'react';
import Link from 'next/link';
import { Rocket, Sparkles, ArrowLeft, Bell } from 'lucide-react';

interface ComingSoonStateProps {
  featureName: string;
}

export default function ComingSoonState({ featureName }: ComingSoonStateProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4 fade-in font-sans">
      
      {/* Visual Animation Container */}
      <div className="relative mb-8 group">
        
        {/* Animated Background Blobs */}
        <div className="absolute inset-0 bg-indigo-500/20 rounded-full blur-3xl scale-150 animate-pulse" style={{ animationDuration: '3s' }} />
        <div className="absolute -inset-4 bg-purple-500/10 rounded-full blur-xl scale-110 animate-pulse" style={{ animationDelay: '1s', animationDuration: '4s' }} />

        {/* Central Graphic */}
        <div className="relative z-10 w-32 h-32 md:w-40 md:h-40 bg-linear-to-br from-indigo-500 to-purple-600 rounded-[2.5rem] shadow-2xl flex items-center justify-center border-4 border-white dark:border-(--card) transform -rotate-3 group-hover:rotate-3 transition-transform duration-500">
          <Rocket className="w-16 h-16 md:w-20 md:h-20 text-white drop-shadow-lg" />
          
          {/* Floating Accents */}
          <div className="absolute -top-4 -right-4 w-12 h-12 bg-white rounded-xl shadow-lg flex items-center justify-center transform rotate-12 animate-bounce" style={{ animationDuration: '3s' }}>
            <Sparkles className="w-6 h-6 text-indigo-500" />
          </div>
          <div className="absolute -bottom-3 -left-3 w-10 h-10 bg-purple-100 rounded-xl shadow-lg flex items-center justify-center transform -rotate-12 animate-bounce" style={{ animationDuration: '2.5s', animationDelay: '0.5s' }}>
            <Bell className="w-5 h-5 text-purple-600" />
          </div>
        </div>
      </div>

      <div className="max-w-md slide-up" style={{ animationDelay: '100ms' }}>
        <div className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 bg-indigo-500/10 px-3 py-1.5 rounded-lg border border-indigo-500/20 mb-4 uppercase tracking-wider">
          <Rocket className="w-3.5 h-3.5" /> Coming Soon
        </div>
        
        <h1 className="text-3xl md:text-4xl font-black tracking-tight text-(--fg) mb-3">
          {featureName} is on the way!
        </h1>
        
        <p className="text-(--muted-fg) leading-relaxed mb-8">
          We&apos;re building something amazing. This feature is currently in development and will be available soon. Stay tuned for updates!
        </p>

        <div className="flex items-center justify-center gap-4 flex-wrap">
          <Link 
            href="/dashboard"
            className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-(--primary) text-white font-bold hover:scale-105 active:scale-95 transition-all shadow-lg hover:shadow-(--primary)/30 btn-press"
          >
            <ArrowLeft className="w-5 h-5" /> Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
