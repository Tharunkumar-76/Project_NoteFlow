'use client';

import { UploadCloud, Sparkles, GraduationCap } from 'lucide-react';

const steps = [
  {
    id: 1,
    title: 'Upload & Share',
    description: 'Upload your class notes or previous year question papers. Our system instantly categorizes them by subject and semester.',
    icon: UploadCloud,
    color: 'bg-blue-100 text-blue-600',
  },
  {
    id: 2,
    title: 'Organize & Review',
    description: 'Access categorized notes, previous year papers, and verified study materials specifically tailored for your courses.',
    icon: Sparkles,
    color: 'bg-purple-100 text-purple-600',
  },
  {
    id: 3,
    title: 'Collaborate & Learn',
    description: 'Discuss concepts with peers, ask questions, and master your subjects together in our dedicated student community.',
    icon: GraduationCap,
    color: 'bg-emerald-100 text-emerald-600',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="w-full py-24 bg-zinc-50 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-zinc-900">How NoteFlow Works</h2>
          <p className="text-zinc-500 mt-4 text-lg">From raw notes to academic mastery in three simple steps.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-12 relative">
          {/* Connecting line for desktop */}
          <div className="hidden md:block absolute top-[44px] left-[15%] right-[15%] h-0.5 bg-zinc-200 z-0">
             <div className="h-full bg-(--primary) origin-left scale-x-0 transition-transform duration-1000 delay-300" style={{ transform: 'scaleX(1)' }}></div>
          </div>

          {steps.map((step, idx) => (
            <div key={step.id} className="relative z-10 flex flex-col items-center text-center group">
              <div className={`w-24 h-24 rounded-full flex items-center justify-center bg-white shadow-md border-4 border-white mb-6 transition-transform duration-300 group-hover:scale-110 ${step.color}`}>
                <step.icon className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-bold text-zinc-900 mb-3 block">Step {step.id}: {step.title}</h3>
              <p className="text-zinc-600 leading-relaxed max-w-sm">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
