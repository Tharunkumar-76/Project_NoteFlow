'use client';

import Link from 'next/link';
import { Home, Search, HelpCircle } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-(--bg) flex flex-col items-center justify-center p-4 overflow-hidden relative font-sans">
      {/* Background decorations */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-(--primary) opacity-5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-purple-500 opacity-5 rounded-full blur-[100px] pointer-events-none" />

      {/* Main Content */}
      <div className="relative z-10 text-center max-w-2xl mx-auto flex flex-col items-center slide-up">
        {/* Animated Error Code */}
        <div className="relative">
          <div className="text-[12rem] md:text-[18rem] font-black text-(--primary) opacity-10 leading-none select-none tracking-tighter">
            404
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <h1 className="text-4xl md:text-6xl font-extrabold text-(--fg) tracking-tight">
              Page Not Found
            </h1>
          </div>
        </div>

        <p className="text-(--muted-fg) text-lg md:text-xl font-medium mt-6 mb-10 max-w-lg leading-relaxed">
          Looks like you've wandered into uncharted territory. The page or search you're looking for doesn't exist.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center">
          <Link 
            href="/dashboard" 
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-(--primary) text-white font-bold text-lg hover:shadow-lg hover:shadow-(--primary)/30 hover:scale-105 active:scale-95 transition-all"
          >
            <Home className="w-5 h-5" /> Back to Home
          </Link>
          <button 
            onClick={() => window.history.back()}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-white dark:bg-(--glass-bg) border border-(--border-color) text-(--fg) font-bold text-lg hover:bg-(--muted) hover:scale-105 active:scale-95 transition-all shadow-sm"
          >
            <Search className="w-5 h-5 text-(--muted-fg)" /> Go Back
          </button>
        </div>

        {/* Floating Help Circle */}
        <div className="mt-16 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-(--muted)/50 border border-(--border-color) text-sm font-medium text-(--muted-fg) backdrop-blur-md">
          <HelpCircle className="w-4 h-4" /> Need help? Contact campus support.
        </div>
      </div>
    </div>
  );
}
