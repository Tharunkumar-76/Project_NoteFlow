'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { GraduationCap, User, Lock, Loader2, Eye, EyeOff, ShieldAlert, Clock, AlertTriangle, ShieldX, MessageCircleQuestion } from 'lucide-react';

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function formatSuspensionCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m ${totalSeconds % 60}s`;
}

export default function LoginPage() {
  const router = useRouter();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null);

  // Lockout states
  const [lockoutMode, setLockoutMode] = useState<'none' | 'short' | 'long' | 'ip'>('none');
  const [graceActive, setGraceActive] = useState(false);
  const [isSuspended, setIsSuspended] = useState(false);
  const [suspensionReason, setSuspensionReason] = useState('');
  
  const [lockoutEndTime, setLockoutEndTime] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Countdown tick
  useEffect(() => {
    if (lockoutEndTime === null) {
      setTimeLeft(0);
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    const tick = () => {
      const remaining = lockoutEndTime - Date.now();
      if (remaining <= 0) {
        setTimeLeft(0);
        setLockoutEndTime(null);
        setError('');
        
        if (lockoutMode === 'short') {
          setGraceActive(true);
        }
        setLockoutMode('none');
        setIsSuspended(false);
        
        if (intervalRef.current) clearInterval(intervalRef.current);
      } else {
        setTimeLeft(remaining);
      }
    };

    tick();
    intervalRef.current = setInterval(tick, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [lockoutEndTime, lockoutMode]);

  const showShortLock = lockoutMode === 'short' && !graceActive && timeLeft > 0;
  const showLongLock = lockoutMode === 'long' && timeLeft > 0;
  const showIpLock = lockoutMode === 'ip' && timeLeft > 0;
  const showGrace = graceActive && !showLongLock && !showIpLock && !showShortLock;
  const showSuspended = isSuspended && timeLeft > 0;

  const isFormDisabled = showShortLock || showLongLock || showIpLock || showSuspended;

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (isFormDisabled) return;
    setLoading(true);
    setError('');
    setAttemptsRemaining(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, password, use_grace: graceActive }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.isSuspended) {
          setError('');
          setIsSuspended(true);
          setSuspensionReason(data.suspensionReason || 'Violation of community guidelines');
          setLockoutEndTime(new Date(data.suspendedUntil).getTime());
          setLockoutMode('none');
          setGraceActive(false);
          return;
        }

        setError(data.error || 'Login failed');

        if (res.status === 429 && data.retryAfterMs) {
          setLockoutEndTime(Date.now() + data.retryAfterMs);
          setLockoutMode('ip');
          setGraceActive(false);
        } else if (res.status === 423 && data.retryAfterMs) {
          setLockoutEndTime(Date.now() + data.retryAfterMs);
          if (data.isLongLock) {
            setLockoutMode('long');
          } else if (data.isShortLock) {
            setLockoutMode('short');
          } else {
            setLockoutMode('short'); // fallback
          }
          setGraceActive(false);
        }

        if (data.attemptsRemaining !== undefined) {
          setAttemptsRemaining(data.attemptsRemaining);
        }

        return;
      }

      router.push('/notes');
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [isFormDisabled, userId, password, graceActive, router]);

  const handleContactMentor = () => {
    alert("Mentor contact functionality will be implemented soon.");
  };

  return (
    <div className="min-h-dvh flex w-full bg-(--bg) overflow-hidden selection:bg-(--primary) selection:text-white">
      {/* ── LEFT PANEL (Brand Showcase) hide on mobile ── */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[50%] relative flex-col justify-between p-12 overflow-hidden bg-zinc-950">
        {/* Animated Mesh/Gradient Background overlay */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay z-0" />
        <div className="absolute inset-0 bg-linear-to-br from-indigo-950 via-blue-900/90 to-zinc-950/95 mix-blend-multiply z-0" />
        
        {/* Orbs */}
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-blue-500/20 rounded-full blur-[120px] animate-pulse z-0" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-indigo-500/20 rounded-full blur-[120px] animate-pulse z-0" style={{ animationDuration: '12s', animationDelay: '2s' }} />
        <div className="absolute top-[40%] right-[10%] w-[300px] h-[300px] bg-violet-600/15 rounded-full blur-[100px] animate-pulse z-0" style={{ animationDuration: '10s', animationDelay: '4s' }} />

        {/* Top Header */}
        <div className="relative z-10 flex items-center gap-3 fade-in">
          <div className="flex shrink-0 w-11 h-11 items-center justify-center rounded-xl bg-white shadow-xl p-1 overflow-hidden">
            <Image src="/images/veltech-seal.png" alt="Vel Tech" width={40} height={40} className="w-full h-full object-contain" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">NoteFlow</span>
        </div>

        {/* Center Value Proposition */}
        <div className="relative z-10 max-w-lg mt-auto mb-auto slide-up stagger-1">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-bold tracking-wide uppercase mb-6 shadow-lg backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            Version 2.0
          </span>
          <h1 className="text-5xl xl:text-6xl font-extrabold tracking-tight mb-6 leading-[1.15] text-white">
            Empowering <br />
            <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-300 via-indigo-200 to-white animate-text-gradient">
              Academic Excellence
            </span>
          </h1>
          <p className="text-lg text-indigo-100/70 leading-relaxed">
            The definitive platform for Vel Tech students and faculty. Access premium notes, resolve doubts, and collaborate securely.
          </p>
          
          {/* Glass Stat Card */}
          <div className="mt-12 p-5 rounded-3xl bg-white/5 backdrop-blur-lg border border-white/10 shadow-2xl inline-flex items-center gap-5 animate-float hover:bg-white/10 transition-colors duration-500">
            <div className="flex -space-x-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="w-11 h-11 rounded-full border-2 border-indigo-950 bg-indigo-500 flex items-center justify-center shadow-md overflow-hidden relative">
                  <div className="absolute inset-0 bg-linear-to-tr from-white/10 to-transparent" />
                  <User className="w-5 h-5 text-white/90 relative z-10" />
                </div>
              ))}
              <div className="w-11 h-11 rounded-full border-2 border-indigo-950 bg-linear-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-[11px] font-bold shadow-md text-white">
                10k+
              </div>
            </div>
            <div>
              <p className="text-[15px] font-bold text-white tracking-wide">Join 10,000+ peers</p>
              <p className="text-[13px] text-indigo-200/70 font-medium tracking-wide">Building the future together</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 text-sm text-indigo-200/50 font-medium fade-in stagger-3">
          © {new Date().getFullYear()} NoteFlow. All rights reserved.
        </div>
      </div>

      {/* ── RIGHT PANEL (Auth Form) ── */}
      <div className="flex-1 flex flex-col justify-center relative p-6 sm:p-12 lg:p-16 xl:p-24 overflow-y-auto custom-scrollbar bg-(--bg)">
        {/* Mobile decorative blobs */}
        <div className="lg:hidden absolute top-[10%] left-[10%] w-[300px] h-[300px] bg-(--primary)/10 rounded-full blur-[80px] animate-pulse z-0" style={{ animationDuration: '8s' }} />
        <div className="lg:hidden absolute bottom-[10%] right-[10%] w-[400px] h-[400px] bg-(--accent)/10 rounded-full blur-[100px] animate-pulse z-0" style={{ animationDuration: '10s', animationDelay: '2s' }} />

        <div className="w-full max-w-[420px] mx-auto relative z-10">
          
          {/* Mobile Logo */}
          <div className="lg:hidden flex justify-center mb-10 fade-in">
            <div className="flex shrink-0 w-16 h-16 items-center justify-center rounded-[1.25rem] bg-white shadow-xl p-1.5 overflow-hidden">
              <Image src="/images/veltech-seal.png" alt="Vel Tech" width={56} height={56} className="w-full h-full object-contain" />
            </div>
          </div>

          <div className="text-center mb-10 fade-in slide-up hidden lg:block">
            <h2 className="text-[32px] font-extrabold tracking-tight text-(--fg) mb-2">Welcome back</h2>
            <p className="text-base text-(--muted-fg)">Sign in to your account to continue</p>
          </div>

          {/* ── SUSPENDED LOCKOUT ── */}
          {showSuspended && (
            <div className="mb-8 w-full rounded-2xl overflow-hidden slide-up">
              <div className="bg-linear-to-br from-rose-500/10 to-red-600/10 border border-rose-500/20 p-5 rounded-2xl relative overflow-hidden shadow-sm">
                <div className="absolute inset-0 bg-rose-500/5 backdrop-blur-[2px]" />
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center shrink-0 border border-rose-500/20 shadow-inner">
                      <ShieldX className="w-5 h-5 text-rose-500" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-rose-600 dark:text-rose-400 font-mono tracking-tight uppercase">Access Revoked</p>
                      <p className="text-[13px] font-semibold text-(--fg) mt-0.5">Account Suspended</p>
                    </div>
                  </div>

                  <div className="my-4 py-3 px-4 rounded-xl bg-(--bg) border border-rose-500/10 shadow-sm">
                    <p className="text-[11px] text-rose-500/80 uppercase tracking-widest font-bold mb-1">Reason</p>
                    <p className="text-sm font-medium text-(--fg) leading-relaxed">{suspensionReason}</p>
                  </div>
                  
                  <div className="flex items-center justify-center gap-2 mt-2 py-4 rounded-xl bg-rose-500 text-white shadow-lg shadow-rose-500/20">
                    <Clock className="w-5 h-5 animate-pulse opacity-90" />
                    <span className="text-[20px] font-mono font-bold tracking-wider">
                      {formatSuspensionCountdown(timeLeft)}
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-widest opacity-80 ml-1">left</span>
                  </div>

                  <div className="mt-5 border-t border-rose-500/10 pt-5">
                    <button
                      type="button"
                      onClick={handleContactMentor}
                      className="w-full py-3 bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400 border border-rose-500/20 font-bold rounded-xl text-sm transition-all hover:bg-rose-100 dark:hover:bg-rose-500/20 flex items-center justify-center gap-2 shadow-sm"
                    >
                      <MessageCircleQuestion className="w-4 h-4" />
                      Appeal Suspension
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── LONG LOCKOUT (60 MINS) ── */}
          {showLongLock && (
            <div className="mb-8 w-full rounded-2xl overflow-hidden slide-up">
              <div className="bg-linear-to-br from-red-500/10 to-rose-500/10 border border-red-500/20 p-5 rounded-2xl shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center shrink-0 border border-red-500/20">
                    <ShieldX className="w-5 h-5 text-red-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-red-600 dark:text-red-400">Account Locked (1 Hour)</p>
                    <p className="text-[13px] text-(--muted-fg) mt-0.5 font-medium">Too many failed login attempts</p>
                  </div>
                </div>
                
                <div className="flex items-center justify-center gap-2 mt-3 py-4 rounded-xl bg-(--bg) border border-red-500/10 shadow-sm">
                  <Clock className="w-5 h-5 text-red-500 animate-pulse" />
                  <span className="text-2xl font-mono font-bold tracking-wider text-(--fg)">
                    {formatCountdown(timeLeft)}
                  </span>
                  <span className="text-xs font-semibold text-(--muted-fg) ml-2">remaining</span>
                </div>

                <div className="mt-5 border-t border-red-500/10 pt-5">
                  <p className="text-[13px] text-center text-red-600/80 dark:text-red-400/80 mb-3 font-semibold">
                    If you forgot your password, please:
                  </p>
                  <button
                    type="button"
                    onClick={handleContactMentor}
                    className="w-full py-3 bg-red-500 text-white font-bold rounded-xl text-sm transition-all hover:bg-red-600 shadow-md flex items-center justify-center gap-2"
                  >
                    <MessageCircleQuestion className="w-4 h-4" />
                    Contact your mentor
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── SHORT LOCKOUT (15 MINS) + ONE MORE CHANCE ── */}
          {showShortLock && (
            <div className="mb-8 w-full rounded-2xl overflow-hidden slide-up">
              <div className="bg-linear-to-br from-amber-500/10 to-orange-500/10 border border-amber-500/20 p-5 rounded-2xl shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0 border border-amber-500/20">
                    <ShieldAlert className="w-5 h-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-amber-600 dark:text-amber-400">Temporarily Locked</p>
                    <p className="text-[13px] text-(--muted-fg) mt-0.5 font-medium">Too many failed login attempts</p>
                  </div>
                </div>
                <div className="flex items-center justify-center gap-2 mt-3 py-4 rounded-xl bg-(--bg) border border-amber-500/10 shadow-sm">
                  <Clock className="w-5 h-5 text-amber-500 animate-pulse" />
                  <span className="text-2xl font-mono font-bold tracking-wider text-(--fg)">
                    {formatCountdown(timeLeft)}
                  </span>
                  <span className="text-xs font-semibold text-(--muted-fg) ml-2">remaining</span>
                </div>
                
                <div className="mt-5 pt-4 space-y-3">
                  <p className="text-[13px] text-center leading-relaxed font-bold text-amber-700/80 dark:text-amber-400/80">
                    Need to try again immediately?
                  </p>
                  <button
                    type="button"
                    onClick={() => setGraceActive(true)}
                    className="w-full py-3 bg-amber-50/80 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 border border-amber-500/20 text-amber-600 dark:text-amber-400 font-bold rounded-xl text-sm transition-all shadow-sm flex items-center justify-center hover:scale-[1.02]"
                  >
                    Unlock 4 More Attempts
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── IP LOCKOUT ── */}
          {showIpLock && (
            <div className="mb-8 w-full rounded-2xl overflow-hidden slide-up">
              <div className="bg-linear-to-br from-amber-500/10 to-orange-500/10 border border-amber-500/20 p-5 rounded-2xl shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0 border border-amber-500/20">
                    <ShieldAlert className="w-5 h-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-amber-600 dark:text-amber-400">Too Many Requests</p>
                    <p className="text-[13px] text-(--muted-fg) mt-0.5 font-medium">Please try again later</p>
                  </div>
                </div>
                <div className="flex items-center justify-center gap-2 mt-3 py-4 rounded-xl bg-(--bg) border border-amber-500/10 shadow-sm">
                  <Clock className="w-5 h-5 text-amber-500 animate-pulse" />
                  <span className="text-2xl font-mono font-bold tracking-wider text-(--fg)">
                    {formatCountdown(timeLeft)}
                  </span>
                  <span className="text-xs font-semibold text-(--muted-fg) ml-2">remaining</span>
                </div>
              </div>
            </div>
          )}

          {/* ── GRACE ATTEMPT WARNING ── */}
          {showGrace && (
            <div className="mb-8 w-full rounded-2xl overflow-hidden slide-up">
              <div className="bg-linear-to-r from-orange-500/10 to-red-500/5 border border-orange-500/20 p-4.5 rounded-2xl shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center shrink-0 border border-orange-500/10">
                    <AlertTriangle className="w-5 h-5 text-orange-500 animate-pulse" />
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-orange-600 dark:text-orange-400 tracking-wide uppercase">Extra Chances Unlocked</p>
                    <p className="text-[12px] text-(--muted-fg) mt-1 leading-relaxed font-medium">
                      If you exhaust these, your account lock will extend to <strong>1 full hour</strong>.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── REGULAR ERROR ── */}
          {error && !showShortLock && !showLongLock && !showIpLock && (
            <div className="mb-6 w-full p-4.5 rounded-xl bg-(--destructive)/5 border border-(--destructive)/20 text-(--destructive) text-[13px] font-bold slide-up shadow-sm flex items-center gap-3">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* ── ATTEMPTS REMAINING WARNING ── */}
          {attemptsRemaining !== null && attemptsRemaining > 0 && !showShortLock && !showLongLock && !showIpLock && (
            <div className="mb-5 w-full">
              <div className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-[13px] font-bold shadow-sm">
                <AlertTriangle className="w-4 h-4" />
                <span>{attemptsRemaining} attempt{attemptsRemaining !== 1 ? 's' : ''} remaining before lockout</span>
              </div>
            </div>
          )}

          {/* ── FORM ── */}
          <form onSubmit={handleSubmit} className="space-y-6 w-full fade-in stagger-2">
            <div className="space-y-2.5">
              <label htmlFor="user-id-input" className="block text-sm font-semibold text-(--fg) ml-1 tracking-wide">Student / Faculty ID</label>
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-(--muted-fg) group-focus-within:text-(--primary) transition-colors duration-300" />
                <input
                  id="user-id-input"
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="e.g. VTU33253"
                  required
                  disabled={isFormDisabled}
                  style={{ paddingLeft: '2.85rem', paddingRight: '1rem' }}
                  className="w-full py-3.5 rounded-2xl bg-(--bg) border-2 border-(--border-color) text-(--fg) placeholder:text-(--muted-fg)/60 hover:border-(--muted-fg)/30 focus:border-(--primary) focus:ring-4 focus:ring-(--primary)/10 outline-none transition-all duration-300 text-[15px] shadow-sm disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between ml-1 pr-1">
                <label htmlFor="password-input" className="block text-sm font-semibold text-(--fg) tracking-wide">Password</label>
                {!isFormDisabled && (
                  <button 
                    type="button"
                    onClick={handleContactMentor}
                    className="text-[13px] font-semibold text-(--primary) hover:text-(--accent-fg) transition-colors hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-(--muted-fg) group-focus-within:text-(--primary) transition-colors duration-300" />
                <input
                  id="password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={isFormDisabled}
                  style={{ paddingLeft: '2.85rem', paddingRight: '3.5rem' }}
                  className="w-full py-3.5 rounded-2xl bg-(--bg) border-2 border-(--border-color) text-(--fg) placeholder:text-(--muted-fg)/60 hover:border-(--muted-fg)/30 focus:border-(--primary) focus:ring-4 focus:ring-(--primary)/10 outline-none transition-all duration-300 text-[15px] shadow-sm tracking-wide disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-(--muted-fg) hover:text-(--fg) transition-colors p-1 rounded-full hover:bg-(--muted)/50"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || isFormDisabled}
              id="login-submit-btn"
              className="w-full py-4 mt-4 rounded-2xl bg-linear-to-r from-(--primary) to-(--accent) text-white font-bold text-[15px] hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 btn-press shadow-xl hover:shadow-2xl hover:-translate-y-0.5 flex items-center justify-center gap-2 relative overflow-hidden group tracking-wide"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
              <div className="relative z-10 flex items-center justify-center gap-2">
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : showLongLock ? (
                  <>
                    <ShieldX className="w-5 h-5" />
                    <span>Locked — {formatCountdown(timeLeft)}</span>
                  </>
                ) : showShortLock || showIpLock ? (
                  <>
                    <Lock className="w-5 h-5" />
                    <span>Locked — {formatCountdown(timeLeft)}</span>
                  </>
                ) : (
                  <span>Sign in to NoteFlow</span>
                )}
              </div>
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
