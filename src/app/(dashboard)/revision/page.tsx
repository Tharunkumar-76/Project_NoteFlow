'use client';

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import { 
  BrainCircuit, CheckCircle2, ChevronRight, AlertCircle, RefreshCw, Trophy, Flame, Play,
  Loader2, Star, CalendarDays, BookOpen, BarChart, Zap, Activity, GraduationCap, Expand, Shrink, BookOpenText, AlertTriangle, Trash2, Sparkles, TrendingUp, Medal, X, Pencil, Check, Clock, Search, Volume2, Keyboard
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { useGamificationStore } from '@/store/useGamificationStore';
import { formatRelativeTime, pluralize } from '@/lib/utils';
import Link from 'next/link';

interface Topic {
  id: number;
  subject_name: string | null;
  course_code: string | null;
  topic_name: string;
  next_revision_at: string;
  revision_count: number;
  ease_factor?: number;
  interval_days?: number;
  status?: string;
  is_deleted?: number;
}

type ModalFilter = 'due' | 'upcoming' | 'mastered' | null;

interface Stats {
  mastered: number;
  due_today: number;
  upcoming: number;
}

interface ForecastItem {
  rev_date: string;
  count: number;
}

interface SubjectMastery {
  name: string;
  course_code: string;
  total: number;
  mastered: number;
  progress: number;
}

export default function RevisionPage() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [stats, setStats] = useState<Stats>({ mastered: 0, due_today: 0, upcoming: 0 });
  const [forecast, setForecast] = useState<ForecastItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTopic, setActiveTopic] = useState<Topic | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [quickNotes, setQuickNotes] = useState<any[]>([]);
  
  // Advanced Features State
  const [isFlipped, setIsFlipped] = useState(false);
  const [sprintMode, setSprintMode] = useState(false);
  const [subjectMastery, setSubjectMastery] = useState<SubjectMastery[]>([]);

  // Topic Manager Modal state
  const [modalFilter, setModalFilter] = useState<ModalFilter>(null);
  const [modalTopics, setModalTopics] = useState<Topic[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [editingTopicId, setEditingTopicId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [modalSearch, setModalSearch] = useState('');
  
  const { currentStreak, todayMinutes, productivityScore, setStreaks } = useGamificationStore();
  const goalProgress = useGamificationStore(state => state.totalGoals === 0 ? 0 : Math.round((state.goalsCompleted / state.totalGoals) * 100));
  
  const { showToast } = useToast();

  const memoryHealth = Math.max(10, Math.min(100, 
    stats.mastered === 0 && stats.due_today === 0 && stats.upcoming === 0 
      ? 100 
      : Math.round((stats.mastered / ((stats.mastered || 1) + stats.due_today + (stats.upcoming || 0))) * 100)
  ));

  const fetchData = useCallback(async () => {
    try {
      const [topicsRes, statsRes, forecastRes, masteryRes, streakRes] = await Promise.all([
        fetch('/api/revision/due-today'),
        fetch('/api/revision/stats'),
        fetch('/api/revision/upcoming'),
        fetch('/api/revision/subject-mastery'),
        fetch('/api/planner/streaks'),
      ]);

      if (topicsRes.ok) {
        const data = await topicsRes.json();
        setTopics(data.topics || []);
        if (data.topics && data.topics.length > 0 && !activeTopic) {
          setActiveTopic(data.topics[0]);
        }
      }

      if (statsRes.ok) {
        const data = await statsRes.json();
        setStats(data);
      }
      
      if (forecastRes.ok) {
        const data = await forecastRes.json();
        setForecast(data.forecast || []);
      }

      if (masteryRes.ok) {
        const data = await masteryRes.json();
        setSubjectMastery(data.subjects || []);
      }

      if (streakRes.ok) {
        const data = await streakRes.json();
        setStreaks(data);
      }
    } catch {}
    setLoading(false);
  }, [activeTopic]);

  useEffect(() => {
    fetchData();
    // Load Quick Notes
    try {
      const saved = localStorage.getItem('noteflow_quick_notes');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Sort newest first
        parsed.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setQuickNotes(parsed);
      }
    } catch (e) { console.error('Failed to load quick notes', e); }
  }, [fetchData]);

  // Reset flip state when topic changes
  useEffect(() => {
    setIsFlipped(false);
  }, [activeTopic]);

  const handleComplete = async (confidence: number) => {
    if (!activeTopic || submitting) return;
    setSubmitting(true);

    try {
      const res = await fetch('/api/revision/complete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topicId: activeTopic.id,
          confidence,
        }),
      });

      if (res.ok) {
        if (confidence >= 4) {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#a855f7', '#3b82f6', '#10b981', '#f59e0b'],
            zIndex: 9999
          });
        }
        showToast('success', 'Revision logged!', 'Your spaced repetition schedule has been updated.');
        // Remove from list and pick next
        const remaining = topics.filter((t) => t.id !== activeTopic.id);
        setTopics(remaining);
        setActiveTopic(remaining.length > 0 ? remaining[0] : null);
        fetchData(); // refresh stats
      } else {
        const data = await res.json();
        showToast('error', 'Error', data.error || 'Failed to update topic.');
      }
    } catch {
      showToast('error', 'Error', 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDismissTopic = async (topicId: number) => {
    try {
      await fetch('/api/revision/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topicId, confidence: 5 }),
      });
      const remaining = topics.filter(t => t.id !== topicId);
      setTopics(remaining);
      setActiveTopic(remaining.length > 0 ? remaining[0] : null);
      fetchData();
    } catch {}
  };

  // Topic Manager Modal handlers
  const openTopicManager = async (filter: 'due' | 'upcoming' | 'mastered') => {
    setModalFilter(filter);
    setModalLoading(true);
    setModalSearch('');
    setEditingTopicId(null);
    document.body.classList.add('modal-open');
    try {
      const res = await fetch(`/api/revision/topics?filter=${filter}`);
      if (res.ok) {
        const data = await res.json();
        setModalTopics(data.topics || []);
      }
    } catch {}
    setModalLoading(false);
  };

  const handleRenameTopic = async (id: number) => {
    if (!editingName.trim()) return;
    try {
      const res = await fetch('/api/revision/topics', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, topicName: editingName.trim() })
      });
      if (res.ok) {
        setModalTopics(modalTopics.map(t => t.id === id ? { ...t, topic_name: editingName.trim() } : t));
        setEditingTopicId(null);
        showToast('success', 'Renamed', 'Topic name updated successfully.');
        fetchData();
      }
    } catch {
      showToast('error', 'Error', 'Failed to rename topic.');
    }
  };

  const handleDeleteTopic = async (id: number) => {
    if (!confirm('Permanently delete this topic and all its revision history?')) return;
    try {
      const res = await fetch(`/api/revision/topics?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setModalTopics(modalTopics.filter(t => t.id !== id));
        setTopics(topics.filter(t => t.id !== id));
        if (activeTopic?.id === id) {
          const remaining = topics.filter(t => t.id !== id);
          setActiveTopic(remaining.length > 0 ? remaining[0] : null);
        }
        showToast('success', 'Deleted', 'Topic permanently removed.');
        fetchData();
      }
    } catch {
      showToast('error', 'Error', 'Failed to delete topic.');
    }
  };

  // --- POWER USER KEYBOARD SHORTCUTS ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')) return;
      if (!activeTopic || submitting) return;
      
      // Space/Enter to flip
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
        return;
      }
      
      // 1-5 to grade (only if flipped)
      if (isFlipped) {
        if (['Digit1', 'Numpad1'].includes(e.code)) handleComplete(1);
        if (['Digit2', 'Numpad2'].includes(e.code)) handleComplete(2);
        if (['Digit3', 'Numpad3'].includes(e.code)) handleComplete(3);
        if (['Digit4', 'Numpad4'].includes(e.code)) handleComplete(4);
        if (['Digit5', 'Numpad5'].includes(e.code)) handleComplete(5);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTopic, isFlipped, submitting]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto space-y-6 pb-10 w-full animate-in fade-in py-6">
        {/* Hero Skeleton */}
        <div className="w-full h-48 md:h-56 bg-(--muted)/30 rounded-3xl animate-pulse border border-(--border-color)" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column Skeleton */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <div className="w-full h-[400px] bg-(--muted)/30 rounded-3xl animate-pulse border border-(--border-color)" />
            <div className="w-full h-40 bg-(--muted)/30 rounded-2xl animate-pulse border border-(--border-color)" />
          </div>
          {/* Right Column Skeleton */}
          <div className="lg:col-span-4">
            <div className="w-full h-[600px] bg-(--muted)/30 rounded-3xl animate-pulse border border-(--border-color)" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 fade-in pb-10 overflow-x-hidden ${sprintMode ? 'fixed inset-0 z-50 bg-(--bg) p-4 sm:p-8 overflow-y-auto w-full h-full flex flex-col' : 'max-w-7xl mx-auto'}`}>
      {/* ====== COGNITIVE DASHBOARD (HERO) ====== */}
      {!sprintMode && (
        <div className="relative overflow-hidden rounded-3xl border border-white/60 p-8 md:p-10 slide-up flex flex-col md:flex-row gap-8 justify-between" style={{ background: 'linear-gradient(135deg, #f0f4ff 0%, #e8f0fe 25%, #f5f0ff 50%, #fef9f0 75%, #f0f8ff 100%)' }}>
          {/* Animated floating orbs */}
          <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-linear-to-br from-blue-400/15 to-purple-400/10 blur-3xl animate-pulse" style={{ animationDuration: '4s' }} />
          <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-linear-to-tr from-emerald-400/10 to-cyan-400/10 blur-3xl animate-pulse" style={{ animationDuration: '6s', animationDelay: '2s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-linear-to-r from-violet-300/5 to-rose-300/5 blur-3xl" />
          
          <div className="relative z-10 flex-1 space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/70 backdrop-blur-md text-(--primary) text-xs font-bold tracking-wide uppercase shadow-sm border border-white/80">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              Spaced Repetition
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
              <span className="bg-clip-text text-transparent bg-[linear-gradient(135deg,#1e293b,#3b82f6,#8b5cf6)] animate-text-gradient bg-size-[200%_auto]">Cognitive Dashboard</span>
              <span className="ml-3 text-3xl">🧠</span>
            </h1>
            <p className="text-slate-500 max-w-md text-sm md:text-base leading-relaxed font-medium">
              Review topics right before you forget them. Maximize retention and spend less time studying overall.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/60 backdrop-blur-sm border border-white/80 shadow-sm">
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-xs font-bold text-slate-700">{currentStreak} day streak</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/60 backdrop-blur-sm border border-white/80 shadow-sm">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-xs font-bold text-slate-700">{todayMinutes}m focused</span>
              </div>
            </div>
          </div>

          {/* Analytics Widgets */}
          <div className="relative z-10 flex flex-wrap md:flex-nowrap gap-4 items-stretch">
            {/* Memory Health Ring */}
            <div className="relative group p-6 rounded-2xl flex items-center justify-center gap-4 bg-white/70 backdrop-blur-xl border border-white/80 shadow-lg shadow-purple-500/5 hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300 hover:-translate-y-1">
              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="32" cy="32" r="28" stroke="#e2e8f0" strokeWidth="5" fill="transparent" />
                  <circle cx="32" cy="32" r="28" stroke="url(#memGrad)" strokeWidth="5" fill="transparent" strokeDasharray="175" strokeDashoffset={175 - (175 * memoryHealth) / 100} className="transition-all duration-1000 ease-out" strokeLinecap="round" />
                  <defs><linearGradient id="memGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#a855f7" /><stop offset="100%" stopColor="#d946ef" /></linearGradient></defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-sm font-black text-slate-800">
                  {memoryHealth}%
                </div>
              </div>
              <div className="flex flex-col justify-center">
                <div className="text-sm font-bold text-slate-800 leading-tight">Memory Health</div>
                <div className="text-xs text-slate-400 font-semibold mt-1">Estimated Retention</div>
              </div>
            </div>

            {/* Productivity Score */}
            <div className="relative group p-6 rounded-2xl hidden lg:flex lg:flex-col items-center justify-center min-w-[130px] bg-white/70 backdrop-blur-xl border border-white/80 shadow-lg shadow-blue-500/5 hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300 hover:-translate-y-1">
              <div className="absolute inset-0 rounded-2xl bg-linear-to-br from-amber-500/5 to-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="w-10 h-10 rounded-xl bg-linear-to-br from-amber-400 to-orange-500 flex items-center justify-center mb-2 shadow-lg shadow-amber-500/30">
                <Medal className="w-5 h-5 text-white" />
              </div>
              <div className="text-3xl font-black text-slate-800 tabular-nums leading-none">{productivityScore}</div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mt-1">Prod. Score</div>
            </div>
            
            {/* Today's Mission Mini-widget */}
            <div className="relative group p-5 rounded-2xl flex flex-col justify-center min-w-[140px] bg-white/70 backdrop-blur-xl border border-white/80 shadow-lg shadow-orange-500/5 hover:shadow-xl hover:shadow-orange-500/10 transition-all duration-300 hover:-translate-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
                <Zap className="w-3 h-3 text-orange-500" /> Mission
              </div>
              <div className="text-3xl font-black text-slate-800 tabular-nums leading-none mb-1">{stats.due_today}</div>
              <div className="text-xs font-bold text-orange-500/80">Due for review</div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column - Due Today & Card View */}
        <div className="lg:col-span-8 flex flex-col gap-6 slide-up" style={{ animationDelay: '100ms' }}>
          
          {/* Active Flashcard Review Engine */}
          {activeTopic ? (
            <div className={`relative transition-all duration-700 w-full ${sprintMode ? 'h-[60vh] max-h-[600px] min-h-[450px]' : 'min-h-[550px] sm:min-h-[500px]'}`} style={{ perspective: '1000px' }}>
              
              <div className="absolute top-4 right-4 z-20 flex gap-2">
                 {sprintMode && (
                   <div className="bg-purple-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-md flex items-center gap-1 animate-pulse">
                     <Flame className="w-3.5 h-3.5" /> Sprint
                   </div>
                 )}
                 <button 
                   onClick={() => setSprintMode(!sprintMode)}
                   className="p-2 rounded-xl bg-white/50 dark:bg-black/20 backdrop-blur-md border border-(--border-color) text-(--muted-fg) hover:text-(--fg) hover:bg-(--muted) transition-all shadow-sm"
                   title={sprintMode ? "Exit Sprint Mode" : "Enter Sprint Mode"}
                 >
                   {sprintMode ? <Shrink className="w-4 h-4" /> : <Expand className="w-4 h-4" />}
                 </button>
              </div>

              <div 
                className={`w-full h-full transition-all duration-700 relative`}
                style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0)' }}
              >
                
                {/* --- FRONT SIDE --- */}
                <div 
                  className={`absolute inset-0 flex flex-col p-6 sm:p-10 w-full h-full bg-linear-to-br from-white via-slate-50/90 to-slate-100/50 backdrop-blur-2xl rounded-3xl border border-white/80 shadow-[0_8px_32px_rgb(0,0,0,0.08)] ring-1 ring-slate-900/5 overflow-x-hidden cursor-pointer group transition-all duration-500 hover:shadow-[0_12px_40px_rgb(0,0,0,0.12)] ${sprintMode ? 'overflow-y-auto' : 'overflow-y-hidden'}`}
                  style={{ backfaceVisibility: 'hidden', pointerEvents: isFlipped ? 'none' : 'auto' }}
                  onClick={(e) => {
                     // Don't flip if clicking interactive sub-elements
                     const tgt = e.target as HTMLElement;
                     if (tgt.closest('a') || tgt.closest('button')) return;
                     setIsFlipped(true);
                  }}
                >
                  {/* Decorative Glass Orbs */}
                  <div className="absolute top-0 right-0 w-72 h-72 bg-purple-400/15 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none transition-transform duration-700 group-hover:scale-125 group-hover:bg-purple-400/20" />
                  <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-400/10 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none transition-transform duration-700 group-hover:scale-125 group-hover:bg-blue-400/15" />
                  
                  <div className="flex items-center gap-3 mb-8 relative z-10 animate-fade-in">
                    {activeTopic.is_deleted ? (
                      <span className="text-xs font-black text-white bg-linear-to-r from-amber-500 to-orange-500 px-3 py-1.5 rounded-full shadow-md shadow-amber-500/20 uppercase tracking-widest">
                        Deleted Subject
                      </span>
                    ) : (
                      <>
                        <span className="text-xs font-black text-white bg-linear-to-r from-purple-500 to-indigo-500 px-3 py-1.5 rounded-full shadow-md shadow-purple-500/20 uppercase tracking-widest">
                          {activeTopic.course_code}
                        </span>
                        <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                          {activeTopic.subject_name}
                        </span>
                      </>
                    )}
                  </div>

                    <div className="flex-1 flex flex-col justify-center items-center text-center max-w-2xl mx-auto w-full relative z-10">
                      {activeTopic.is_deleted ? (
                        <>
                          <div className="w-20 h-20 rounded-3xl bg-amber-100/80 backdrop-blur-md flex items-center justify-center mb-6 shadow-inner ring-1 ring-amber-500/20">
                            <AlertTriangle className="w-10 h-10 text-amber-500 drop-shadow-sm" />
                          </div>
                          <h2 className="text-2xl sm:text-4xl font-black text-transparent bg-clip-text bg-linear-to-r from-amber-700 to-orange-600 mb-4 tracking-tight">
                            {activeTopic.topic_name}
                          </h2>
                          <p className="text-sm font-medium text-amber-700/80 mb-6 max-w-md leading-relaxed">
                            This topic&apos;s subject was removed by the teacher. The revision data is no longer available.
                          </p>
                          <button
                            onClick={() => handleDismissTopic(activeTopic.id)}
                            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-linear-to-r from-amber-500 to-orange-500 text-white font-bold text-sm hover:from-amber-600 hover:to-orange-600 transition-all shadow-lg shadow-amber-500/25 hover:shadow-xl hover:-translate-y-0.5"
                          >
                            <Trash2 className="w-4 h-4" />
                            Dismiss Topic
                          </button>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center justify-center gap-4 mb-8 w-full">
                            <h2 className="text-3xl sm:text-5xl font-black text-transparent bg-clip-text bg-linear-to-br from-slate-900 via-slate-800 to-slate-500 tracking-tight drop-shadow-sm text-center">
                              {activeTopic.topic_name}
                            </h2>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const utterance = new SpeechSynthesisUtterance(`${activeTopic.topic_name}. Subject: ${activeTopic.subject_name}`);
                                window.speechSynthesis.speak(utterance);
                              }}
                              className="shrink-0 p-3 rounded-full bg-white/60 hover:bg-white text-slate-400 hover:text-purple-600 transition-all shadow-sm ring-1 ring-slate-900/5 hover:ring-purple-500/20 hover:scale-110 active:scale-95 group/tts"
                              title="Read Aloud"
                            >
                              <Volume2 className="w-5 h-5 sm:w-6 sm:h-6 group-hover/tts:animate-pulse" />
                            </button>
                          </div>

                          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/60 backdrop-blur-md text-slate-500 text-xs font-extrabold uppercase tracking-widest mb-4 shadow-sm ring-1 ring-slate-900/5 group-hover:bg-white group-hover:text-purple-600 group-hover:ring-purple-500/20 group-hover:shadow-purple-500/10 transition-all duration-300">
                            ✨ Tap or Spacebar to reveal
                          </div>
                          
                          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-slate-400 bg-white/40 px-3 py-1.5 rounded-lg">
                            <Keyboard className="w-3.5 h-3.5" />
                            <span>Power User: <kbd className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 border border-slate-200">Space</kbd> to flip, <kbd className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 border border-slate-200">1-5</kbd> to grade</span>
                          </div>
                        </>
                      )}
                    </div>
                </div>

                {/* --- BACK SIDE --- */}
                <div 
                  className={`absolute inset-0 flex flex-col p-6 sm:p-8 w-full h-full bg-linear-to-br from-white via-slate-50/95 to-slate-100/80 backdrop-blur-2xl rounded-3xl border border-white/80 shadow-[0_8px_32px_rgb(0,0,0,0.12)] ring-1 ring-purple-900/5 overflow-x-hidden ${sprintMode ? 'overflow-y-auto' : 'overflow-y-hidden'}`}
                  style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', pointerEvents: isFlipped ? 'auto' : 'none' }}
                >
                  {/* Decorative Back Orbs */}
                  <div className="absolute bottom-0 left-0 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none" />
                  <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
                  
                  <div className="flex items-center justify-between mb-6 relative z-10">
                    <h3 className="text-lg font-black text-slate-800 line-clamp-1 tracking-tight">{activeTopic.topic_name}</h3>
                    <button onClick={() => setIsFlipped(false)} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 uppercase tracking-widest bg-white/60 backdrop-blur-md shadow-sm ring-1 ring-slate-900/5 px-4 py-2 rounded-xl transition-all hover:bg-white hover:shadow-md hover:-translate-y-0.5">
                      <ChevronRight className="w-3.5 h-3.5 rotate-180" /> Flip Back
                    </button>
                  </div>

                  <div className="flex-1 flex flex-col items-center justify-center relative z-10 w-full max-w-xl mx-auto py-2 min-h-0">
                    <div className="p-6 rounded-3xl bg-white/50 backdrop-blur-xl border border-white/80 shadow-[0_4px_20px_rgb(0,0,0,0.03)] ring-1 ring-slate-900/5 w-full mb-6 flex flex-col items-center text-center transition-all hover:bg-white/60">
                       <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-purple-100 to-indigo-50 flex items-center justify-center mb-4 shadow-inner ring-1 ring-purple-500/20">
                         <BookOpenText className="w-7 h-7 text-purple-600 drop-shadow-sm" />
                       </div>
                       <h4 className="font-black text-slate-800 mb-2 text-lg tracking-tight">Need a refresher?</h4>
                       <p className="text-sm font-medium text-slate-500 mb-5 leading-relaxed">You can quickly review your linked notes before grading yourself on this topic.</p>
                       <Link
                         href="/notes"
                         className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-500 hover:to-indigo-500 font-bold text-sm transition-all shadow-lg shadow-purple-500/25 hover:shadow-xl hover:-translate-y-0.5"
                       >
                         Open Split-Screen Inspector <ChevronRight className="w-4 h-4" />
                       </Link>
                    </div>
                  </div>

                  <div className="border-t border-slate-200/60 pt-5 mt-auto relative z-10 w-full shrink-0">
                    <h3 className="text-xs font-black text-center mb-4 text-slate-400 uppercase tracking-widest">
                      How well did you remember this?
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3">
                      <button onClick={() => handleComplete(1)} disabled={submitting} className="flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border border-red-500/20 bg-linear-to-b from-red-500/5 to-red-500/10 hover:from-red-500/10 hover:to-red-500/20 text-red-600 transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-red-500/15 disabled:opacity-50">
                        <span className="text-3xl drop-shadow-md pb-1">😭</span>
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest">Forgot</span>
                      </button>
                      <button onClick={() => handleComplete(2)} disabled={submitting} className="flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border border-orange-500/20 bg-linear-to-b from-orange-500/5 to-orange-500/10 hover:from-orange-500/10 hover:to-orange-500/20 text-orange-600 transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-orange-500/15 disabled:opacity-50">
                        <span className="text-3xl drop-shadow-md pb-1">😕</span>
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest">Hard</span>
                      </button>
                      <button onClick={() => handleComplete(3)} disabled={submitting} className="flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border border-yellow-500/20 bg-linear-to-b from-yellow-500/5 to-yellow-500/10 hover:from-yellow-500/10 hover:to-yellow-500/20 text-yellow-600 transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-yellow-500/15 disabled:opacity-50">
                        <span className="text-3xl drop-shadow-md pb-1">😐</span>
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest">Good</span>
                      </button>
                      <button onClick={() => handleComplete(4)} disabled={submitting} className="flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border border-emerald-500/20 bg-linear-to-b from-emerald-500/5 to-emerald-500/10 hover:from-emerald-500/10 hover:to-emerald-500/20 text-emerald-600 transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-500/15 disabled:opacity-50">
                        <span className="text-3xl drop-shadow-md pb-1">😁</span>
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest">Easy</span>
                      </button>
                      <button onClick={() => handleComplete(5)} disabled={submitting} className="flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border border-blue-500/20 bg-linear-to-b from-blue-500/5 to-blue-500/10 hover:from-blue-500/10 hover:to-blue-500/20 text-blue-600 transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-blue-500/15 disabled:opacity-50 col-span-2 sm:col-span-1">
                        <span className="text-3xl drop-shadow-md pb-1">😎</span>
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest">Mastered</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card rounded-2xl border border-(--border-color) p-10 flex flex-col items-center justify-center text-center min-h-[400px]">
              <div className="w-20 h-20 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mb-6">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h2 className="text-2xl font-bold text-(--fg) mb-2">You're all caught up!</h2>
              <p className="text-(--muted-fg) max-w-md">
                There are no topics due for revision today. Great job staying on top of your studies!
              </p>
              <Link
                href="/notes"
                className="mt-6 px-6 py-2.5 rounded-xl bg-(--primary) text-white hover:opacity-90 transition-all shadow-md hover:shadow-lg font-semibold btn-press"
              >
                Learn New Topics
              </Link>
            </div>
          )}

          {/* List of due today */}
          {(!sprintMode && topics.length > 0) && (
            <div className="glass-card rounded-2xl border border-(--border-color) p-5">
              <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
                <AlertCircle className="w-5 h-5 text-orange-500" />
                Up Next ({topics.length - (activeTopic ? 1 : 0)})
              </h3>
              <div className="space-y-2">
                {topics.map(t => (
                  <div 
                    key={t.id} 
                    onClick={() => setActiveTopic(t)}
                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      activeTopic?.id === t.id 
                        ? 'bg-(--primary)/10 border-(--primary)/50 scale-[1.02] shadow-sm' 
                        : 'bg-white/50 dark:bg-black/20 border-(--border-color) hover:border-(--primary)/30 hover:bg-(--muted)/50'
                    }`}
                  >
                    <div className="min-w-0 pr-4">
                      <p className={`font-semibold text-sm line-clamp-1 ${activeTopic?.id === t.id ? 'text-(--primary)' : t.is_deleted ? 'text-amber-700' : 'text-(--fg)'}`}>
                        {t.is_deleted && <AlertTriangle className="w-3 h-3 text-amber-500 inline mr-1" />}
                        {t.topic_name}
                      </p>
                      <p className="text-xs text-(--muted-fg) mt-0.5 flex items-center gap-2">
                        <span>{t.is_deleted ? <span className="text-amber-500 font-bold">Subject Removed</span> : t.course_code}</span>
                        <span className="flex items-center text-orange-500 font-bold bg-orange-500/10 px-1.5 rounded-md"><Flame className="w-3 h-3 mr-0.5" /> x{t.revision_count}</span>
                      </p>
                    </div>
                    {activeTopic?.id !== t.id && (
                      <ChevronRight className="w-4 h-4 text-(--muted-fg) shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Notes Review */}
          {!sprintMode && quickNotes.length > 0 && (
            <div className="glass-card rounded-2xl border border-(--border-color) p-5 mt-2">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-purple-500" />
                  Quick Notes Review
                </h3>
                <Link href="/quick-notes" className="text-xs text-(--primary) font-semibold hover:underline">
                  View All
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {quickNotes.slice(0, 4).map(note => (
                  <Link href="/quick-notes" key={note.id} className="p-4 rounded-xl border border-(--border-color) bg-white/50 dark:bg-black/20 hover:border-(--primary)/30 transition-all cursor-pointer shadow-sm relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: note.color || 'var(--primary)' }} />
                    <p className="font-semibold text-sm text-(--fg) mb-1 line-clamp-3 pl-2 whitespace-pre-wrap">{note.content || note.title}</p>
                    <div className="mt-3 pl-2 flex justify-between items-center text-[10px] text-(--muted-fg) font-semibold uppercase tracking-wider opacity-60">
                      <span>{formatRelativeTime(note.updatedAt || note.createdAt || new Date().toISOString())}</span>
                      <ChevronRight className="w-3 h-3 group-hover:text-(--primary) group-hover:translate-x-1 transition-all" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Stats */}
        <div className={`lg:col-span-4 slide-up ${sprintMode ? 'hidden' : ''}`} style={{ animationDelay: '200ms' }}>
          <div className="glass-card rounded-3xl border border-(--border-color) p-6 space-y-6 sticky top-6 shadow-sm">
            
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BarChart className="w-5 h-5 text-(--primary)" />
                <h2 className="text-lg font-bold">Performance</h2>
              </div>
              <div className="px-2 py-1 bg-linear-to-r from-orange-500/20 to-red-500/20 border border-orange-500/30 rounded-lg text-orange-600 dark:text-orange-400 text-xs font-black tracking-wider flex items-center gap-1 shadow-sm">
                <Flame className="w-3.5 h-3.5 fill-current" /> {currentStreak} DAY STREAK
              </div>
            </div>

            <button onClick={() => openTopicManager('mastered')} className="w-full p-5 rounded-2xl border border-emerald-500/30 bg-linear-to-b from-emerald-500/10 to-transparent text-center flex flex-col items-center justify-center relative overflow-hidden cursor-pointer hover:scale-[1.03] hover:shadow-md hover:border-emerald-500/50 transition-all active:scale-95 group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl -mr-16 -mt-16" />
              <Trophy className="w-10 h-10 text-emerald-500 mb-3 drop-shadow-md" />
              <div className="text-5xl font-black text-(--fg) tracking-tighter">
                {stats.mastered}
              </div>
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mt-2 group-hover:text-emerald-600">
                Topics Mastered
              </p>
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => openTopicManager('due')} className="p-4 rounded-xl border border-orange-500/30 bg-orange-500/5 text-center shadow-sm cursor-pointer hover:scale-105 hover:shadow-md hover:border-orange-500/50 transition-all active:scale-95 group">
                <div className="text-3xl font-black text-orange-600 mb-1">{stats.due_today}</div>
                <div className="text-[10px] font-bold tracking-wider uppercase text-orange-600/70 group-hover:text-orange-600">
                  Due Today
                </div>
              </button>
              <button onClick={() => openTopicManager('upcoming')} className="p-4 rounded-xl border border-blue-500/30 bg-blue-500/5 text-center shadow-sm cursor-pointer hover:scale-105 hover:shadow-md hover:border-blue-500/50 transition-all active:scale-95 group">
                <div className="text-3xl font-black text-blue-600 mb-1">{stats.upcoming}</div>
                <div className="text-[10px] font-bold tracking-wider uppercase text-blue-600/70 group-hover:text-blue-600">
                  Upcoming
                </div>
              </button>
            </div>

            {/* Subject Mastery Breakdown (Real data from API) */}
            <div className="border-t border-(--border-color) pt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-(--fg) mb-4 flex items-center gap-2">
                <Star className="w-4 h-4 text-yellow-500 fill-current" /> Area Mastery
              </h3>
              {subjectMastery.length === 0 ? (
                <p className="text-xs text-(--muted-fg)">No revision topics yet. Learn a topic to see progress!</p>
              ) : (
                <div className="space-y-4">
                  {subjectMastery.map((subj, i) => {
                    const colors = ['bg-blue-500', 'bg-emerald-500', 'bg-orange-500', 'bg-purple-500', 'bg-pink-500', 'bg-cyan-500'];
                    return (
                      <div key={i} className="space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold">
                           <span className="text-(--fg)">{subj.name}</span>
                           <span className="text-(--muted-fg)">{subj.progress}%</span>
                        </div>
                        <div className="h-2 w-full bg-(--muted) rounded-full overflow-hidden">
                           <div className={`h-full ${colors[i % colors.length]} transition-all duration-1000`} style={{ width: `${subj.progress}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            
            <div className="border-t border-(--border-color) pt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-(--fg) mb-4 flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-purple-500" /> 14-Day Forecast Heatmap
              </h3>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 14 }).map((_, i) => {
                  const d = new Date();
                  d.setDate(d.getDate() + i);
                  
                  // Simple Date string match handling timezones offsets
                  const dStr = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
                  // Due to possible inconsistencies, just match day/month/year
                  const countObj = forecast.find(f => {
                    const fd = new Date(f.rev_date);
                    return fd.getDate() === d.getDate() && fd.getMonth() === d.getMonth() && fd.getFullYear() === d.getFullYear();
                  });
                  const count = countObj ? countObj.count : 0;
                  
                  return (
                    <div 
                      key={i} 
                      className={`aspect-square rounded-xl border flex flex-col items-center justify-center transition-all ${
                        count > 0 
                          ? `border-purple-500/40 bg-purple-500/${Math.min(100, count * 20)} shadow-sm cursor-default hover:scale-105` 
                          : 'border-(--border-color) bg-white/30 dark:bg-black/20 opacity-40'
                      }`}
                      title={count > 0 ? `${count} revisions due on ${d.toLocaleDateString()}` : `No revisions on ${d.toLocaleDateString()}`}
                    >
                      <span className="text-[9px] font-bold text-(--muted-fg) uppercase leading-none mb-0.5">
                        {d.toLocaleDateString('en-US', { weekday: 'narrow' })}
                      </span>
                      <span className={`text-xs font-black leading-none ${count > 0 ? 'text-purple-700 dark:text-purple-300' : 'text-transparent'}`}>
                        {count > 0 ? count : '·'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-(--muted)/50 p-4 rounded-xl border border-(--border-color)">
              <h3 className="text-xs font-bold uppercase tracking-wider text-(--fg) mb-2">How it works</h3>
              <p className="text-xs text-(--muted-fg) leading-relaxed">
                When you learn a new topic, mark it as "Learned" on a note or video page. We'll automatically schedule a review for tomorrow. The better you remember it, the longer the interval until the next review!
              </p>
            </div>

          </div>
        </div>
      </div>

      {/* ── Topic Manager Modal ── */}
      {modalFilter && createPortal(
        <div className="fixed inset-0 z-9999 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease-out' }} onClick={() => { setModalFilter(null); document.body.classList.remove('modal-open'); }}>
          <div 
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
                  <BrainCircuit className="w-5 h-5 text-purple-500" />
                  Topic Manager
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">Manage your spaced repetition topics</p>
              </div>
              <button onClick={() => { setModalFilter(null); document.body.classList.remove('modal-open'); }} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Tabs */}
            <div className="px-5 pt-4 pb-0 flex gap-2 shrink-0">
              {([
                { key: 'due' as const, label: 'Due Today', color: 'orange', icon: AlertCircle },
                { key: 'upcoming' as const, label: 'Upcoming', color: 'blue', icon: Clock },
                { key: 'mastered' as const, label: 'Mastered', color: 'emerald', icon: Trophy },
              ]).map(tab => (
                <button 
                  key={tab.key}
                  onClick={() => openTopicManager(tab.key)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border ${
                    modalFilter === tab.key
                      ? tab.color === 'orange' ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/20' 
                      : tab.color === 'blue' ? 'bg-blue-500 text-white border-blue-500 shadow-md shadow-blue-500/20' 
                      : 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-500/20'
                      : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                  }`}
                >
                  <tab.icon className="w-3.5 h-3.5" /> {tab.label}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="px-5 pt-3 shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                <input
                  type="text"
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  placeholder="Search topics..."
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-500/10 transition-all"
                />
              </div>
            </div>

            {/* Topic List */}
            <div className="flex-1 overflow-y-auto p-5 space-y-2 min-h-0">
              {modalLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
                </div>
              ) : (() => {
                const filtered = modalTopics.filter(t => 
                  t.topic_name.toLowerCase().includes(modalSearch.toLowerCase()) ||
                  t.subject_name?.toLowerCase().includes(modalSearch.toLowerCase()) ||
                  t.course_code?.toLowerCase().includes(modalSearch.toLowerCase())
                );
                return filtered.length === 0 ? (
                  <div className="text-center py-16 flex flex-col items-center">
                    <BrainCircuit className="w-12 h-12 text-slate-200 dark:text-slate-700 mb-4" />
                    <p className="text-sm font-semibold text-slate-400">
                      {modalSearch ? 'No topics match your search' : `No ${modalFilter === 'due' ? 'due' : modalFilter === 'upcoming' ? 'upcoming' : 'mastered'} topics`}
                    </p>
                  </div>
                ) : (
                  filtered.map(topic => {
                    const dueDate = new Date(topic.next_revision_at);
                    const today = new Date();
                    const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                    
                    return (
                      <div key={topic.id} className="group flex items-center gap-3 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/50 hover:shadow-md hover:border-slate-200 dark:hover:border-slate-700 transition-all">
                        {/* Color accent */}
                        <div className={`w-1.5 h-12 rounded-full shrink-0 ${
                          modalFilter === 'mastered' ? 'bg-emerald-500' : modalFilter === 'due' ? 'bg-orange-500' : 'bg-blue-500'
                        }`} />
                        
                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          {editingTopicId === topic.id ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={editingName}
                                onChange={(e) => setEditingName(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleRenameTopic(topic.id)}
                                className="flex-1 text-sm font-semibold bg-slate-50 dark:bg-slate-700 border border-purple-300 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-purple-500/20"
                                autoFocus
                              />
                              <button onClick={() => handleRenameTopic(topic.id)} className="p-1.5 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 transition-colors">
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => setEditingTopicId(null)} className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-500 hover:bg-slate-300 transition-colors">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200 line-clamp-1">{topic.topic_name}</h4>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                {topic.subject_name && (
                                  <span className="text-[10px] font-bold text-slate-400 bg-slate-50 dark:bg-slate-700 px-2 py-0.5 rounded-md border border-slate-100 dark:border-slate-600">
                                    {topic.course_code} • {topic.subject_name}
                                  </span>
                                )}
                                {modalFilter === 'upcoming' && (
                                  <span className="text-[10px] font-bold text-blue-500 bg-blue-50 dark:bg-blue-500/10 px-2 py-0.5 rounded-md flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {diffDays === 1 ? 'Tomorrow' : `In ${diffDays} days`}
                                  </span>
                                )}
                                {modalFilter === 'mastered' && (
                                  <span className="text-[10px] font-bold text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded-md flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" /> Mastered
                                  </span>
                                )}
                                {topic.revision_count > 0 && (
                                  <span className="text-[10px] font-bold text-purple-400 bg-purple-50 dark:bg-purple-500/10 px-2 py-0.5 rounded-md">
                                    {topic.revision_count} reviews
                                  </span>
                                )}
                              </div>
                            </>
                          )}
                        </div>

                        {/* Actions */}
                        {editingTopicId !== topic.id && (
                          <div className="shrink-0 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                              onClick={() => { setEditingTopicId(topic.id); setEditingName(topic.topic_name); }}
                              className="p-2 rounded-lg text-slate-400 hover:text-purple-500 hover:bg-purple-50 dark:hover:bg-purple-500/10 transition-colors"
                              title="Rename topic"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => handleDeleteTopic(topic.id)}
                              className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                              title="Delete permanently"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                );
              })()}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
              <span>{modalTopics.length} topic{modalTopics.length !== 1 ? 's' : ''}</span>
              <button onClick={() => { setModalFilter(null); document.body.classList.remove('modal-open'); }} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
