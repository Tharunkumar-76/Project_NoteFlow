'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  GripHorizontal, Flame, Calendar as CalIcon, BookOpenCheck, 
  BarChart2, MessageCircleQuestion, CalendarDays, Bookmark, Sparkles,
  Clock, Award, Target, BookOpen, CheckCircle2, TrendingUp
} from 'lucide-react';
import { formatRelativeTime, pluralize } from '@/lib/utils';

// Shared Widget Container with Drag Handle
interface WidgetWrapperProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  colSpan?: number;
}

export function WidgetWrapper({ id, title, icon, children, colSpan = 1 }: WidgetWrapperProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
    opacity: isDragging ? 0.8 : 1,
  };

  // Use responsive class: on mobile always span 1, on md+ use colSpan
  const colSpanClass = colSpan === 2 ? 'md:col-span-2' : colSpan === 3 ? 'md:col-span-3' : '';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`glass-card flex flex-col rounded-2xl border border-(--border-color) bg-white/50 dark:bg-black/20 overflow-hidden shadow-sm hover:shadow-lg transition-shadow duration-300 ${colSpanClass} ${isDragging ? 'ring-2 ring-(--primary) shadow-2xl scale-105' : ''}`}
    >
      <div className="flex items-center justify-between p-4 border-b border-(--border-color)/50 bg-(--muted)/30 shrink-0">
        <h3 className="text-sm font-bold flex items-center gap-2">
          {icon}
          {title}
        </h3>
        <button
          {...attributes}
          {...listeners}
          className="p-1.5 rounded-lg hover:bg-(--border-color) text-(--muted-fg) cursor-grab active:cursor-grabbing transition-colors"
          title="Drag to reorder"
        >
          <GripHorizontal className="w-4 h-4" />
        </button>
      </div>
      <div className="p-5 flex-1 flex flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}

// 1. Streak Widget
export function StreakWidget({ data }: { data: any }) {
  const current = data?.current_streak || 0;
  return (
    <div className="flex flex-col items-center justify-center h-full text-center group relative">
      <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-3 transition-all duration-500 
        ${current > 0 ? 'bg-orange-500/20 shadow-[0_0_15px_rgba(249,115,22,0.4)] group-hover:scale-110' : 'bg-orange-500/10'}`}>
        <Flame className={`w-8 h-8 transition-all duration-500 ${current > 0 ? 'text-orange-500 animate-pulse' : 'text-(--muted-fg)'}`} />
      </div>
      <h4 className="text-3xl font-extrabold tracking-tight mb-1">{current} Days</h4>
      <p className="text-xs text-(--muted-fg) font-semibold uppercase tracking-wider">Current Streak</p>
      
      {current === 0 && (
        <p className="text-[10px] text-(--muted-fg)/70 mt-2 max-w-[180px] leading-relaxed">Complete a focus session or review to start your streak!</p>
      )}
      
      {current === 1 && (
        <span className="absolute bottom-2 text-[10px] font-bold text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full animate-bounce shadow-sm">
          Streak Started! 🔥
        </span>
      )}
    </div>
  );
}

// 2. Today's Plan Widget
export function PlanWidget({ data }: { data: any[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <CalIcon className="w-8 h-8 mb-3 opacity-20" />
        <Link href="/planner" className="inline-flex items-center justify-center gap-2 bg-(--primary) text-white hover:bg-blue-600 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow-md active:scale-95">
          + Plan a Study Block
        </Link>
      </div>
    );
  }
  return (
    <div className="space-y-3 overflow-y-auto custom-scrollbar pr-1 h-full">
      {data.slice(0, 4).map((plan: any) => (
        <div key={plan.id} className="flex flex-col gap-1 p-3 rounded-xl bg-(--muted)/30 border border-(--border-color)">
          <div className="flex justify-between items-start">
            {plan.subject_name ? (
              <span className="text-[10px] font-bold uppercase" style={{ color: plan.subject_color || '#6366f1' }}>{plan.subject_name}</span>
            ) : (
              <span className="text-[10px] font-bold uppercase text-(--muted-fg)/50">Study Block</span>
            )}
            <span className="text-[10px] font-bold text-(--muted-fg)">
              {typeof plan.start_time === 'string' ? plan.start_time.substring(0,5) : '00:00'} - 
              {typeof plan.end_time === 'string' ? plan.end_time.substring(0,5) : '00:00'}
            </span>
          </div>
          <p className="text-sm font-bold truncate">{plan.label || 'Study Session'}</p>
        </div>
      ))}
      <Link href="/planner" className="block text-center text-xs font-bold text-(--primary) py-2 hover:bg-(--primary)/5 rounded-lg transition-colors">View Full Schedule &rarr;</Link>
    </div>
  );
}

// 3. Revision Widget
// ─────────────────────────────────────────────────────────────────────────────
// SINGLE SOURCE OF TRUTH: The empty/non-empty state is derived *only* from
// the `data` array passed in (which comes from `revisionDue` in the dashboard
// API response). The widget title count uses data.length — the same variable
// that drives the empty state check. There is NO separate counter to drift out
// of sync (that was the "Runway Crash" bug).
// ─────────────────────────────────────────────────────────────────────────────
export function RevisionWidget({ data }: { data: any[] }) {
  const count = data?.length ?? 0;

  if (count === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center gap-4">
        {/* Zero-State: never a dead end — always a springboard */}
        <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center">
          <BookOpenCheck className="w-7 h-7 text-emerald-500" />
        </div>
        <div>
          <p className="text-sm font-bold text-(--fg) mb-1">You&apos;re all caught up!</p>
          <p className="text-xs text-(--muted-fg)">Great job staying on top of your studies.</p>
        </div>
        {/* Actionable CTA — keeps users in the loop */}
        <Link
          href="/revision"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-(--primary) text-white text-xs font-bold hover:opacity-90 transition-all shadow-sm hover:shadow-md active:scale-95"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Explore Review Session
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-2 overflow-y-auto custom-scrollbar pr-1 h-full">
      {/* Inline count badge — same array length, no separate state */}
      <p className="text-[10px] font-bold uppercase tracking-wider text-orange-500 mb-1">
        {pluralize(count, 'topic', 'topics')} due today
      </p>
      {data.map((rev: any) => (
        <Link key={rev.id} href="/revision" className="flex items-center justify-between p-3 rounded-xl hover:bg-(--muted) border border-transparent hover:border-(--border-color) transition-all group">
          <div className="w-[85%]">
            <p className="text-sm font-bold truncate group-hover:text-(--primary) transition-colors">{rev.topic_name}</p>
            <p className="text-[10px] font-semibold text-(--muted-fg) uppercase mt-0.5">{rev.subject_name}</p>
          </div>
          <div className={`w-2 h-2 rounded-full ${(rev.revision_count ?? 0) === 0 ? 'bg-red-500' : (rev.revision_count ?? 0) <= 2 ? 'bg-orange-500' : 'bg-emerald-500'}`} />
        </Link>
      ))}
    </div>
  );
}

// 4. Polls Widget
export function PollsWidget({ data }: { data: any[] }) {
  if (!data || data.length === 0) return <div className="text-center text-(--muted-fg) text-sm py-4">No active polls.</div>;
  return (
    <div className="space-y-3">
      {data.map((p: any) => (
        <Link href="/hub" key={p.id} className="block p-3 rounded-xl border border-(--border-color) bg-(--muted)/20 hover:border-indigo-500/30 transition-all">
          <p className="text-xs font-semibold mb-2 line-clamp-2">{p.question}</p>
          <div className="flex items-center justify-between text-[10px] font-bold text-(--muted-fg)">
            <span>{p.author_name}</span>
            <span className="px-1.5 py-0.5 rounded bg-(--muted)">{p.total_votes} votes</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

// 5. Recent Doubts Widget
export function DoubtsWidget({ data }: { data: any[] }) {
  if (!data || data.length === 0) return <div className="text-center text-(--muted-fg) text-sm py-4">No recent doubts.</div>;
  return (
    <div className="space-y-3">
      {data.map((d: any) => (
        <Link href="/hub" key={d.id} className="block p-3 rounded-xl border border-(--border-color) bg-(--muted)/20 hover:border-rose-500/30 transition-all">
          <p className="text-xs font-semibold mb-1 line-clamp-1">{d.title}</p>
          <p className="text-[10px] text-(--muted-fg)">{d.subject_name} • {formatRelativeTime(d.created_at)}</p>
        </Link>
      ))}
    </div>
  );
}

// 6. Upcoming Events Widget
export function EventsWidget({ data }: { data: any[] }) {
  if (!data || data.length === 0) return <div className="text-center text-(--muted-fg) text-sm py-4">No upcoming events.</div>;
  return (
    <div className="space-y-3">
      {data.map((e: any) => (
        <Link href="/events" key={e.id} className="flex gap-3 p-2 rounded-xl border border-transparent hover:border-(--border-color) hover:bg-(--muted)/50 transition-all group">
          {e.cover_image ? (
             <img src={e.cover_image} alt="" className="w-12 h-12 rounded-lg object-cover" />
          ) : (
             <div className="w-12 h-12 rounded-lg bg-indigo-100 shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold truncate group-hover:text-(--primary)">{e.title}</p>
            <p className="text-[10px] font-semibold text-(--muted-fg) mt-0.5">
              {e.start_time ? new Date(e.start_time).toLocaleDateString() : 'TBD'}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}

// 7. Recent Bookmarks
export function BookmarksWidget({ data }: { data: any[] }) {
  if (!data || data.length === 0) return <div className="text-center text-(--muted-fg) text-sm py-4">No bookmarks yet.</div>;
  return (
    <div className="space-y-2">
      {data.map((b: any) => (
        <Link href={b.link} key={b.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-(--muted)/50 transition-colors">
          <div className="w-8 h-8 rounded-lg bg-(--primary)/10 text-(--primary) flex items-center justify-center shrink-0">
            <Bookmark className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold truncate">{b.title}</p>
            <p className="text-[10px] text-(--muted-fg)">{b.item_type}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

// 8. Study Stats Widget
export function StudyStatsWidget({ data }: { data: any }) {
  if (!data) return null;
  
  const formatHour = (h: number | null) => {
    if (h === null) return '—';
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:00 ${ampm}`;
  };

  return (
    <div className="flex flex-col h-full justify-center space-y-4 px-2 hover:scale-[1.02] transition-transform">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-500">
          <Clock className="w-5 h-5" />
        </div>
        <div>
          <p className="text-[10px] font-bold text-(--muted-fg) uppercase tracking-wider">Weekly Study</p>
          <p className="text-xl font-black text-(--fg)">{data.weekly_hours} <span className="text-xs text-(--muted-fg) font-semibold">hrs</span></p>
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500">
          <Award className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold text-(--muted-fg) uppercase tracking-wider">Favorite Subject</p>
          <p className="text-sm font-black text-(--fg) truncate">{data.favorite_subject}</p>
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-500">
          <TrendingUp className="w-5 h-5" />
        </div>
        <div>
          <p className="text-[10px] font-bold text-(--muted-fg) uppercase tracking-wider">Peak Focus Time</p>
          <p className="text-sm font-black text-(--fg)">{formatHour(data.peak_hour)}</p>
        </div>
      </div>
    </div>
  );
}

// 9. Course Progress Widget
export function CourseProgressWidget({ data }: { data: any[] }) {
  if (!data || data.length === 0) return <div className="text-center text-(--muted-fg) text-sm py-4">No enrolled courses.</div>;
  return (
    <div className="space-y-4 overflow-y-auto custom-scrollbar pr-1 h-full pt-1">
      {data.map((c: any) => (
        <div key={c.subject_id} className="group">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-sm font-bold flex items-center gap-2 truncate pr-2 group-hover:text-(--primary) transition-colors">
              <BookOpen className="w-3.5 h-3.5 text-(--muted-fg) group-hover:text-(--primary)" />
              {c.subject_name}
            </span>
            <span className="text-[10px] font-black text-(--fg) bg-(--muted) px-1.5 py-0.5 rounded-md shrink-0">{c.progress_percentage}%</span>
          </div>
          <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-(--border-color)/50 shadow-inner">
            <div 
              className="h-full rounded-full transition-all duration-1000 ease-out bg-indigo-500" 
              style={{ width: `${Math.max(c.progress_percentage, 2)}%` }} 
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// 10. Goals Tracker Widget
export function GoalsTrackerWidget({ data }: { data: any[] }) {
  if (!data || data.length === 0) return <div className="text-center text-(--muted-fg) text-sm py-4">No active goals.</div>;
  return (
    <div className="grid grid-cols-2 gap-3 h-full overflow-y-auto custom-scrollbar pb-2">
      {data.map((g: any) => {
        const pct = g.is_completed ? 100 : 0; 
        const radius = 24;
        const circ = 2 * Math.PI * radius;
        const offset = circ * (1 - pct / 100);
        
        return (
          <div key={g.id} className="relative flex flex-col items-center p-3 rounded-2xl bg-(--muted)/20 border border-(--border-color) hover:bg-(--muted)/40 transition-colors text-center">
            <div className="relative w-16 h-16 mb-2">
              <svg width="64" height="64" viewBox="0 0 64 64" className="-rotate-90">
                <circle cx="32" cy="32" r={radius} fill="none" stroke="var(--border-color)" strokeWidth="4" />
                <circle 
                  cx="32" cy="32" r={radius} fill="none" 
                  stroke={g.is_completed ? '#10b981' : 'var(--primary)'} strokeWidth="4" strokeLinecap="round"
                  strokeDasharray={circ} 
                  strokeDashoffset={offset}
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                {g.is_completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                ) : (
                  <span className="text-xs font-black">{pct}%</span>
                )}
              </div>
            </div>
            <p className="text-[10px] leading-tight font-bold line-clamp-2" title={g.title}>{g.title}</p>
          </div>
        );
      })}
    </div>
  );
}
