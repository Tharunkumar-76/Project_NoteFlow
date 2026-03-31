'use client';

import { useState, useEffect, useRef } from 'react';
import { Radio, Users, FileText, MessageCircleQuestion, CheckCircle2, Zap, Timer, Eye } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';

const ACTION_COLORS: Record<string, { bg: string; text: string; label: string; icon: any }> = {
  VIEW_NOTE: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Viewed Note', icon: Eye },
  WATCH_VIDEO: { bg: 'bg-purple-100', text: 'text-purple-700', label: 'Watched Video', icon: Eye },
  ASK_DOUBT: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Asked Doubt', icon: MessageCircleQuestion },
  ANSWER_DOUBT: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Answered Doubt', icon: CheckCircle2 },
  TAKE_QUIZ: { bg: 'bg-pink-100', text: 'text-pink-700', label: 'Took Quiz', icon: Zap },
  POMODORO: { bg: 'bg-orange-100', text: 'text-orange-700', label: 'Pomodoro Session', icon: Timer },
};

const FILTERS = [
  { key: 'ALL', label: 'All Activity' },
  { key: 'VIEW_NOTE', label: 'Notes' },
  { key: 'WATCH_VIDEO', label: 'Videos' },
  { key: 'ASK_DOUBT', label: 'Questions' },
  { key: 'ANSWER_DOUBT', label: 'Answers' },
  { key: 'POMODORO', label: 'Pomodoro' },
];

export default function PlatformPulsePage() {
  const [feed, setFeed] = useState<any[]>([]);
  const [stats, setStats] = useState({ activeToday: 0, contentToday: 0, answersToday: 0, doubtsToday: 0 });
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [newEntries, setNewEntries] = useState<Set<number>>(new Set());
  const prevIdsRef = useRef<Set<number>>(new Set());

  const fetchPulse = async () => {
    try {
      const res = await fetch(`/api/admin/pulse?filter=${filter}`);
      if (!res.ok) return;
      const data = await res.json();

      // Track new entries for animation
      const currentIds = new Set<number>(data.feed.map((f: any) => f.id));
      const newIds = new Set<number>();
      currentIds.forEach(id => {
        if (!prevIdsRef.current.has(id)) newIds.add(id);
      });
      prevIdsRef.current = currentIds;
      if (newIds.size > 0 && !loading) {
        setNewEntries(newIds);
        setTimeout(() => setNewEntries(new Set()), 1000);
      }

      setFeed(data.feed);
      setStats(data.stats);
    } catch (err) {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchPulse();
    const interval = setInterval(fetchPulse, 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const statCards = [
    { label: 'Active Users Today', value: stats.activeToday, icon: Users, color: 'text-blue-500', bg: 'bg-blue-50', border: 'border-blue-200' },
    { label: 'Notes Viewed', value: stats.contentToday, icon: FileText, color: 'text-purple-500', bg: 'bg-purple-50', border: 'border-purple-200' },
    { label: 'Doubts Asked', value: stats.doubtsToday, icon: MessageCircleQuestion, color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-200' },
    { label: 'Doubts Answered', value: stats.answersToday, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  ];

  return (
    <div className="fade-in max-w-6xl space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
            <Radio className="w-8 h-8 text-rose-500" />
            Platform Pulse
          </h1>
          <p className="text-(--muted-fg)">Live command center — every action on the platform, as it happens.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 text-xs font-bold uppercase tracking-wider">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          Live — Refreshing every 5s
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(card => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`p-4 rounded-2xl border ${card.border} ${card.bg} flex items-center gap-3`}>
              <div className={`p-2 rounded-xl ${card.bg}`}>
                <Icon className={`w-5 h-5 ${card.color}`} />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-800">{card.value}</p>
                <p className="text-xs font-semibold text-slate-500">{card.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
              filter === f.key
                ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Feed */}
      {loading ? (
        <div className="space-y-3">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="p-4 rounded-xl bg-slate-50 border border-slate-100 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : feed.length === 0 ? (
        <div className="glass-card p-12 text-center border-dashed rounded-3xl">
          <Radio className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700">No activity yet</h3>
          <p className="text-slate-500 mt-1">Activity will appear here as users interact with the platform.</p>
        </div>
      ) : (
        <div className="glass-card p-0 overflow-hidden border border-slate-200 rounded-3xl">
          <div className="divide-y divide-slate-100">
            {feed.map((entry: any) => {
              const action = ACTION_COLORS[entry.action_type] || { bg: 'bg-slate-100', text: 'text-slate-600', label: entry.action_type, icon: Zap };
              const ActionIcon = action.icon;
              const isNew = newEntries.has(entry.id);
              return (
                <div
                  key={entry.id}
                  className={`p-4 flex items-center gap-4 hover:bg-slate-50/80 transition-all ${isNew ? 'animate-in fade-in slide-in-from-top-2 bg-emerald-50/50' : ''}`}
                >
                  <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm">
                    {entry.users?.name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">
                      <span className="font-bold text-slate-800">{entry.users?.name || 'Unknown'}</span>
                      <span className="text-slate-400 mx-1.5">·</span>
                      <span className="text-xs text-slate-400 uppercase font-bold">{entry.users?.role}</span>
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold ${action.bg} ${action.text}`}>
                        <ActionIcon className="w-3 h-3" />
                        {action.label}
                      </span>
                      {entry.duration_seconds > 0 && (
                        <span className="text-xs text-slate-400 font-mono">{entry.duration_seconds}s</span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-slate-400 font-medium whitespace-nowrap">
                    {entry.created_at ? formatRelativeTime(entry.created_at) : '—'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
