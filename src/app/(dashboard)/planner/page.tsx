'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { 
  Calendar, Clock, CheckCircle2, Circle, Plus, X, ListTodo, Flame, Play, Pause, RotateCcw,
  Coffee, Loader2, Target, BarChart, BookOpen, ChevronRight, ChevronLeft, Trash2, BrainCircuit,
  Sparkles, Maximize2, Minimize2, Volume2, VolumeX, Medal, CalendarSync, Zap, TrendingUp,
  AlertCircle, Star
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import Link from 'next/link';
import FeatureDisabledState from '@/components/ui/FeatureDisabledState';
import { useGamificationStore } from '@/store/useGamificationStore';

interface Goal {
  id: number;
  title: string;
  is_completed: boolean;
  target_date: string | null;
  subject_name?: string;
  course_code?: string;
  priority?: 'HIGH' | 'MEDIUM' | 'LOW'; 
}

interface Plan {
  id: number;
  day_of_week: string;
  start_time: string;
  end_time: string;
  label: string;
  color: string;
  subject_name?: string;
  course_code?: string;
}

interface TrendingFeedItem {
  type: 'note' | 'doubt' | 'video';
  id: number;
  title: string;
  author: string;
  subject: string | null;
  course_code: string | null;
  metric: number;
  metric_label: string;
  link: string;
}

export default function PlannerPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [revisions, setRevisions] = useState<any[]>([]);
  
  // Gamification Zustand Store
  const { 
    currentStreak, 
    todayMinutes, 
    productivityScore, 
    setStreaks, 
    setGoalsProgress, 
    updateProductivityScore 
  } = useGamificationStore();
  
  const [heatmap, setHeatmap] = useState<{ date: string; count: number }[]>([]);
  const [trendingFeed, setTrendingFeed] = useState<TrendingFeedItem[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [featureEnabled, setFeatureEnabled] = useState(true);
  const [newGoalPriority, setNewGoalPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [expandedGoals, setExpandedGoals] = useState<Set<number>>(new Set());
  // Derived Analytics (Local sync to store)
  const completedGoals = goals.filter(g => g.is_completed).length;
  const totalGoals = goals.length;
  const goalProgress = totalGoals === 0 ? 0 : Math.round((completedGoals / totalGoals) * 100);

  useEffect(() => {
    setGoalsProgress(completedGoals, totalGoals);
    updateProductivityScore();
  }, [completedGoals, totalGoals, setGoalsProgress, updateProductivityScore]);

  // Time-based greeting
  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 6) return { text: 'Night Owl Mode', emoji: '🌙', sub: 'Burning the midnight oil? Stay focused!' };
    if (h < 12) return { text: 'Good Morning', emoji: '☀️', sub: 'Fresh start, fresh goals. Make it count!' };
    if (h < 17) return { text: 'Good Afternoon', emoji: '🔥', sub: 'Keep the momentum going strong!' };
    if (h < 21) return { text: 'Good Evening', emoji: '🌅', sub: 'Wind down and review what you achieved.' };
    return { text: 'Night Session', emoji: '🌙', sub: 'Late study? Remember to rest soon!' };
  }, []);

  // Focus on today for timeline
  const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  const [activeDay, setActiveDay] = useState(
    days[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1]
  );

  // New Goal State
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [showGoalForm, setShowGoalForm] = useState(false);

  // New Plan State
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [newPlanLabel, setNewPlanLabel] = useState('');
  const [newPlanStart, setNewPlanStart] = useState('09:00');
  const [newPlanEnd, setNewPlanEnd] = useState('10:00');
  const [newPlanColor, setNewPlanColor] = useState('#6366f1');
  const [creatingPlan, setCreatingPlan] = useState(false);

  const [pomoMode, setPomoMode] = useState<'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK' | 'REVISION_RATING'>('FOCUS');
  const [pomoTimeLeft, setPomoTimeLeft] = useState(25 * 60);
  const [pomoActive, setPomoActive] = useState(false);
  const [pomoEndTime, setPomoEndTime] = useState<number | null>(null);
  const [activeFocusPlan, setActiveFocusPlan] = useState<Plan | null>(null);
  const [activeFocusRevision, setActiveFocusRevision] = useState<any>(null);
  const [submittingRevision, setSubmittingRevision] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Dynamic Time for Scheduling
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  useEffect(() => {
     setCurrentTime(new Date());
     const interval = setInterval(() => setCurrentTime(new Date()), 60000);
     return () => clearInterval(interval);
  }, []);

  const isBlockActive = (startStr: string, endStr: string) => {
      if (!currentTime) return false;
      const now = currentTime;
      const todayStr = days[now.getDay() === 0 ? 6 : now.getDay() - 1];
      if (activeDay !== todayStr) return false;
      
      const currentTotalMins = now.getHours() * 60 + now.getMinutes();
      const [sH, sM] = startStr.split(':').map(Number);
      const [eH, eM] = endStr.split(':').map(Number);
      
      return currentTotalMins >= (sH * 60 + sM) && currentTotalMins <= (eH * 60 + eM);
  };

  // Advanced Pomodoro State
  const [zenMode, setZenMode] = useState(false);
  const [ambientSound, setAmbientSound] = useState<'NONE' | 'RAIN' | 'CAFE' | 'NOISE'>('NONE');
  const [volume, setVolume] = useState(0.5);
  const [showAmbientMenu, setShowAmbientMenu] = useState(false);
  const ambientCtxRef = useRef<any>(null);
  const ambientOscRef = useRef<any>(null);
  const ambientGainRef = useRef<any>(null);

  // Web Audio API Bell Sound
  const playBell = useCallback(() => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime); // 600Hz tone
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 1.5);
      
      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 2);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 2);
    } catch (e) {
      console.error("Audio play failed", e);
    }
  }, []);

  // Ambient Sound Logic (Procedural Generation)
  const stopAmbient = useCallback(() => {
    if (ambientOscRef.current) {
      ambientOscRef.current.stop();
      ambientOscRef.current.disconnect();
      ambientOscRef.current = null;
    }
    if (ambientCtxRef.current) {
      if (ambientCtxRef.current.state === 'running') {
        ambientCtxRef.current.suspend();
      }
    }
  }, []);

  const playAmbient = useCallback((type: 'RAIN' | 'CAFE' | 'NOISE', vol: number) => {
    stopAmbient();
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!ambientCtxRef.current) ambientCtxRef.current = new AudioContext();
      const ctx = ambientCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const bufferSize = ctx.sampleRate * 2; // 2 seconds of buffer
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);

      if (type === 'NOISE' || type === 'RAIN') {
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1; 
        }
      } else if (type === 'CAFE') {
        // Simple low frequency hum for cafe
        for (let i = 0; i < bufferSize; i++) {
          output[i] = (Math.random() * 2 - 1) * 0.5 + Math.sin(i * 0.01) * 0.5;
        }
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = buffer;
      whiteNoise.loop = true;

      // Filter to shape the noise
      const filter = ctx.createBiquadFilter();
      if (type === 'RAIN') {
        filter.type = 'lowpass';
        filter.frequency.value = 800;
      } else if (type === 'CAFE') {
        filter.type = 'bandpass';
        filter.frequency.value = 400;
        filter.Q.value = 0.5;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 3000;
      }

      const gainNode = ctx.createGain();
      gainNode.gain.value = vol;
      ambientGainRef.current = gainNode;

      whiteNoise.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);
      whiteNoise.start();

      ambientOscRef.current = whiteNoise;
    } catch (e) {
      console.error("Ambient audio failed", e);
    }
  }, [stopAmbient]);

  useEffect(() => {
    if (ambientSound === 'NONE') {
      stopAmbient();
    } else {
      playAmbient(ambientSound, volume);
    }
  }, [ambientSound, volume, stopAmbient, playAmbient]);

  useEffect(() => {
    return () => stopAmbient(); // Cleanup on unmount
  }, [stopAmbient]);

  const fetchData = useCallback(async () => {
    try {
      const [goalsRes, schRes, strRes, heatmapRes, settingsRes] = await Promise.all([
        fetch('/api/planner/goals'),
        fetch('/api/planner/schedule'),
        fetch('/api/planner/streaks'),
        fetch('/api/analytics/streaks'),
        fetch('/api/admin/settings')
      ]);

      if (goalsRes.ok) {
        const data = await goalsRes.json();
        setGoals(data.goals || []);
      }
      if (schRes.ok) {
        const data = await schRes.json();
        setPlans(data.plans || []);
        setRevisions(data.revisions || []);
      }
      if (strRes.ok) {
        const data = await strRes.json();
        setStreaks(data);
      }
      if (heatmapRes.ok) {
        const data = await heatmapRes.json();
        setHeatmap(data.heatmap || []);
      }
      if (settingsRes.ok) {
        const data = await settingsRes.json();
        setFeatureEnabled(data.enable_planner !== false);
      }
    } catch {}
    setLoading(false);

    // Fetch Trending Feed separately (non-blocking)
    try {
      const tRes = await fetch('/api/planner/trending');
      if (tRes.ok) {
        const data = await tRes.json();
        setTrendingFeed(data.feed || []);
      }
    } catch {}
    setTrendingLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Pomodoro Logic with absolute End Time tracking
  useEffect(() => {
    if (pomoActive && pomoEndTime) {
      timerRef.current = setInterval(() => {
        const remaining = Math.max(0, Math.floor((pomoEndTime - Date.now()) / 1000));
        setPomoTimeLeft(remaining);
        if (remaining <= 0) {
          handlePomoComplete();
        }
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [pomoActive, pomoEndTime]);

  const handlePomoComplete = async () => {
    setPomoActive(false);
    if (timerRef.current) clearInterval(timerRef.current);
    playBell(); // Advanced feature: Audio alert
    
    if (pomoMode === 'FOCUS') {
      // Log session
      try {
        await fetch('/api/planner/pomodoro', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ durationMinutes: 25 })
        });
        
        // Refresh streaks to update minutes & streak count
        fetchData();
        
        if (activeFocusRevision) {
          setPomoMode('REVISION_RATING');
          setPomoTimeLeft(0);
        } else {
          setPomoMode('SHORT_BREAK');
          setPomoTimeLeft(5 * 60);
        }
      } catch {}
    } else if (pomoMode !== 'REVISION_RATING') {
      setPomoMode('FOCUS');
      setPomoTimeLeft(25 * 60);
    }
  };

  const handleRevisionComplete = async (confidence: number) => {
    if (!activeFocusRevision || submittingRevision) return;
    setSubmittingRevision(true);
    try {
      const res = await fetch('/api/revision/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topicId: activeFocusRevision.id, confidence })
      });
      if (res.ok) {
        setRevisions(revisions.filter(r => r.id !== activeFocusRevision.id));
        setActiveFocusRevision(null);
        setPomoMode('SHORT_BREAK');
        setPomoTimeLeft(5 * 60);
      }
    } catch {}
    setSubmittingRevision(false);
  };

  const handleDismissRevision = async (topicId: number) => {
    try {
      await fetch('/api/revision/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topicId, confidence: 5 })
      });
      setRevisions(revisions.filter(r => r.id !== topicId));
      fetchData();
    } catch {}
  };

  const toggleTimer = () => {
    if (!pomoActive) {
      setPomoEndTime(Date.now() + pomoTimeLeft * 1000);
      setPomoActive(true);
    } else {
      setPomoActive(false);
      setPomoEndTime(null);
    }
  };

  const resetTimer = () => {
    setPomoActive(false);
    setPomoEndTime(null);
    if (pomoMode === 'FOCUS') setPomoTimeLeft(25 * 60);
    else if (pomoMode === 'SHORT_BREAK') setPomoTimeLeft(5 * 60);
    else setPomoTimeLeft(15 * 60);
  };
  const setMode = (mode: 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK') => {
    setPomoActive(false);
    setPomoEndTime(null);
    setPomoMode(mode);
    if (mode === 'FOCUS') setPomoTimeLeft(25 * 60);
    else if (mode === 'SHORT_BREAK') setPomoTimeLeft(5 * 60);
    else setPomoTimeLeft(15 * 60);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Goals Logic
  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    
    // Simulate NLP Parsing 
    let priority: 'HIGH' | 'MEDIUM' | 'LOW' = 'MEDIUM';
    let cleanTitle = newGoalTitle.trim();
    const lowerTitle = cleanTitle.toLowerCase();
    
    if (lowerTitle.includes('high priority') || lowerTitle.includes('!high')) {
       priority = 'HIGH';
       cleanTitle = cleanTitle.replace(/high priority|!high/i, '').trim();
    } else if (lowerTitle.includes('low priority') || lowerTitle.includes('!low')) {
       priority = 'LOW';
       cleanTitle = cleanTitle.replace(/low priority|!low/i, '').trim();
    }

    try {
      // In a real app we would send priority to API. We just simulate it in UI if API doesn't support it yet
      const res = await fetch('/api/planner/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: cleanTitle })
      });
      if (res.ok) {
        setNewGoalTitle('');
        setShowGoalForm(false);
        // Optimistic UI update or re-fetch. Re-fetch might clear priority if not in DB.
        // We will just re-fetch for now, assuming standard goals.
        fetchData();
      }
    } catch {}
  };

  const toggleGoal = async (id: number, currentStatus: boolean) => {
    setGoals(goals.map(g => g.id === id ? { ...g, is_completed: !currentStatus } : g));
    try {
      await fetch('/api/planner/goals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isCompleted: !currentStatus })
      });
      fetchData();
    } catch {}
  };

  const deleteGoal = async (id: number) => {
    setGoals(goals.filter(g => g.id !== id));
    try {
      await fetch(`/api/planner/goals?id=${id}`, { method: 'DELETE' });
    } catch {}
  };

  const handleAddPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlanLabel.trim() || creatingPlan) return;
    setCreatingPlan(true);
    try {
      const res = await fetch('/api/planner/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dayOfWeek: activeDay,
          startTime: newPlanStart,
          endTime: newPlanEnd,
          label: newPlanLabel.trim(),
          color: newPlanColor,
          subjectId: null
        })
      });
      if (res.ok) {
        setNewPlanLabel('');
        setShowPlanForm(false);
        fetchData();
      }
    } catch {}
    setCreatingPlan(false);
  };

  const deletePlan = async (id: number) => {
    setPlans(plans.filter(p => p.id !== id));
    try {
      await fetch(`/api/planner/schedule?id=${id}`, { method: 'DELETE' });
    } catch {}
  };

  const handleClearDay = async () => {
    if (!confirm(`Are you sure you want to delete all plans for ${activeDay}?`)) return;
    const idsToDrop = activeDayPlans.map(p => p.id);
    setPlans(plans.filter(p => !idsToDrop.includes(p.id)));
    try {
      await Promise.all(idsToDrop.map(id => fetch(`/api/planner/schedule?id=${id}`, { method: 'DELETE' })));
    } catch {}
  };

  const activeDayPlans = plans.filter(p => p.day_of_week === activeDay);

  const activeDayRevisions = revisions.filter(r => {
    let dateObj;
    if (typeof r.next_revision_at === 'string') {
      const parts = r.next_revision_at.split(/[-T]/);
      dateObj = new Date(parseInt(parts[0]), parseInt(parts[1])-1, parseInt(parts[2]));
    } else {
      dateObj = new Date(r.next_revision_at);
    }
    
    const now = new Date();
    now.setHours(0,0,0,0);
    const todayName = days[now.getDay() === 0 ? 6 : now.getDay() - 1]; // standard array mapping
    // But wait, our 'days' array is: ['MONDAY', 'TUESDAY', ... , 'SUNDAY']
    // getDay() gives 0 for Sunday
    const getOurDayName = (d: Date) => days[d.getDay() === 0 ? 6 : d.getDay() - 1];
    
    if (dateObj < now) {
      // Overdue -> show today
      return activeDay === getOurDayName(now); 
    }
    return getOurDayName(dateObj) === activeDay;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-(--primary)" />
      </div>
    );
  }

  if (!featureEnabled) return <FeatureDisabledState featureName="Study Planner" />;

  return (
    <div className="space-y-8 fade-in pb-10 max-w-7xl mx-auto">
      {/* ====== PREMIUM HERO DASHBOARD ====== */}
      <div className="relative overflow-hidden rounded-3xl border border-white/60 p-8 md:p-10 slide-up flex flex-col md:flex-row gap-8 justify-between" style={{ background: 'linear-gradient(135deg, #f0f4ff 0%, #e8f0fe 25%, #f5f0ff 50%, #fef9f0 75%, #f0f8ff 100%)' }}>
        {/* Animated floating orbs */}
        <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-linear-to-br from-blue-400/15 to-purple-400/10 blur-3xl animate-pulse" style={{ animationDuration: '4s' }} />
        <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-linear-to-tr from-emerald-400/10 to-cyan-400/10 blur-3xl animate-pulse" style={{ animationDuration: '6s', animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-linear-to-r from-violet-300/5 to-rose-300/5 blur-3xl" />
        
        <div className="relative z-10 flex-1 space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/70 backdrop-blur-md text-(--primary) text-xs font-bold tracking-wide uppercase shadow-sm border border-white/80">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            Study Planner
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
            <span className="bg-clip-text text-transparent bg-[linear-gradient(135deg,#1e293b,#3b82f6,#8b5cf6)] animate-text-gradient bg-size-[200%_auto]">{greeting.text}</span>
            <span className="ml-3 text-3xl">{greeting.emoji}</span>
          </h1>
          <p className="text-slate-500 max-w-md text-sm md:text-base leading-relaxed font-medium">
            {greeting.sub}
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
          {/* Productivity Score */}
          <div className="relative group p-6 rounded-2xl flex flex-col items-center justify-center min-w-[130px] bg-white/70 backdrop-blur-xl border border-white/80 shadow-lg shadow-blue-500/5 hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300 hover:-translate-y-1">
            <div className="absolute inset-0 rounded-2xl bg-linear-to-br from-amber-500/5 to-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="w-10 h-10 rounded-xl bg-linear-to-br from-amber-400 to-orange-500 flex items-center justify-center mb-2 shadow-lg shadow-amber-500/30">
              <Medal className="w-5 h-5 text-white" />
            </div>
            <div className="text-3xl font-black text-slate-800 tabular-nums leading-none">{productivityScore}</div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mt-1">Prod. Score</div>
          </div>

          {/* Goal Progress Ring */}
          <div className="relative group p-6 rounded-2xl flex items-center justify-center gap-4 bg-white/70 backdrop-blur-xl border border-white/80 shadow-lg shadow-indigo-500/5 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-300 hover:-translate-y-1">
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="32" cy="32" r="28" stroke="#e2e8f0" strokeWidth="5" fill="transparent" />
                <circle cx="32" cy="32" r="28" stroke="url(#goalGrad)" strokeWidth="5" fill="transparent" strokeDasharray="175" strokeDashoffset={175 - (175 * goalProgress) / 100} className="transition-all duration-1000 ease-out" strokeLinecap="round" />
                <defs><linearGradient id="goalGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#6366f1" /><stop offset="100%" stopColor="#8b5cf6" /></linearGradient></defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-sm font-black text-slate-800">
                {goalProgress}%
              </div>
            </div>
            <div className="flex flex-col justify-center">
              <div className="text-sm font-bold text-slate-800 leading-tight">Daily Goals</div>
              <div className="text-xs text-slate-400 font-semibold mt-1">{completedGoals} of {totalGoals} done</div>
            </div>
          </div>
          
          {/* Mini Calendar heatmap */}
          <div className="relative group p-5 rounded-2xl hidden lg:flex flex-col gap-2.5 bg-white/70 backdrop-blur-xl border border-white/80 shadow-lg shadow-emerald-500/5 hover:shadow-xl hover:shadow-emerald-500/10 transition-all duration-300 hover:-translate-y-1 shrink-0">
             <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5"><CalendarSync className="w-3 h-3 text-emerald-500" /> Focus Map</div>
             <div className="grid grid-cols-7 gap-1.5">
               {Array.from({length: 14}).map((_, i) => {
                 const d = new Date();
                 d.setDate(d.getDate() - (13 - i));
                 const dStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
                 const entry = heatmap.find(h => h.date === dStr);
                 const count = entry ? entry.count : 0;
                 const intensity = count === 0 ? 'bg-slate-100' : count <= 2 ? 'bg-emerald-300' : count <= 5 ? 'bg-emerald-500' : 'bg-emerald-600';
                 return (
                   <div key={i} className={`w-3.5 h-3.5 rounded-[3px] ${intensity} transition-all hover:scale-125 cursor-default`} title={`${dStr}: ${count} activities`} />
                 );
               })}
             </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column - Pomodoro & Stats */}
        <div className={`lg:col-span-3 space-y-6 slide-up ${zenMode ? 'fixed inset-0 z-50 bg-(--bg) p-8 lg:p-12 overflow-y-auto w-full h-full flex flex-col justify-center items-center' : ''}`} style={{ animationDelay: '100ms' }}>
          
          {/* Pomodoro Timer */}
          <div className={`rounded-3xl border border-white/60 p-8 relative overflow-hidden group shadow-xl transition-all duration-500 w-full ${zenMode ? 'max-w-2xl mx-auto ring-4 ring-indigo-500/20' : ''}`} style={{ background: pomoActive ? 'linear-gradient(135deg, #fef2f2 0%, #fff1f2 50%, #fef2f2 100%)' : 'linear-gradient(135deg, #ffffff 0%, #f8faff 50%, #f5f0ff 100%)' }}>
            {/* Ambient animated glows */}
            <div className={`absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl -mr-20 -mt-20 transition-all duration-1000 ${pomoActive ? 'bg-red-400/15 scale-150 animate-pulse' : 'bg-indigo-400/8 group-hover:scale-110'}`} />
            <div className={`absolute bottom-0 left-0 w-48 h-48 rounded-full blur-3xl -ml-10 -mb-10 transition-all duration-1000 ${pomoActive ? 'bg-orange-400/15 scale-125 animate-pulse' : 'bg-transparent'}`} style={{ animationDuration: '3s' }} />
            
            <div className="flex items-center justify-between mb-8 relative z-10">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl text-white shadow-lg transition-all duration-300 ${pomoActive ? 'bg-linear-to-br from-red-500 to-orange-500 shadow-red-500/30 scale-110' : 'bg-linear-to-br from-indigo-500 to-blue-600 shadow-indigo-500/30'}`}>
                   <Clock className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">Focus Engine</h3>
              </div>
              <div className="flex gap-1 p-1 bg-white/70 rounded-xl backdrop-blur-md border border-slate-200/50 shadow-sm">
                <button 
                  onClick={() => setMode('FOCUS')}
                  className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${pomoMode === 'FOCUS' ? 'bg-linear-to-r from-indigo-500 to-blue-500 text-white shadow-md shadow-indigo-500/25' : 'text-slate-400 hover:text-slate-700'}`}
                >
                  Focus
                </button>
                <button 
                  onClick={() => setMode('SHORT_BREAK')}
                  className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${pomoMode === 'SHORT_BREAK' ? 'bg-linear-to-r from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/25' : 'text-slate-400 hover:text-slate-700'}`}
                >
                  Break
                </button>
              </div>
            </div>

            <div className="text-center py-6 relative z-10">
              {/* SVG Circular Progress Ring OR Revision Rating UI */}
              {pomoMode === 'REVISION_RATING' ? (
                <div className="mx-auto max-w-sm mb-6 bg-white/50 backdrop-blur-md rounded-2xl p-6 border border-purple-500/30 shadow-xl slide-down">
                  <h3 className="text-sm font-bold text-slate-800 mb-2">How well did you remember <span className="text-purple-600">{activeFocusRevision?.topic_name}</span>?</h3>
                  <div className="grid grid-cols-5 gap-2 mt-4">
                    {[
                      { val: 1, emj: '😭', lbl: 'Forgot', col: 'text-red-500', bg: 'bg-red-50 hover:bg-red-100 border-red-500/20' },
                      { val: 2, emj: '😕', lbl: 'Hard', col: 'text-orange-500', bg: 'bg-orange-50 hover:bg-orange-100 border-orange-500/20' },
                      { val: 3, emj: '😐', lbl: 'Good', col: 'text-yellow-600', bg: 'bg-yellow-50 hover:bg-yellow-100 border-yellow-500/20' },
                      { val: 4, emj: '😁', lbl: 'Easy', col: 'text-emerald-500', bg: 'bg-emerald-50 hover:bg-emerald-100 border-emerald-500/20' },
                      { val: 5, emj: '😎', lbl: 'Mastered', col: 'text-blue-500', bg: 'bg-blue-50 hover:bg-blue-100 border-blue-500/20' },
                    ].map(btn => (
                      <button key={btn.val} onClick={() => handleRevisionComplete(btn.val)} disabled={submittingRevision} className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all hover:-translate-y-1 disabled:opacity-50 ${btn.bg} ${btn.col}`}>
                        <span className="text-xl sm:text-2xl mb-1 drop-shadow-sm">{btn.emj}</span>
                        <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wide">{btn.lbl}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (() => {
                const totalSec = pomoMode === 'FOCUS' ? 25 * 60 : pomoMode === 'SHORT_BREAK' ? 5 * 60 : 15 * 60;
                const progress = ((totalSec - pomoTimeLeft) / totalSec) * 100;
                const radius = 110;
                const circumference = 2 * Math.PI * radius;
                const offset = circumference - (circumference * progress) / 100;
                return (
                  <div className="relative inline-flex items-center justify-center mx-auto mb-8">
                    <svg width="250" height="250" className="transform -rotate-90">
                      <circle cx="125" cy="125" r={radius} stroke="#e2e8f0" strokeWidth="8" fill="transparent" />
                      <circle cx="125" cy="125" r={radius} stroke={`url(#timerGrad)`} strokeWidth="8" fill="transparent" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" className="transition-all duration-1000 ease-linear" />
                      <defs>
                        <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor={pomoActive ? '#ef4444' : '#6366f1'} />
                          <stop offset="100%" stopColor={pomoActive ? '#f97316' : '#8b5cf6'} />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <div className={`text-6xl sm:text-7xl font-black text-slate-800 tracking-tighter font-mono transition-transform duration-500 ${pomoActive ? 'scale-105' : ''}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatTime(pomoTimeLeft)}
                      </div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-2">{pomoMode === 'FOCUS' ? 'Deep Focus' : 'Take a Break'}</div>
                    </div>
                  </div>
                );
              })()}
              
              <div className="flex items-center justify-center gap-5">
                <button
                  onClick={toggleTimer}
                  className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 ${
                    pomoActive ? 'bg-linear-to-br from-red-500 to-orange-500 shadow-red-500/30 ring-4 ring-red-500/15' : 'bg-linear-to-br from-indigo-500 to-blue-600 shadow-indigo-500/30 ring-4 ring-indigo-500/15'
                  }`}
                >
                  {pomoActive ? <Pause className="w-7 h-7 fill-current" /> : <Play className="w-7 h-7 fill-current ml-1" />}
                </button>
                <button
                  onClick={resetTimer}
                  className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:border-slate-300 transition-all shadow-sm"
                  title="Reset Timer"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Advanced Timer Controls Footer */}
            <div className="mt-8 pt-5 border-t border-(--border-color)/50 flex items-center justify-between relative z-10 w-full">
              {/* Ambient Sound Control */}
              <div className="relative">
                <button 
                  onClick={() => setShowAmbientMenu(!showAmbientMenu)}
                  className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider px-3 py-2 rounded-lg transition-colors ${ambientSound !== 'NONE' ? 'bg-(--primary)/10 text-(--primary)' : 'hover:bg-(--muted) text-(--muted-fg)'}`}
                >
                  {ambientSound !== 'NONE' ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  Sound: {ambientSound}
                </button>

                {showAmbientMenu && (
                  <div className="absolute bottom-full left-0 mb-2 p-3 bg-white dark:bg-(--glass-bg) rounded-xl border border-(--border-color) shadow-xl w-48 slide-up z-20">
                    <h4 className="text-[10px] uppercase text-(--muted-fg) font-bold mb-2">Ambient Soundscape</h4>
                    <div className="space-y-1 mb-3">
                      {['NONE', 'RAIN', 'CAFE', 'NOISE'].map(snd => (
                        <button key={snd} onClick={() => { setAmbientSound(snd as any); setShowAmbientMenu(false); }} className={`w-full text-left text-xs font-semibold px-2 py-1.5 rounded-md ${ambientSound === snd ? 'bg-(--primary)/10 text-(--primary)' : 'hover:bg-(--muted)'}`}>
                          {snd}
                        </button>
                      ))}
                    </div>
                    {ambientSound !== 'NONE' && (
                       <div>
                         <label className="text-[10px] uppercase text-(--muted-fg) font-bold mb-1 block">Volume</label>
                         <input type="range" min="0" max="1" step="0.1" value={volume} onChange={(e) => setVolume(parseFloat(e.target.value))} className="w-full accent-(--primary)" />
                       </div>
                    )}
                  </div>
                )}
              </div>

              {/* Zen Mode Toggle */}
              <button 
                onClick={() => setZenMode(!zenMode)}
                className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider px-3 py-2 rounded-lg transition-all ${zenMode ? 'bg-(--primary) text-white shadow-md shadow-(--primary)/20' : 'hover:bg-(--muted) text-(--muted-fg)'}`}
                title="Toggle Zen Mode"
              >
                {zenMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                {zenMode ? 'Exit Zen' : 'Zen Mode'}
              </button>
            </div>
            
            {/* Session Log / Active Task */}
            {activeFocusPlan && (
               <div className="mt-4 p-3 bg-(--primary)/5 border border-(--primary)/20 rounded-xl flex items-center gap-3">
                  <Target className="w-4 h-4 text-(--primary) shrink-0" />
                  <div className="flex-1 min-w-0">
                     <p className="text-xs font-bold text-(--primary) uppercase tracking-wide">Currently Linked</p>
                     <p className="text-sm font-semibold text-(--fg) truncate">{activeFocusPlan.label}</p>
                  </div>
                  <button onClick={() => setActiveFocusPlan(null)} className="p-1 rounded-md hover:bg-(--primary)/10 text-(--muted-fg) transition-colors"><X className="w-4 h-4" /></button>
               </div>
            )}
            {activeFocusRevision && (
               <div className="mt-4 p-3 bg-purple-500/5 border border-purple-500/20 rounded-xl flex items-center gap-3">
                  <BrainCircuit className="w-4 h-4 text-purple-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                     <p className="text-xs font-bold text-purple-600 uppercase tracking-wide">Focusing on Revision</p>
                     <p className="text-sm font-semibold text-slate-800 truncate">{activeFocusRevision.topic_name}</p>
                  </div>
                  <button onClick={() => { setActiveFocusRevision(null); if(pomoMode === 'REVISION_RATING') { setMode('SHORT_BREAK'); } }} className="p-1 rounded-md hover:bg-purple-500/10 text-slate-400 transition-colors"><X className="w-4 h-4" /></button>
               </div>
            )}
          </div>

          {/* Streaks Widget */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/60 p-5 flex flex-col items-center justify-center text-center shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5" style={{ background: 'linear-gradient(135deg, #fff7ed 0%, #fff3e6 100%)' }}>
              <div className="w-10 h-10 rounded-xl bg-linear-to-br from-orange-400 to-red-500 flex items-center justify-center mb-3 shadow-lg shadow-orange-500/25">
                <Flame className="w-5 h-5 text-white" />
              </div>
              <div className="text-2xl font-black text-slate-800 tabular-nums">{currentStreak}</div>
              <div className="text-[10px] font-bold text-orange-400 uppercase tracking-wider mt-1">Day Streak</div>
            </div>
            <div className="rounded-2xl border border-white/60 p-5 flex flex-col items-center justify-center text-center shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)' }}>
              <div className="w-10 h-10 rounded-xl bg-linear-to-br from-emerald-400 to-green-600 flex items-center justify-center mb-3 shadow-lg shadow-emerald-500/25">
                <BarChart className="w-5 h-5 text-white" />
              </div>
              <div className="text-2xl font-black text-slate-800 tabular-nums">{todayMinutes}</div>
              <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider mt-1">Focus Mins</div>
            </div>
          </div>

          {/* Goals List */}
          <div className="rounded-3xl border border-white/60 overflow-hidden flex flex-col max-h-[500px] shadow-lg relative bg-white">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, #f8faff, #f5f0ff)' }}>
              <h3 className="font-extrabold text-slate-800 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-linear-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-md shadow-emerald-500/20">
                  <Target className="w-4 h-4 text-white" />
                </div>
                Smart Goals
                {totalGoals > 0 && <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{completedGoals}/{totalGoals}</span>}
              </h3>
              <button 
                onClick={() => setShowGoalForm(!showGoalForm)}
                className="p-2 rounded-xl bg-linear-to-r from-indigo-500 to-blue-500 text-white shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/30 transition-all hover:scale-105 active:scale-95"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {showGoalForm && (
                <form onSubmit={handleAddGoal} className="mb-4 p-4 rounded-2xl border border-indigo-100 shadow-sm" style={{ background: 'linear-gradient(135deg, #f8faff, #f5f0ff)' }}>
                  <p className="text-[10px] text-slate-400 uppercase font-bold mb-3 tracking-wider flex items-center gap-1"><Sparkles className="w-3 h-3" /> New Goal</p>
                  <input
                    type="text"
                    value={newGoalTitle}
                    onChange={(e) => setNewGoalTitle(e.target.value)}
                    placeholder="What do you want to achieve?"
                    className="w-full text-sm bg-white border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 shadow-sm mb-3 transition-all"
                    autoFocus
                  />
                  {/* Priority Pills */}
                  <div className="flex gap-1.5 mb-3 flex-wrap">
                    {(['HIGH', 'MEDIUM', 'LOW'] as const).map(p => (
                      <button key={p} type="button" onClick={() => setNewGoalPriority(p)} className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border ${
                        newGoalPriority === p 
                          ? p === 'HIGH' ? 'bg-red-500 text-white border-red-500 shadow-sm' : p === 'MEDIUM' ? 'bg-amber-500 text-white border-amber-500 shadow-sm' : 'bg-blue-500 text-white border-blue-500 shadow-sm'
                          : 'bg-white text-slate-400 border-slate-200 hover:border-slate-300'
                      }`}>{p}</button>
                    ))}
                  </div>
                  {/* Action Buttons */}
                  <div className="flex gap-2 justify-end">
                    <button type="button" onClick={() => setShowGoalForm(false)} className="px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-slate-600 rounded-lg transition-colors">Cancel</button>
                    <button type="submit" className="px-4 py-1.5 bg-linear-to-r from-indigo-500 to-blue-500 text-white rounded-lg text-xs font-bold shadow-md shadow-indigo-500/20 hover:shadow-lg transition-all">
                      Add Goal
                    </button>
                  </div>
                </form>
              )}

              {goals.length === 0 && !showGoalForm ? (
                <div className="text-center py-12 flex flex-col items-center">
                  <div className="w-16 h-16 rounded-2xl bg-slate-50 flex items-center justify-center mb-4">
                    <Target className="w-8 h-8 text-slate-200" />
                  </div>
                  <p className="text-sm font-semibold text-slate-400">No active goals</p>
                  <p className="text-xs text-slate-300 mt-1">Add one to start leveling up</p>
                  <button onClick={() => setShowGoalForm(true)} className="mt-4 px-4 py-2 bg-linear-to-r from-indigo-500 to-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/20 hover:shadow-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" /> Create First Goal
                  </button>
                  <div className="mt-4 flex flex-col xl:flex-row justify-center gap-2">
                    <button onClick={() => { setNewGoalTitle('Study for 1 Hour'); setShowGoalForm(true); }} className="px-3 py-1.5 rounded-full border border-slate-200 text-[10px] font-bold text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-all text-center">
                      📚 Study 1 Hour
                    </button>
                    <button onClick={() => { setNewGoalTitle('Upload 1 Note'); setShowGoalForm(true); }} className="px-3 py-1.5 rounded-full border border-slate-200 text-[10px] font-bold text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-all text-center">
                      ☁️ Upload Note
                    </button>
                  </div>
                </div>
              ) : (
                goals.map(goal => {
                  const isHigh = goal.priority === 'HIGH' || goal.title.toLowerCase().includes('!high');
                  const isLow = goal.priority === 'LOW' || goal.title.toLowerCase().includes('!low');
                  const borderColor = goal.is_completed ? 'border-emerald-200' : isHigh ? 'border-red-200' : isLow ? 'border-blue-200' : 'border-slate-100';
                  const bgColor = goal.is_completed ? 'bg-emerald-50/50' : 'bg-white';
                  return (
                    <div key={goal.id} className={`group flex items-start gap-3 p-4 rounded-2xl transition-all border shadow-sm hover:shadow-md ${borderColor} ${bgColor}`}>
                      <button 
                        onClick={() => toggleGoal(goal.id, goal.is_completed)}
                        className={`shrink-0 mt-0.5 transition-all hover:scale-110 active:scale-95 ${goal.is_completed ? 'text-emerald-500' : 'text-slate-300 hover:text-indigo-500'}`}
                      >
                        {goal.is_completed ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                      </button>
                      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0 overflow-hidden flex flex-col gap-0.5">
                            <p style={{ overflowWrap: "anywhere" }} className={`text-sm font-medium transition-all ${expandedGoals.has(goal.id) ? '' : 'line-clamp-2'} ${goal.is_completed ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                              {goal.title.replace(/!high|!low/gi, '').trim()}
                            </p>
                            {goal.title.length > 50 && (
                              <button
                                type="button"
                                onClick={() => setExpandedGoals(prev => {
                                  const next = new Set(prev);
                                  if (next.has(goal.id)) next.delete(goal.id); else next.add(goal.id);
                                  return next;
                                })}
                                className="text-[10px] font-bold text-indigo-400 hover:text-indigo-600 self-start transition-colors"
                              >
                                {expandedGoals.has(goal.id) ? 'Show less ↑' : 'Show more ↓'}
                              </button>
                            )}
                          </div>
                          {!goal.is_completed && isHigh && (
                             <span className="shrink-0 px-2 py-0.5 rounded-md bg-linear-to-r from-red-500 to-rose-500 text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">High</span>
                          )}
                          {!goal.is_completed && isLow && (
                             <span className="shrink-0 px-2 py-0.5 rounded-md bg-linear-to-r from-blue-500 to-cyan-500 text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">Low</span>
                          )}
                          {!goal.is_completed && !isHigh && !isLow && (
                             <span className="shrink-0 px-2 py-0.5 rounded-md bg-linear-to-r from-amber-400 to-orange-400 text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">Med</span>
                          )}
                        </div>
                        {goal.subject_name && (
                           <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 bg-slate-50 self-start px-2 py-0.5 rounded-md border border-slate-100">
                             {goal.course_code} • {goal.subject_name}
                           </div>
                        )}
                      </div>
                      <button 
                        onClick={() => deleteGoal(goal.id)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Middle Column - Timetable */}
        <div className="lg:col-span-6 slide-up" style={{ animationDelay: '200ms' }}>
          <div className="glass-card rounded-2xl border border-(--border-color) h-full flex flex-col">
            <div className="p-5 border-b border-(--border-color) flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                Weekly Schedule
                <button 
                  onClick={() => setShowPlanForm(!showPlanForm)}
                  className="p-1.5 rounded-md bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500 hover:text-white transition-colors"
                  title="Add new block"
                >
                  <Plus className="w-4 h-4" />
                </button>
                {activeDayPlans.length > 0 && (
                  <button 
                    onClick={handleClearDay}
                    className="ml-2 p-1.5 rounded-md bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors text-xs font-bold px-3 flex items-center gap-1.5 shadow-sm"
                    title={`Clear ${activeDay}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear Day
                  </button>
                )}
              </h2>
              
              <div className="flex items-center gap-1 overflow-x-auto pb-2 sm:pb-0 scrollbar-hide shrink-0">
                {days.map(day => (
                  <button
                    key={day}
                    onClick={() => setActiveDay(day)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
                      activeDay === day 
                        ? 'bg-(--fg) text-(--bg) shadow-md' 
                        : 'text-(--muted-fg) hover:bg-(--muted) hover:text-(--fg)'
                    }`}
                  >
                    {day.substring(0, 3)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 p-5 overflow-y-auto relative">
              
              {/* Dynamic Focus Context */}
              {activeFocusPlan && pomoMode === 'FOCUS' && (
                <div className="sticky top-0 z-20 w-full text-center slide-down duration-500 mb-6">
                  <span className="bg-(--bg) border border-(--border-color) px-4 py-1.5 rounded-full text-xs font-bold text-(--primary) shadow-md flex items-center justify-center gap-2 mx-auto max-w-max backdrop-blur-md">
                    <Target className="w-3.5 h-3.5" />
                    Focusing on: {activeFocusPlan.label}
                    <button onClick={() => setActiveFocusPlan(null)} className="ml-2 p-0.5 rounded-full hover:bg-(--primary)/10 transition-colors">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                </div>
              )}

              {showPlanForm && (
                <form onSubmit={handleAddPlan} className="mb-6 p-4 glass-card border border-(--border-color) rounded-xl slide-down bg-(--muted)/30">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-semibold text-(--muted-fg) mb-1 uppercase">Title</label>
                      <input type="text" value={newPlanLabel} onChange={(e) => setNewPlanLabel(e.target.value)} required placeholder="Study Math..." className="w-full text-sm bg-white dark:bg-black/20 border border-(--border-color) rounded-lg px-3 py-2 outline-none focus:border-(--primary)" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-(--muted-fg) mb-1 uppercase">Color</label>
                      <div className="flex gap-2">
                        {['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'].map(c => (
                          <button key={c} type="button" onClick={() => setNewPlanColor(c)} className={`w-8 h-8 rounded-lg transition-transform ${newPlanColor === c ? 'scale-110 ring-2 ring-offset-2 ring-(--primary)' : 'hover:scale-110'}`} style={{ backgroundColor: c }} />
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-(--muted-fg) mb-1 uppercase">Start Time</label>
                      <input type="time" value={newPlanStart} onChange={(e) => setNewPlanStart(e.target.value)} required className="w-full text-sm bg-white dark:bg-black/20 border border-(--border-color) rounded-lg px-3 py-2 outline-none focus:border-(--primary)" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-(--muted-fg) mb-1 uppercase">End Time</label>
                      <input type="time" value={newPlanEnd} onChange={(e) => setNewPlanEnd(e.target.value)} required className="w-full text-sm bg-white dark:bg-black/20 border border-(--border-color) rounded-lg px-3 py-2 outline-none focus:border-(--primary)" />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setShowPlanForm(false)} className="px-4 py-2 text-sm font-medium text-(--muted-fg) hover:bg-(--muted) rounded-lg transition-colors">Cancel</button>
                    <button type="submit" disabled={creatingPlan || !newPlanLabel} className="px-4 py-2 text-sm font-medium bg-(--primary) text-white hover:bg-(--primary)/90 disabled:opacity-50 rounded-lg flex items-center gap-2">
                      {creatingPlan ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Add Block
                    </button>
                  </div>
                </form>
              )}

              {activeDayRevisions.length > 0 && (
                <div className="mb-8 space-y-3">
                  <h3 className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider flex items-center gap-2 mb-3">
                    <BrainCircuit className="w-4 h-4 text-purple-500" /> Revisions Due
                  </h3>
                  {activeDayRevisions.map(rev => (
                    <div key={`rev-${rev.id}`} className="glass-card p-3 rounded-xl border border-purple-500/30 bg-purple-500/5 flex items-center justify-between shadow-sm">
                       <div className="min-w-0 pr-4">
                         <h4 className="font-bold text-purple-700 dark:text-purple-400 text-sm line-clamp-1">{rev.topic_name}</h4>
                         <div className="text-xs text-(--muted-fg) font-medium mt-1">
                           {rev.course_code} • {rev.subject_name}
                         </div>
                       </div>
                       <div className="shrink-0 flex items-center gap-2">
                         <button 
                           onClick={() => handleDismissRevision(rev.id)} 
                           className="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors" 
                           title="Dismiss Revision"
                         >
                           <Trash2 className="w-4 h-4" />
                         </button>
                         <button 
                           onClick={() => {
                             setActiveFocusRevision(rev);
                             setActiveFocusPlan(null);
                             setPomoMode('FOCUS');
                             setPomoTimeLeft(25 * 60);
                             window.scrollTo({ top: 0, behavior: 'smooth' });
                           }}
                           className="px-3 py-1.5 bg-purple-500/10 text-purple-600 border border-purple-500/20 text-xs font-bold rounded-lg hover:bg-purple-500/20 transition-colors flex items-center gap-1.5"
                         >
                           <Target className="w-3.5 h-3.5" /> Focus
                         </button>
                         <Link href="/revision" className="px-3 py-1.5 bg-purple-500 text-white text-xs font-bold rounded-lg hover:bg-purple-600 transition-colors">
                           Review
                         </Link>
                       </div>
                    </div>
                  ))}
                </div>
              )}

              {activeDayPlans.length === 0 && !showPlanForm && activeDayRevisions.length === 0 ? (
                <div className="relative z-10 text-center flex flex-col items-center justify-center h-[200px] text-(--muted-fg) p-10 mt-10">
                  <Calendar className="w-12 h-12 mb-4 opacity-20" />
                  <p className="text-sm">No schedule for {activeDay}.</p>
                  <p className="text-xs opacity-70 mt-1">Enjoy your free time or add a study block.</p>
                </div>
              ) : activeDayPlans.length > 0 && (
                <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-linear-to-b before:from-transparent before:via-(--border-color) before:to-transparent">
                  {activeDayPlans.map((plan, idx) => {
                    const isActive = isBlockActive(plan.start_time, plan.end_time);
                    return (
                      <div key={plan.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                        {/* Timeline Dot */}
                        <div className={`flex items-center justify-center w-10 h-10 rounded-full border-4 border-(--bg) shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-lg z-10 transition-transform ${isActive ? 'scale-125 ring-4 ring-orange-500/30' : ''}`} style={{ backgroundColor: plan.color }}>
                          {isActive ? <Flame className="w-4 h-4 text-white animate-pulse" /> : <BookOpen className="w-4 h-4 text-white" />}
                        </div>
                        
                        {/* Card Event */}
                        <div className={`w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] glass-card p-5 rounded-2xl border transition-all duration-300 relative ${isActive ? 'border-orange-500/50 shadow-lg shadow-orange-500/10 bg-linear-to-br from-white to-orange-50/10 dark:from-(--glass-bg) dark:to-orange-500/5 scale-[1.02]' : 'border-(--border-color) shadow-sm hover:shadow-md hover:border-(--primary)/40'}`}>
                          {isActive && (
                            <div className="absolute -inset-0.5 rounded-2xl bg-linear-to-r from-orange-500/20 to-(--primary)/20 blur-sm opacity-50 -z-10 animate-pulse" />
                          )}
                          <div className="flex justify-between items-start mb-2">
                            <h4 className={`font-extrabold text-sm ${isActive ? 'text-orange-500 dark:text-orange-400' : 'text-(--fg)'}`}>{plan.label}</h4>
                            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${isActive ? 'bg-orange-500 flex items-center gap-1 text-white shadow-sm' : 'text-(--muted-fg) bg-(--muted)'}`}>
                              {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />}
                              {plan.start_time.substring(0, 5)} - {plan.end_time.substring(0, 5)}
                            </span>
                          </div>
                          {plan.subject_name && (
                            <div className="text-xs text-(--muted-fg) font-semibold mt-2 flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: plan.color }} />
                              {plan.course_code} • {plan.subject_name}
                            </div>
                          )}
                          <div className={`mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 transition-all opacity-100`}>
                            <button 
                              onClick={() => {
                                setActiveFocusPlan(plan);
                                setPomoMode('FOCUS');
                                setPomoTimeLeft(25 * 60);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }} 
                              className={`px-2 py-1.5 flex items-center gap-1.5 text-xs font-bold rounded-md transition-colors ${isActive ? 'text-orange-500 bg-orange-500/10 hover:bg-orange-500 hover:text-white' : 'text-slate-500 bg-slate-50 hover:text-indigo-600 hover:bg-indigo-50 dark:bg-slate-800/50'}`}
                              title={isActive ? "Hyper-Focus Now" : "Focus on this"}
                            >
                              <Target className="w-3.5 h-3.5" /> Focus
                            </button>
                            <button onClick={() => deletePlan(plan.id)} className="p-1.5 rounded-md text-slate-400 bg-slate-50 hover:text-red-500 hover:bg-red-500/10 dark:bg-slate-800/50" title="Delete block">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Rightmost Column - Trending Feed */}
        <div className="lg:col-span-3 space-y-6 slide-up" style={{ animationDelay: '300ms' }}>
          <div className="glass-card rounded-2xl border border-(--border-color) p-5 flex flex-col min-h-[500px]">
            <div className="flex items-center justify-between mb-4 border-b border-(--border-color)/50 pb-3">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-500" />
                Trending at VelTech
              </h3>
              <span className="text-[10px] font-bold bg-purple-500/10 text-purple-600 px-2 py-0.5 rounded-full">Live</span>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto custom-scrollbar pr-1">
              {trendingLoading ? (
                <div className="flex justify-center items-center h-32">
                  <Loader2 className="w-5 h-5 animate-spin text-(--muted-fg)" />
                </div>
              ) : trendingFeed.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-(--muted-fg)">
                  <Star className="w-8 h-8 mb-2 opacity-20" />
                  <p className="text-xs">Nothing trending yet.</p>
                </div>
              ) : trendingFeed.map((feed, i) => {
                const typeConfig = {
                  note: { label: 'Note', icon: BookOpen, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
                  doubt: { label: 'Doubt', icon: AlertCircle, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
                  video: { label: 'Video', icon: Play, color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
                }[feed.type] || { label: 'Item', icon: Star, color: 'text-slate-500', bg: 'bg-slate-500/10', border: 'border-slate-500/20' };
                const TypeIcon = typeConfig.icon;
                return (
                  <Link key={`${feed.type}-${feed.id}-${i}`} href={feed.link} className={`block p-3.5 rounded-xl border ${typeConfig.border} ${typeConfig.bg} hover:shadow-md transition-all cursor-pointer group`}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${typeConfig.color}`}>
                        <TypeIcon className="w-3 h-3" />
                        {typeConfig.label}
                      </div>
                      {feed.metric > 0 && (
                        <span className={`flex items-center gap-1 text-[10px] font-bold ${typeConfig.color}`}>
                          <Star className="w-2.5 h-2.5" />{feed.metric} {feed.metric_label}
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs font-semibold text-(--fg) line-clamp-2 group-hover:text-(--primary) transition-colors leading-relaxed">{feed.title}</h4>
                    <div className="text-[10px] text-(--muted-fg) mt-2 flex items-center gap-2 flex-wrap">
                      <span className="bg-(--bg) px-1.5 py-0.5 rounded-md border border-(--border-color)/50 font-medium">by {feed.author}</span>
                      {feed.course_code && (
                        <span className="bg-(--bg) px-1.5 py-0.5 rounded-md border border-(--border-color)/50 font-medium">{feed.course_code}</span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
            <Link href="/hub" className="block w-full mt-4 py-2 text-xs font-bold text-center text-(--primary) hover:bg-(--primary)/10 rounded-lg transition-colors border border-transparent hover:border-(--primary)/20">
              Explore Community &rarr;
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
