import React from 'react';

export default function SkeletonEventCard() {
  return (
    <div className="bg-white rounded-4xl border border-slate-200 overflow-hidden flex flex-col h-full shadow-lg animate-pulse w-full max-w-sm mx-auto">
      {/* Banner Skeleton */}
      <div className="h-56 w-full bg-slate-200 shrink-0 relative">
        <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between">
           <div className="w-10 h-10 rounded-full bg-slate-300 border-2 border-white" />
           <div className="w-20 h-6 rounded-full bg-slate-300 border border-slate-200" />
        </div>
      </div>
      
      {/* Content Skeleton */}
      <div className="p-6 pb-4 flex flex-col grow relative z-0">
        <div className="h-8 w-3/4 bg-slate-200 rounded-xl mb-4" />
        <div className="h-4 w-full bg-slate-100 rounded-lg mb-2" />
        <div className="h-4 w-5/6 bg-slate-100 rounded-lg mb-8" />
        
        {/* Info Grid Skeleton */}
        <div className="space-y-4 mb-6 mt-auto">
          <div className="h-5 w-2/3 bg-slate-200 rounded-lg" />
          <div className="h-5 w-1/2 bg-slate-200 rounded-lg" />
        </div>
        
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <div className="h-4 w-24 bg-slate-200 rounded-lg" />
            <div className="flex gap-2">
                <div className="w-8 h-8 rounded-full bg-slate-200" />
            </div>
        </div>
      </div>
    </div>
  );
}
