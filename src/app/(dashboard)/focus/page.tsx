'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Timer, Play, Pause, RotateCcw, Coffee, Flame, BarChart3, Users as UsersIcon, Volume2, VolumeX, CheckCircle2 } from 'lucide-react';

type TimerMode = 'work' | 'short_break' | 'long_break';

const DEFAULTS = { work: 25, short_break: 5, long_break: 15 };
const LS_KEY = 'noteflow_focus_state';

export default function FocusPage() {
  const [mode, setMode] = useState<TimerMode>('work');
  const [timeLeft, setTimeLeft] = useState(DEFAULTS.work * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [activeStudents, setActiveStudents] = useState(0);
  const [todayMinutes, setTodayMinutes] = useState(0);
  const [todaySessions, setTodaySessions] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatRef = useRef<NodeJS.Timeout | null>(null);

  const totalSeconds = DEFAULTS[mode] * 60;
  const progress = ((totalSeconds - timeLeft) / totalSeconds) * 100;

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LS_KEY);
      if (saved) {
        const state = JSON.parse(saved);
        const today = new Date().toISOString().split('T')[0];
        if (state.date === today) {
          setSessionsCompleted(state.sessionsCompleted || 0);
        }
      }
    } catch { /* empty */ }
    fetchStats();
  }, []);

  // Save to localStorage
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    localStorage.setItem(LS_KEY, JSON.stringify({ date: today, sessionsCompleted }));
  }, [sessionsCompleted]);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/focus');
      if (res.ok) {
        const data = await res.json();
        setActiveStudents(data.activeStudents || 0);
        setTodayMinutes(data.todayMinutes || 0);
        setTodaySessions(data.todaySessions || 0);
      }
    } catch { /* ignore */ }
  };

  const sendHeartbeat = useCallback(async (action: string, mins?: number) => {
    try {
      await fetch('/api/focus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, sessionMinutes: mins || DEFAULTS[mode] })
      });
    } catch { /* ignore */ }
  }, [mode]);

  // Timer logic
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            // Timer done
            clearInterval(intervalRef.current!);
            setIsRunning(false);
            
            if (mode === 'work') {
              setSessionsCompleted(s => s + 1);
              sendHeartbeat('complete', DEFAULTS.work);
              // Notify
              if (soundOn && typeof window !== 'undefined') {
                try { new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAB/').play(); } catch {}
              }
              if ('Notification' in window && Notification.permission === 'granted') {
                new Notification('🎉 Focus session complete!', { body: 'Take a well-deserved break.' });
              }
            }
            fetchStats();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, mode, soundOn, sendHeartbeat]);

  // Heartbeat every 30s while running
  useEffect(() => {
    if (isRunning) {
      heartbeatRef.current = setInterval(() => {
        sendHeartbeat('heartbeat');
        fetchStats();
      }, 30000);
    }
    return () => { if (heartbeatRef.current) clearInterval(heartbeatRef.current); };
  }, [isRunning, sendHeartbeat]);

  const startTimer = () => {
    if (timeLeft <= 0) setTimeLeft(DEFAULTS[mode] * 60);
    setIsRunning(true);
    sendHeartbeat('start', DEFAULTS[mode]);
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  };

  const pauseTimer = () => {
    setIsRunning(false);
    sendHeartbeat('stop');
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(DEFAULTS[mode] * 60);
    sendHeartbeat('stop');
  };

  const switchMode = (newMode: TimerMode) => {
    if (isRunning) pauseTimer();
    setMode(newMode);
    setTimeLeft(DEFAULTS[newMode] * 60);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  // SVG ring math
  const radius = 140;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const modeColors: Record<TimerMode, { ring: string; bg: string; text: string }> = {
    work: { ring: '#3b82f6', bg: 'from-blue-500/10 to-indigo-500/10', text: 'text-blue-600' },
    short_break: { ring: '#10b981', bg: 'from-emerald-500/10 to-teal-500/10', text: 'text-emerald-600' },
    long_break: { ring: '#8b5cf6', bg: 'from-violet-500/10 to-purple-500/10', text: 'text-violet-600' },
  };

  return (
    <div className="max-w-5xl mx-auto fade-in pb-16 px-4 md:px-8 space-y-8 font-sans">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-(--fg) tracking-tight flex items-center gap-3">
            <div className="p-2.5 bg-(--primary)/10 rounded-2xl text-(--primary) border border-(--primary)/20">
              <Timer className="w-7 h-7" />
            </div>
            Focus Timer
          </h1>
          <p className="text-(--muted-fg) font-medium mt-2 text-sm">Stay locked in. Your peers are counting on you.</p>
        </div>

        {/* Live Counter */}
        <div className="glass-card px-5 py-3 flex items-center gap-3 animate-pulse" style={{ animationDuration: '3s' }}>
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
          <span className="text-sm font-bold text-(--fg)">
            <span className="text-lg font-black text-emerald-600">{activeStudents}</span> {activeStudents === 1 ? 'student' : 'students'} studying now
          </span>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex bg-(--muted)/30 p-1.5 rounded-2xl border border-(--border-color) shadow-sm max-w-md mx-auto">
        {[
          { id: 'work' as TimerMode, label: 'Focus', icon: Flame },
          { id: 'short_break' as TimerMode, label: 'Short Break', icon: Coffee },
          { id: 'long_break' as TimerMode, label: 'Long Break', icon: Coffee },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => switchMode(tab.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 text-sm font-bold rounded-xl transition-all ${
              mode === tab.id ? 'bg-white text-(--fg) shadow-sm border border-(--border-color)' : 'text-(--muted-fg) hover:text-(--fg)'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" /> {tab.label}
          </button>
        ))}
      </div>

      {/* Timer Ring */}
      <div className="flex flex-col items-center gap-8">
        <div className={`relative w-[320px] h-[320px] md:w-[360px] md:h-[360px] rounded-full bg-linear-to-br ${modeColors[mode].bg} border border-(--border-color) shadow-[0_20px_60px_rgba(0,0,0,0.06)] flex items-center justify-center`}>
          <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 320 320">
            {/* Background ring */}
            <circle cx="160" cy="160" r={radius} fill="none" stroke="var(--border-color)" strokeWidth="6" opacity="0.3" />
            {/* Progress ring */}
            <circle
              cx="160" cy="160" r={radius}
              fill="none"
              stroke={modeColors[mode].ring}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-1000 ease-linear"
              style={{ filter: `drop-shadow(0 0 8px ${modeColors[mode].ring}40)` }}
            />
          </svg>

          {/* Time Display */}
          <div className="relative z-10 text-center">
            <div className={`text-6xl md:text-7xl font-black tabular-nums ${modeColors[mode].text} tracking-tight`}>
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </div>
            <p className="text-xs font-bold text-(--muted-fg) uppercase tracking-widest mt-2">
              {mode === 'work' ? 'Focus Time' : mode === 'short_break' ? 'Short Break' : 'Long Break'}
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-4">
          <button
            onClick={resetTimer}
            className="w-12 h-12 rounded-2xl bg-(--muted)/30 hover:bg-(--muted)/50 text-(--muted-fg) hover:text-(--fg) transition-all flex items-center justify-center border border-(--border-color)"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            onClick={isRunning ? pauseTimer : startTimer}
            className={`w-16 h-16 rounded-full flex items-center justify-center text-white font-bold shadow-xl transition-all active:scale-95 hover:scale-105 ${
              isRunning
                ? 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/30'
                : 'bg-(--primary) hover:bg-blue-700 shadow-(--primary)/30'
            }`}
          >
            {isRunning ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7 ml-0.5" />}
          </button>

          <button
            onClick={() => setSoundOn(!soundOn)}
            className="w-12 h-12 rounded-2xl bg-(--muted)/30 hover:bg-(--muted)/50 text-(--muted-fg) hover:text-(--fg) transition-all flex items-center justify-center border border-(--border-color)"
          >
            {soundOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>

        {/* Session counter */}
        <div className="flex items-center gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className={`w-3 h-3 rounded-full transition-all ${
                i < sessionsCompleted % 4
                  ? 'bg-(--primary) shadow-[0_0_8px_rgba(59,130,246,0.4)]'
                  : 'bg-(--border-color)'
              }`}
            />
          ))}
          <span className="text-xs font-bold text-(--muted-fg) ml-2">Session {(sessionsCompleted % 4) + 1} of 4</span>
        </div>
      </div>

      {/* Today's Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Flame, label: 'Sessions Today', value: todaySessions || sessionsCompleted, color: 'text-orange-500 bg-orange-500/10' },
          { icon: Timer, label: 'Focus Time', value: `${todayMinutes || sessionsCompleted * DEFAULTS.work}m`, color: 'text-blue-500 bg-blue-500/10' },
          { icon: UsersIcon, label: 'Studying Now', value: activeStudents, color: 'text-emerald-500 bg-emerald-500/10' },
          { icon: CheckCircle2, label: 'This Session', value: sessionsCompleted, color: 'text-purple-500 bg-purple-500/10' },
        ].map((stat, idx) => (
          <div key={idx} className="glass-card p-5 text-center group hover:-translate-y-1 transition-all">
            <div className={`w-10 h-10 rounded-xl ${stat.color} flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <div className="text-2xl font-black text-(--fg) tabular-nums">{stat.value}</div>
            <div className="text-[10px] font-bold text-(--muted-fg) uppercase tracking-wider mt-1">{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
