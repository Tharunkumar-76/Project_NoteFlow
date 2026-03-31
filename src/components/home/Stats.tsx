'use client';

import { Users, FileText, CheckCircle, GraduationCap } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';

const stats = [
  { label: 'Active Students', value: 14000, suffix: '+', icon: Users, color: 'text-blue-600' },
  { label: 'International MoUs', value: 70, suffix: '+', icon: FileText, color: 'text-purple-600' },
  { label: 'Highest Package', value: 47, suffix: ' LPA', icon: CheckCircle, color: 'text-emerald-600' },
  { label: 'Academic Programs', value: 83, suffix: '+', icon: GraduationCap, color: 'text-orange-600' },
];

function Counter({ end, duration = 2000 }: { end: number, duration?: number }) {
  const [count, setCount] = useState(0);
  const countRef = useRef(0);
  const [isVisible, setIsVisible] = useState(false);
  const domRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setIsVisible(true);
    }, { threshold: 0.1 });
    
    if (domRef.current) observer.observe(domRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    
    let startTime: number;
    const animate = (time: number) => {
      if (!startTime) startTime = time;
      const progress = Math.min((time - startTime) / duration, 1);
      // easeOutExpo
      const easing = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = Math.floor(end * easing);
      
      if (current !== countRef.current) {
        countRef.current = current;
        setCount(current);
      }
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setCount(end);
      }
    };
    
    requestAnimationFrame(animate);
  }, [end, duration, isVisible]);

  return <span ref={domRef} className="font-bold">{count.toLocaleString()}</span>;
}

export default function StatsCounter() {
  return (
    <section className="w-full py-20 bg-white border-y border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-zinc-900">Empowering Vel Tech Together</h2>
          <p className="text-zinc-500 mt-2">Join thousands of students building a unified knowledgebase.</p>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, idx) => (
            <div key={idx} className="flex flex-col items-center text-center p-6 rounded-2xl glass-card hover:bg-zinc-50 transition-colors">
              <div className={`p-4 rounded-full bg-zinc-100 mb-4 ${stat.color}`}>
                <stat.icon className="w-8 h-8" />
              </div>
              <div className="text-4xl md:text-5xl font-extrabold text-zinc-900 tracking-tight flex items-center justify-center">
                <Counter end={stat.value} />
                <span className={stat.color}>{stat.suffix}</span>
              </div>
              <p className="text-sm font-medium text-zinc-500 mt-2">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
