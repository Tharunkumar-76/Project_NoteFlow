'use client';

import { useState, useEffect, useMemo } from 'react';
import { 
  BarChart as BarChartIcon, TrendingUp, Clock, BookOpen, 
  Activity, Flame, Award, Loader2, Target, Zap, CalendarDays, Brain, Star,
  Sparkles, Coffee, Battery, CheckCircle2, AlertTriangle, Compass, BrainCircuit,
  UploadCloud, CheckSquare, Bookmark, Users
} from 'lucide-react';

interface OverviewStats {
  study_hours: string;
  study_hours_change: number;
  items_viewed: number;
  items_viewed_change: number;
  upload_trends: number;
  upload_trends_change: number;
  revision_completion: number;
  revision_completion_change: number;
  bookmarks_count: number;
  bookmarks_change: number;
}

interface ChartDay {
  label: string;
  date: string;
  count: number;
  focus_minutes: number;
  revisions?: number;
}

interface Insights {
  most_active_day: string | null;
  peak_hour: number | null;
  total_activities: number;
  total_hours: string;
  active_days: number;
}

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [heatmap, setHeatmap] = useState<any[]>([]);
  const [chart, setChart] = useState<ChartDay[]>([]);
  const [streak, setStreak] = useState(0);
  const [insights, setInsights] = useState<Insights | null>(null);
  
  // New Feature States
  const [features, setFeatures] = useState<any>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [oRes, sRes, hRes, wRes, fRes] = await Promise.all([
          fetch('/api/analytics/overview'),
          fetch('/api/analytics/subjects'),
          fetch('/api/analytics/streaks'),
          fetch('/api/analytics/weekly'),
          fetch('/api/analytics/features'),
        ]);
        if (oRes.ok) setOverview(await oRes.json());
        if (sRes.ok) {
          const { subjects } = await sRes.json();
          setSubjects(subjects || []);
        }
        if (hRes.ok) {
          const { heatmap } = await hRes.json();
          setHeatmap(heatmap || []);
        }
        if (wRes.ok) {
          const data = await wRes.json();
          setChart(data.chart || []);
          setStreak(data.streak || 0);
          setInsights(data.insights || null);
        }
        if (fRes.ok) {
          setFeatures(await fRes.json());
        }
      } catch (e) {
        console.error("Failed to load analytics");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const maxChartVal = useMemo(() => Math.max(...chart.map(d => d.count), 1), [chart]);
  const maxFocus = useMemo(() => Math.max(...chart.map(d => d.focus_minutes), 1), [chart]);
  const maxRevisions = useMemo(() => Math.max(...chart.map(d => d.revisions || 0), 1), [chart]);
  const totalWeekActivities = useMemo(() => chart.reduce((s, d) => s + d.count, 0), [chart]);

  const formatHour = (h: number | null) => {
    if (h === null) return '—';
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:00 ${ampm}`;
  };

  // SVG Donut for streak
  const streakRadius = 40;
  const streakCircumference = 2 * Math.PI * streakRadius;
  const streakGoal = 7; // days
  const streakProgress = Math.min(streak / streakGoal, 1);
  const streakDashoffset = streakCircumference * (1 - streakProgress);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-(--primary)" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10 max-w-7xl mx-auto fade-in">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-3xl bg-(--primary) text-white p-8 md:p-12 shadow-xl shadow-(--primary)/20 flex flex-col md:flex-row items-center justify-between gap-8 slide-up">
        <div className="absolute inset-0 bg-black/10 z-0"></div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/4"></div>
        
        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Progress Tracker</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight drop-shadow-sm">
            Your Study Analytics
          </h1>
          <p className="text-white/80 text-lg md:text-xl font-medium max-w-xl leading-relaxed">
            Track performance, unlock deeper insights, and optimize your learning habits with detailed statistics.
          </p>
        </div>
      </div>

      {/* Row 1: Overview Cards + Streak Ring */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 slide-up" style={{ animationDelay: '100ms' }}>
        <div className="glass-card p-5 rounded-2xl border border-(--border-color) relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
            <Clock className="w-16 h-16" />
          </div>
          <p className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mb-2">Study Hrs (7d)</p>
          <p className="text-3xl font-black text-(--fg)">{overview?.study_hours || '0.0'}</p>
          <div className={`text-xs font-bold mt-2 flex items-center gap-1 ${overview && overview.study_hours_change >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            <TrendingUp className={`w-3.5 h-3.5 ${overview && overview.study_hours_change < 0 ? 'rotate-180' : ''}`} />
            {overview && overview.study_hours_change >= 0 ? '+' : ''}{overview?.study_hours_change?.toFixed(1) || '0.0'}
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-(--border-color) relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
            <UploadCloud className="w-16 h-16" />
          </div>
          <p className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mb-2">Uploads (7d)</p>
          <p className="text-3xl font-black text-(--fg)">{overview?.upload_trends || 0}</p>
          <div className={`text-xs font-bold mt-2 flex items-center gap-1 ${overview && (overview.upload_trends_change ?? 0) >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            <TrendingUp className={`w-3.5 h-3.5 ${overview && (overview.upload_trends_change ?? 0) < 0 ? 'rotate-180' : ''}`} />
            {overview && (overview.upload_trends_change ?? 0) >= 0 ? '+' : ''}{overview?.upload_trends_change || 0}
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-(--border-color) relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
            <CheckSquare className="w-16 h-16" />
          </div>
          <p className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mb-2">Revisions (7d)</p>
          <p className="text-3xl font-black text-(--fg)">{overview?.revision_completion || 0}%</p>
          <div className={`text-xs font-bold mt-2 flex items-center gap-1 ${overview && (overview.revision_completion_change ?? 0) >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            <TrendingUp className={`w-3.5 h-3.5 ${overview && (overview.revision_completion_change ?? 0) < 0 ? 'rotate-180' : ''}`} />
            {overview && (overview.revision_completion_change ?? 0) >= 0 ? '+' : ''}{overview?.revision_completion_change || 0}%
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-(--border-color) relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
            <Bookmark className="w-16 h-16" />
          </div>
          <p className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mb-2">Bookmarks (7d)</p>
          <p className="text-3xl font-black text-(--fg)">{overview?.bookmarks_count || 0}</p>
          <div className={`text-xs font-bold mt-2 flex items-center gap-1 ${overview && (overview.bookmarks_change ?? 0) >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            <TrendingUp className={`w-3.5 h-3.5 ${overview && (overview.bookmarks_change ?? 0) < 0 ? 'rotate-180' : ''}`} />
            {overview && (overview.bookmarks_change ?? 0) >= 0 ? '+' : ''}{overview?.bookmarks_change || 0}
          </div>
        </div>

        {/* Streak Ring */}
        <div className="glass-card p-2 rounded-2xl border border-(--border-color) relative overflow-hidden group flex flex-col items-center justify-center">
          <svg width="80" height="80" viewBox="0 0 100 100" className="mb-1">
            <defs>
              <linearGradient id="streakGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--primary)" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r={streakRadius} fill="none" stroke="var(--border-color)" strokeWidth="6" />
            <circle 
              cx="50" cy="50" r={streakRadius} fill="none" 
              stroke="url(#streakGradient)" strokeWidth="6" strokeLinecap="round"
              strokeDasharray={streakCircumference} 
              strokeDashoffset={streakDashoffset}
              transform="rotate(-90 50 50)"
              className="transition-all duration-1000"
              style={{ filter: 'drop-shadow(0 0 4px rgba(245, 158, 11, 0.4))' }}
            />
            <foreignObject x="30" y="30" width="40" height="40">
              <div className="w-full h-full flex flex-col items-center justify-center">
                <Flame className={`w-4 h-4 ${streak > 0 ? 'text-amber-500' : 'text-(--muted-fg)'} animate-pulse`} />
                <span className="text-lg font-black text-(--fg) leading-none mt-0.5">{streak}</span>
              </div>
            </foreignObject>
          </svg>
          <p className="text-[9px] font-bold text-(--muted-fg) uppercase tracking-wider text-center">Goal: {streakGoal}d</p>
        </div>

        {/* Lifetime Stats */}
        <div className="glass-card p-5 rounded-2xl border border-(--border-color) relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
            <Award className="w-16 h-16" />
          </div>
          <p className="text-[10px] font-bold text-(--muted-fg) uppercase tracking-wider mb-2">Lifetime (hrs)</p>
          <p className="text-2xl font-black text-(--fg)">{insights?.total_hours || '0'}</p>
          <div className="text-[10px] font-bold mt-2 flex items-center gap-1 text-(--primary)">
            <Star className="w-3.5 h-3.5" />
            {insights?.active_days || 0} active days
          </div>
        </div>
      </div>

      {/* Row 2: Weekly Bar Chart + Smart Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 slide-up" style={{ animationDelay: '200ms' }}>
        
        {/* Weekly Activity Bar Chart */}
        <div className="lg:col-span-8 glass-card p-6 rounded-2xl border border-(--border-color) flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold flex items-center gap-2 text-(--fg)">
              <BarChartIcon className="w-5 h-5 text-(--primary)" />
              Weekly Activity: Focus vs Revisions
            </h3>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-(--muted-fg)">
                <div className="w-3 h-3 rounded-sm bg-indigo-500" /> Focus
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-(--muted-fg)">
                <div className="w-3 h-3 rounded-sm bg-purple-500" /> Revisions
              </div>
            </div>
          </div>
          
          <div className="flex items-end gap-3 px-2" style={{ height: '192px' }}>
            {chart.map((day, i) => {
              const maxBarHeight = 160; // px
              const focusHeight = maxFocus > 0 ? Math.max((day.focus_minutes / maxFocus) * maxBarHeight, 6) : 6;
              const revHeight = maxRevisions > 0 ? Math.max(((day.revisions || 0) / maxRevisions) * maxBarHeight, 6) : 6;
              const isToday = i === chart.length - 1;
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center justify-end group relative" style={{ height: '100%' }}>
                  {/* Premium Hover Tooltip */}
                  <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none z-10 scale-95 group-hover:scale-100 flex flex-col items-center">
                    <div className="bg-slate-900 border border-slate-700 text-slate-100 text-[10px] font-bold px-3 py-2 rounded-lg shadow-xl shadow-black/20 flex flex-col items-center gap-0.5 whitespace-nowrap">
                      <span className="text-white/70 text-[9px] uppercase tracking-wider">{new Date(day.date).toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'})}</span>
                      <span className="text-indigo-400 flex items-center gap-1"><Clock className="w-3 h-3"/> {day.focus_minutes}m target</span>
                      <span className="text-purple-400 flex items-center gap-1"><BrainCircuit className="w-3 h-3"/> {day.revisions || 0} reviews</span>
                    </div>
                    {/* Tooltip Arrow */}
                    <div className="w-2 h-2 bg-slate-900 border-b border-r border-slate-700 rotate-45 -mt-1 shadow-sm"></div>
                  </div>
                  
                  <div className="flex items-end justify-center w-full gap-1">
                    {/* Focus Bar */}
                    <div 
                      className={`w-1/2 rounded-t-sm transition-all duration-700 ease-out ${isToday ? 'bg-linear-to-t from-indigo-600 to-indigo-400 shadow-[0_0_10px_rgba(99,102,241,0.5)]' : 'bg-linear-to-t from-indigo-300 to-indigo-200 dark:from-indigo-900 dark:to-indigo-800'}`}
                      style={{ height: `${focusHeight}px`, animationDelay: `${i * 80}ms` }}
                    />
                    {/* Revisions Bar */}
                    <div 
                      className={`w-1/2 rounded-t-sm transition-all duration-700 ease-out ${isToday ? 'bg-linear-to-t from-purple-600 to-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.5)]' : 'bg-linear-to-t from-purple-300 to-purple-200 dark:from-purple-900 dark:to-purple-800'}`}
                      style={{ height: `${revHeight}px`, animationDelay: `${i * 80 + 40}ms` }}
                    />
                  </div>
                  
                  <span className={`text-[11px] font-bold mt-2 ${isToday ? 'text-(--primary)' : 'text-(--muted-fg)'}`}>{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Smart Insights Panel */}
        <div className="lg:col-span-4 glass-card p-6 rounded-2xl border border-(--border-color)">
          <h3 className="text-lg font-bold flex items-center gap-2 mb-6 text-(--fg)">
            <Brain className="w-5 h-5 text-purple-500" />
            Smart Insights
          </h3>
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-purple-500/20 bg-purple-500/5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-purple-500 mb-1">Most Active Day</p>
              <p className="text-lg font-black text-(--fg)">{insights?.most_active_day || '—'}</p>
            </div>
            <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 mb-1">Peak Study Hour</p>
              <p className="text-lg font-black text-(--fg)">{formatHour(insights?.peak_hour ?? null)}</p>
            </div>
            <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-500 mb-1">Total Activities</p>
              <p className="text-lg font-black text-(--fg)">{insights?.total_activities || 0} <span className="text-sm font-semibold text-(--muted-fg)">all time</span></p>
            </div>
            <div className="p-3 rounded-xl bg-(--muted)/50 border border-(--border-color)">
              <p className="text-xs text-(--muted-fg) leading-relaxed">
                {insights?.most_active_day 
                  ? `You tend to study most on ${insights.most_active_day}s${insights.peak_hour !== null ? ` around ${formatHour(insights.peak_hour)}` : ''}. Keep it up!`
                  : 'Start studying to generate personalized insights about your learning patterns!'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Heatmap + Subject Focus */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 slide-up" style={{ animationDelay: '300ms' }}>
        
        {/* Activity Heatmap */}
        <div className="lg:col-span-7 glass-card p-6 rounded-2xl border border-(--border-color) overflow-hidden">
          <h3 className="text-lg font-bold flex items-center gap-2 mb-6 text-(--fg)">
            <Activity className="w-5 h-5 text-(--primary)" />
            Activity Heatmap (Last 12 Weeks)
          </h3>
          <div className="overflow-x-auto pb-4 scrollbar-hide">
            <div className="flex gap-[3px] min-w-max">
              {/* Day labels */}
              <div className="flex flex-col gap-[3px] pr-2 text-[9px] font-bold text-(--muted-fg)">
                {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((l, i) => (
                  <div key={i} className="h-[14px] flex items-center justify-end">{l}</div>
                ))}
              </div>
              {Array.from({ length: 12 }).map((_, weekIndex) => (
                <div key={weekIndex} className="flex flex-col gap-[3px]">
                  {Array.from({ length: 7 }).map((_, dayIndex) => {
                    const daysAgo = (11 - weekIndex) * 7 + (6 - dayIndex);
                    const d = new Date();
                    d.setDate(d.getDate() - daysAgo);
                    const dateStr = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
                     const dayData = heatmap.find(h => h.date === dateStr);
                    const count = dayData ? dayData.count : 0;
                    
                    let bgClass = 'bg-(--border-color)/50 dark:bg-slate-800/80';
                    if (count > 0 && count <= 2) bgClass = 'bg-emerald-500/25';
                    else if (count > 2 && count <= 5) bgClass = 'bg-emerald-500/50';
                    else if (count > 5 && count <= 10) bgClass = 'bg-emerald-500/80 shadow-[0_0_8px_rgba(16,185,129,0.3)]';
                    else if (count > 10) bgClass = 'bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)]';

                    return (
                      <div 
                        key={`${weekIndex}-${dayIndex}`} 
                        className={`w-4 h-4 rounded-md transition-all duration-300 cursor-pointer hover:ring-2 ring-offset-2 ring-emerald-500 ring-offset-(--bg) ${bgClass} hover:scale-110 relative group z-0 hover:z-50`}
                      >
                         {/* Cell Tooltip */}
                         {count > 0 && (
                           <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200">
                             <div className="bg-slate-900 border border-slate-700 text-white text-[10px] px-2 py-1 rounded shadow-lg whitespace-nowrap font-semibold">
                               {count} activity{count !== 1 ? 's' : ''} on {d.toLocaleDateString(undefined, {month:'short', day:'numeric'})}
                             </div>
                           </div>
                         )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-(--muted-fg) font-semibold mt-3 justify-end">
            <span>Less</span>
            <div className="w-[10px] h-[10px] rounded-[2px] bg-(--muted)/40" />
            <div className="w-[10px] h-[10px] rounded-[2px] bg-emerald-500/25" />
            <div className="w-[10px] h-[10px] rounded-[2px] bg-emerald-500/50" />
            <div className="w-[10px] h-[10px] rounded-[2px] bg-emerald-500/75" />
            <div className="w-[10px] h-[10px] rounded-[2px] bg-emerald-500" />
            <span>More</span>
          </div>
        </div>

        {/* Subject wise Distribution */}
        <div className="lg:col-span-5 glass-card p-6 rounded-2xl border border-(--border-color)">
          <h3 className="text-lg font-bold flex items-center gap-2 mb-6 text-(--fg)">
            <Target className="w-5 h-5 text-(--primary)" />
            Subject Focus Time
          </h3>
          {subjects.length > 0 ? (
            <div className="space-y-5">
              {subjects.map((sub, i) => {
                const maxHours = Math.max(...subjects.map(s => parseFloat(s.hours || 0)), 1);
                const pct = (parseFloat(sub.hours || 0) / maxHours) * 100;
                return (
                  <div key={sub.id} className="slide-up" style={{ animationDelay: `${i * 60}ms` }}>
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-sm font-bold flex items-center gap-2">
                        <span className="w-3 h-3 rounded-md shadow-sm" style={{ backgroundColor: sub.color || '#6366f1' }}/>
                        {sub.name}
                      </span>
                      <span className="text-xs font-black text-(--fg) bg-(--muted) px-2 py-0.5 rounded-md">{sub.hours}h</span>
                    </div>
                    <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden border border-(--border-color)/50 shadow-inner">
                      <div 
                        className="h-full rounded-lg transition-all duration-1000 ease-out bg-linear-to-r" 
                        style={{ 
                          backgroundImage: `linear-gradient(to right, ${sub.color || '#6366f1'}, ${sub.color ? sub.color+'dd' : '#818cf8'})`,
                          width: `${Math.max(pct, 3)}%` 
                        }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
             <div className="h-40 flex flex-col items-center justify-center text-(--muted-fg) border-2 border-dashed border-(--border-color) rounded-xl">
               <BookOpen className="w-8 h-8 mb-2 opacity-20" />
               <p className="text-sm font-semibold">No subject focus data yet.</p>
               <p className="text-xs opacity-70 mt-1">Use the planner pomodoro to log hours.</p>
             </div>
          )}
        </div>
      </div>
      {/* Row 4: New Advanced Analytics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 slide-up" style={{ animationDelay: '400ms' }}>
        
        {/* Productivity Score */}
        <div className="glass-card p-6 rounded-2xl border border-(--border-color) flex flex-col items-center justify-center relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
            <Zap className="w-16 h-16" />
          </div>
          <h3 className="text-sm font-bold flex items-center gap-2 mb-6 text-(--fg) self-start w-full">
            <Target className="w-4 h-4 text-emerald-500" />
            Productivity Score
          </h3>
          <div className="relative w-32 h-32 flex items-center justify-center mb-2">
            <svg width="128" height="128" viewBox="0 0 128 128" className="-rotate-90">
              <circle cx="64" cy="64" r="56" fill="none" stroke="var(--border-color)" strokeWidth="12" />
              <circle 
                cx="64" cy="64" r="56" fill="none" 
                stroke="var(--primary)" strokeWidth="12" strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 56} 
                strokeDashoffset={(2 * Math.PI * 56) * (1 - (features?.productivityScore || 0) / 100)}
                className="transition-all duration-1500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-black text-(--fg)">{features?.productivityScore || 0}</span>
            </div>
          </div>
          <p className="text-xs text-center text-(--muted-fg) max-w-[200px] mt-2 font-medium">
            Based on your focus sessions and content consumption vs your 30-day baseline.
          </p>
        </div>

        {/* Activity Breakdown Donut */}
        <div className="glass-card p-6 rounded-2xl border border-(--border-color) flex flex-col relative overflow-hidden">
          <h3 className="text-sm font-bold flex items-center gap-2 mb-6 text-(--fg)">
            <Coffee className="w-4 h-4 text-amber-500" />
            Activity Breakdown
          </h3>
          <div className="flex-1 flex items-center justify-center">
            {features?.breakdown ? (
              <div className="relative w-32 h-32">
                <svg width="128" height="128" viewBox="0 0 128 128" className="-rotate-90 drop-shadow-md">
                  {(() => {
                    const b = features.breakdown;
                    const total = b.notesRead + b.videosWatched + b.focusSessions || 1;
                    const p1 = (b.notesRead / total) * 100;
                    const p2 = (b.videosWatched / total) * 100;
                    const p3 = (b.focusSessions / total) * 100;
                    const circ = 2 * Math.PI * 48;
                    return (
                      <>
                        <circle cx="64" cy="64" r="48" fill="none" stroke="#e2e8f0" strokeWidth="24" className="dark:stroke-slate-800" />
                        <circle cx="64" cy="64" r="48" fill="none" stroke="#3b82f6" strokeWidth="24" strokeDasharray={`${(p1/100)*circ} ${circ}`} strokeDashoffset={0} strokeLinecap="butt"/>
                        <circle cx="64" cy="64" r="48" fill="none" stroke="#f59e0b" strokeWidth="24" strokeDasharray={`${(p2/100)*circ} ${circ}`} strokeDashoffset={-(p1/100)*circ} strokeLinecap="butt"/>
                        <circle cx="64" cy="64" r="48" fill="none" stroke="#10b981" strokeWidth="24" strokeDasharray={`${(p3/100)*circ} ${circ}`} strokeDashoffset={-((p1+p2)/100)*circ} strokeLinecap="butt"/>
                      </>
                    );
                  })()}
                </svg>
              </div>
            ) : <div className="skeleton-pulse w-32 h-32 rounded-full border-24 border-(--border-color)" />}
          </div>
          <div className="flex justify-center gap-4 mt-6 text-xs font-semibold">
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Notes</div>
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Video</div>
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Focus</div>
          </div>
        </div>

        {/* Time of Day Distribution */}
        <div className="glass-card p-6 rounded-2xl border border-(--border-color) flex flex-col relative overflow-hidden">
          <h3 className="text-sm font-bold flex items-center gap-2 mb-6 text-(--fg)">
            <Clock className="w-4 h-4 text-indigo-500" />
            Time of Day
          </h3>
          <div className="flex-1 flex flex-col justify-end gap-3 px-2">
            {[
              { label: 'Morning', val: features?.timeOfDay?.morning || 0, color: 'bg-amber-400' },
              { label: 'Afternoon', val: features?.timeOfDay?.afternoon || 0, color: 'bg-orange-500' },
              { label: 'Evening', val: features?.timeOfDay?.evening || 0, color: 'bg-indigo-500' },
              { label: 'Night', val: features?.timeOfDay?.night || 0, color: 'bg-purple-600' }
            ].map(tod => {
              const maxTod = Math.max(...[features?.timeOfDay?.morning, features?.timeOfDay?.afternoon, features?.timeOfDay?.evening, features?.timeOfDay?.night, 1].map(v => v || 0));
              const pct = maxTod > 0 ? (tod.val / maxTod) * 100 : 0;
              return (
                <div key={tod.label} className="w-full flex items-center gap-3 text-xs font-bold text-(--muted-fg)">
                  <span className="w-16 shrink-0">{tod.label}</span>
                  <div className="flex-1 h-2.5 bg-(--muted) rounded-full overflow-hidden flex">
                    <div className={`h-full ${tod.color} rounded-full transition-all duration-1000 ease-out`} style={{ width: `${Math.max(pct, 2)}%` }} />
                  </div>
                  <span className="w-6 text-right text-(--fg)">{tod.val}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Row 5: Advanced Beta Features */}
      <div className="glass-card p-6 md:p-8 rounded-3xl border-2 border-indigo-500/20 bg-linear-to-br from-indigo-500/5 to-purple-500/5 slide-up relative overflow-hidden" style={{ animationDelay: '500ms' }}>
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
        <div className="flex items-center gap-3 mb-8 relative z-10">
          <div className="p-2 rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/30">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-(--fg) flex items-center gap-3">
              Advanced Insights
              <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-500 text-[10px] font-black uppercase tracking-widest border border-indigo-500/20">Beta</span>
            </h2>
            <p className="text-sm text-(--muted-fg) font-medium mt-1">Experimental metrics to optimize your learning strategy.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
          {/* Flow State Index */}
          <div className="p-5 rounded-2xl bg-white/50 dark:bg-slate-900/50 border border-(--border-color) backdrop-blur-sm hover:border-indigo-500/30 transition-colors group">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-500 mb-1">Flow State Index</h4>
            <div className="flex items-end gap-3 mb-3">
              <span className="text-4xl font-black text-(--fg)">{features?.betaFeatures?.flowStateIndex || '0.0'}</span>
              <span className="text-xs font-bold text-(--muted-fg) mb-1.5 shadow-sm px-2 py-0.5 bg-(--bg) rounded-md">sessions / day</span>
            </div>
            <p className="text-xs text-(--muted-fg) leading-relaxed">
              Measures your capacity for deep work by tracking daily focus consistency. Higher is better.
            </p>
          </div>

          {/* Active vs Passive */}
          <div className="p-5 rounded-2xl bg-white/50 dark:bg-slate-900/50 border border-(--border-color) backdrop-blur-sm hover:border-emerald-500/30 transition-colors group">
             <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-500 mb-3">Active vs Passive Ratio</h4>
             <div className="flex items-center justify-between text-sm font-black mb-2">
               <span className="text-emerald-500">{features?.betaFeatures?.learningRatio?.active || 0}% Active</span>
               <span className="text-blue-500">{features?.betaFeatures?.learningRatio?.passive || 0}% Passive</span>
             </div>
             <div className="w-full h-3 bg-blue-500/20 rounded-full overflow-hidden flex">
               <div className="h-full bg-emerald-500 transition-all duration-1000" style={{ width: `${features?.betaFeatures?.learningRatio?.active || 50}%` }} />
               <div className="h-full bg-blue-500 transition-all duration-1000" style={{ width: `${features?.betaFeatures?.learningRatio?.passive || 50}%` }} />
             </div>
             <p className="text-[10px] text-(--muted-fg) mt-3 font-semibold uppercase tracking-wider text-center">Aim for &gt;60% Active (Focus Sessions)</p>
          </div>

          {/* Knowledge Decay */}
          <div className="p-5 rounded-2xl bg-white/50 dark:bg-slate-900/50 border border-(--border-color) backdrop-blur-sm hover:border-rose-500/30 transition-colors group">
            <h4 className="text-xs font-bold uppercase tracking-wider text-rose-500 mb-3 flex items-center gap-2">
              <Battery className="w-4 h-4" />
              Knowledge Decay Risk
            </h4>
            {features?.betaFeatures?.decaySubjects?.length > 0 ? (
              <div className="space-y-2">
                {features.betaFeatures.decaySubjects.map((sub: string) => (
                  <div key={sub} className="flex items-center gap-2 text-sm font-semibold text-(--fg)">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                    <span className="truncate">{sub}</span>
                  </div>
                ))}
                <p className="text-[10px] text-(--muted-fg) mt-2 font-semibold uppercase tracking-wider">Review recommended</p>
              </div>
            ) : (
              <div className="h-full min-h-[60px] flex flex-col items-center justify-center text-emerald-500">
                <CheckCircle2 className="w-6 h-6 mb-1" />
                <span className="text-xs font-bold uppercase tracking-wider">All subjects fresh!</span>
              </div>
            )}
          </div>

          {/* Monthly Comparison */}
          <div className="p-5 rounded-2xl bg-white/50 dark:bg-slate-900/50 border border-(--border-color) backdrop-blur-sm hover:border-blue-500/30 transition-colors group">
            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-500 mb-3 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Progress vs Class Avg
            </h4>
            <div className="space-y-4 mt-4">
              <div className="w-full flex items-center justify-between text-xs font-bold">
                <span className="text-(--fg)">You ({features?.betaFeatures?.monthlyComparison?.userHours || 0}h)</span>
                <span className="text-(--muted-fg)">Class ({features?.betaFeatures?.monthlyComparison?.avgHours || 0}h)</span>
              </div>
              <div className="relative w-full h-8 flex items-end justify-center gap-4 px-4">
                <div 
                  className="w-8 rounded-t-sm bg-blue-500 transition-all duration-1000 ease-out flex items-center justify-center font-bold text-[10px] text-white"
                  style={{ height: `${Math.max(10, Math.min(100, ((features?.betaFeatures?.monthlyComparison?.userHours || 1) / Math.max(features?.betaFeatures?.monthlyComparison?.userHours || 1, features?.betaFeatures?.monthlyComparison?.avgHours || 1)) * 100))}%` }}
                >
                </div>
                <div 
                  className="w-8 rounded-t-sm bg-slate-300 dark:bg-slate-700 transition-all duration-1000 ease-out flex items-center justify-center font-bold text-[10px] text-(--muted-fg)"
                  style={{ height: `${Math.max(10, Math.min(100, ((features?.betaFeatures?.monthlyComparison?.avgHours || 1) / Math.max(features?.betaFeatures?.monthlyComparison?.userHours || 1, features?.betaFeatures?.monthlyComparison?.avgHours || 1)) * 100))}%` }}
                >
                </div>
              </div>
            </div>
            <p className="text-[10px] text-(--muted-fg) mt-3 font-semibold uppercase tracking-wider text-center">Past 30 Days</p>
          </div>
        </div>
      </div>
    </div>
  );
}
