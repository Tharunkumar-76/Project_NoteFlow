'use client';

import { Sparkles } from 'lucide-react';

const topics = [
  "#TechsevaHackathon", "#CampusToCorporate", "#SRASS2026", "#Placements", "#ReactJS", 
  "#NextJS", "#CloudComputing", "#Algorithms", "#DBMS", "#Zweikern", 
  "#IoT", "#ArtificialIntelligence", "#BigData"
];

export default function TrendingTopics() {
  return (
    <section className="w-full py-20 bg-zinc-900 border-t border-zinc-200 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-10">
        <h2 className="text-2xl md:text-3xl font-bold text-white flex items-center justify-center gap-2">
          <Sparkles className="w-6 h-6 text-yellow-400" /> 
          Trending at Vel Tech
        </h2>
        <p className="text-zinc-400 mt-2">Discover what other students are studying right now.</p>
      </div>

      <div className="relative flex overflow-x-hidden group">
        <div className="animate-[shimmerSweep_30s_linear_infinite] flex whitespace-nowrap min-w-full justify-around gap-4 px-4 py-4 group-hover:[animation-play-state:paused]">
          {topics.map((topic, i) => (
            <span key={topic + i} className="inline-block px-6 py-3 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 font-medium text-lg hover:bg-(--primary) hover:border-(--primary) hover:text-white transition-all cursor-pointer shadow-sm mx-2">
              {topic}
            </span>
          ))}
          {topics.map((topic, i) => (
            <span key={topic + i + 'copy'} className="inline-block px-6 py-3 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 font-medium text-lg hover:bg-(--primary) hover:border-(--primary) hover:text-white transition-all cursor-pointer shadow-sm mx-2">
              {topic}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
