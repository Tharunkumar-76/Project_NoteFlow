'use client';

import { BookOpen, BrainCircuit, CalendarClock, MessageSquare, ShieldCheck, Zap } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const features = [
  {
    title: "Extensive Library",
    description: "Access a vast collection of previous year question papers, lecture notes, and syllabus materials categorized by course.",
    icon: BookOpen,
    color: "text-purple-600",
    bg: "bg-purple-100/50",
    border: "group-hover:border-purple-200",
  },
  {
    title: "Knowledge Hub",
    description: "Access a university-wide repository of verified notes and study guides contributed by your peers and seniors.",
    icon: BookOpen,
    color: "text-blue-600",
    bg: "bg-blue-100/50",
    border: "group-hover:border-blue-200",
  },
  {
    title: "Smart Planner",
    description: "Stay ahead of deadlines. Auto-sync your university academic calendar with personalized study schedules and revision reminders.",
    icon: CalendarClock,
    color: "text-emerald-600",
    bg: "bg-emerald-100/50",
    border: "group-hover:border-emerald-200",
  },
  {
    title: "Collaborative Learning",
    description: "Discuss doubts directly on documents in real-time. Annotate, highlight, and learn together with your classmates.",
    icon: MessageSquare,
    color: "text-orange-600",
    bg: "bg-orange-100/50",
    border: "group-hover:border-orange-200",
  },
];

export default function Features() {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <section id="features" className="w-full py-24 bg-zinc-50/50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-zinc-900 mb-4">
            Everything you need for academic excellence
          </h2>
          <p className="text-lg text-zinc-600">
            NoteFlow combines traditional note-sharing with powerful organizational tools to give you an undeniable advantage in your studies.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, idx) => (
            <div
              key={idx}
              className={cn(
                "group relative bg-white rounded-3xl p-8 border border-zinc-200 shadow-sm transition-all duration-300 glass-card",
                "hover:shadow-xl hover:-translate-y-2",
                feature.border
              )}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{
                perspective: "1000px",
                transformStyle: "preserve-3d",
              }}
            >
              <div 
                className={cn(
                  "w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-transform duration-300",
                  feature.bg,
                  feature.color,
                  hoveredIdx === idx ? "scale-110" : "scale-100"
                )}
              >
                <feature.icon className="w-7 h-7" />
              </div>
              
              <h3 className="text-xl font-bold text-zinc-900 mb-3">{feature.title}</h3>
              <p className="text-zinc-600 text-sm leading-relaxed">{feature.description}</p>
              
              {/* Optional interactive glow */}
              <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                   style={{
                     boxShadow: `inset 0 0 0 1px currentColor`,
                     color: "rgba(99, 102, 241, 0.1)"
                   }}
              />
            </div>
          ))}
        </div>

        {/* Info banners */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
           <div className="flex items-center gap-4 p-6 bg-blue-50/80 rounded-2xl border border-blue-100">
             <div className="bg-blue-100 p-3 rounded-full"><ShieldCheck className="w-6 h-6 text-blue-600" /></div>
             <div>
               <h4 className="font-semibold text-zinc-900">Verified by Faculty</h4>
               <p className="text-sm text-zinc-600 mt-1">Key resources are verified by university professors for accuracy.</p>
             </div>
           </div>
           <div className="flex items-center gap-4 p-6 bg-purple-50/80 rounded-2xl border border-purple-100">
             <div className="bg-purple-100 p-3 rounded-full"><Zap className="w-6 h-6 text-purple-600" /></div>
             <div>
               <h4 className="font-semibold text-zinc-900">Lightning Fast Search</h4>
               <p className="text-sm text-zinc-600 mt-1">Our powerful search lets you find the exact notes and papers you need within thousands of pages instantly.</p>
             </div>
           </div>
        </div>
      </div>
    </section>
  );
}
