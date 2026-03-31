'use client';

import { useState, useEffect } from 'react';
import { Trophy, Save, Crown, Zap, Loader2, Coins, ArrowUpRight, Sparkles, MessageCircleQuestion, Heart, BookOpen, Flame, Star, Users, Share2, Award, TrendingUp, ChevronDown, ChevronUp } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

interface BadgeStat {
  id: string;
  name: string;
  criteria: string;
  color: string;
  unlockCount: number;
  unlockPercent: number;
  rarity: string;
}

interface TopHolder {
  id: number;
  name: string;
  avatar_url: string | null;
  badgeCount: number;
  reputation: number;
}

const BADGE_ICONS: Record<string, any> = {
  'first-post': MessageCircleQuestion,
  'helper': Heart,
  'scholar': BookOpen,
  'streak-master': Flame,
  'centurion': Trophy,
  'legend': Star,
  'mentor': Users,
  'networker': Share2,
};

const BADGE_GRADIENTS: Record<string, string> = {
  amber: 'from-amber-400 to-orange-500',
  pink: 'from-pink-400 to-rose-500',
  sky: 'from-sky-400 to-blue-500',
  orange: 'from-orange-400 to-red-500',
  yellow: 'from-yellow-400 to-amber-500',
  purple: 'from-purple-400 to-indigo-500',
  teal: 'from-teal-400 to-emerald-500',
  indigo: 'from-indigo-400 to-violet-500',
};

const BADGE_BG: Record<string, string> = {
  amber: 'bg-amber-50 border-amber-200 hover:border-amber-300',
  pink: 'bg-pink-50 border-pink-200 hover:border-pink-300',
  sky: 'bg-sky-50 border-sky-200 hover:border-sky-300',
  orange: 'bg-orange-50 border-orange-200 hover:border-orange-300',
  yellow: 'bg-yellow-50 border-yellow-200 hover:border-yellow-300',
  purple: 'bg-purple-50 border-purple-200 hover:border-purple-300',
  teal: 'bg-teal-50 border-teal-200 hover:border-teal-300',
  indigo: 'bg-indigo-50 border-indigo-200 hover:border-indigo-300',
};

const BADGE_SHADOW: Record<string, string> = {
  amber: 'shadow-amber-500/20',
  pink: 'shadow-pink-500/20',
  sky: 'shadow-sky-500/20',
  orange: 'shadow-orange-500/20',
  yellow: 'shadow-yellow-500/20',
  purple: 'shadow-purple-500/20',
  teal: 'shadow-teal-500/20',
  indigo: 'shadow-indigo-500/20',
};

const RARITY_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  Common: { bg: 'bg-slate-100', text: 'text-slate-600', dot: 'bg-slate-400' },
  Uncommon: { bg: 'bg-green-100', text: 'text-green-700', dot: 'bg-green-500' },
  Rare: { bg: 'bg-blue-100', text: 'text-blue-700', dot: 'bg-blue-500' },
  Epic: { bg: 'bg-purple-100', text: 'text-purple-700', dot: 'bg-purple-500' },
  Legendary: { bg: 'bg-amber-100', text: 'text-amber-700', dot: 'bg-amber-500' },
};

export default function GamificationController() {
  const [points, setPoints] = useState({
    note_upload: 50,
    doubt_ask: 5,
    doubt_answer: 20,
    event_attend: 15,
    daily_login: 2
  });
  const [streakEnabled, setStreakEnabled] = useState(true);
  const [streakThreshold, setStreakThreshold] = useState(3);
  const [animationsEnabled, setAnimationsEnabled] = useState(true);
  const [badgeStats, setBadgeStats] = useState<BadgeStat[]>([]);
  const [topHolders, setTopHolders] = useState<TopHolder[]>([]);
  const [badgeMeta, setBadgeMeta] = useState<{ totalUsers: number; totalBadgesEarned: number; avgBadgesPerUser: string; rarestBadge: { name: string; percent: number } | null }>({ totalUsers: 0, totalBadgesEarned: 0, avgBadgesPerUser: '0', rarestBadge: null });
  const [badgeStudioOpen, setBadgeStudioOpen] = useState(false);
  const [badgeLoading, setBadgeLoading] = useState(false);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch('/api/admin/settings/gamification');
        if (res.ok) {
          const data = await res.json();
          setPoints({
             note_upload: parseInt(data.points_note_upload || '50', 10),
             doubt_ask: parseInt(data.points_doubt_ask || '5', 10),
             doubt_answer: parseInt(data.points_doubt_answer || '20', 10),
             event_attend: parseInt(data.points_event_attend || '15', 10),
             daily_login: parseInt(data.points_daily_login || '2', 10)
          });
          setStreakEnabled(data.streak_multiplier_enabled !== 'false');
          setStreakThreshold(parseInt(data.streak_threshold_days || '3', 10));
          setAnimationsEnabled(data.profile_animations_enabled !== 'false');
        }
      } catch (err) {
        showToast('error', 'Failed to load gamification rules');
      } finally {
        setIsLoading(false);
      }
    }
    loadSettings();
  }, [showToast]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = {
         points_note_upload: points.note_upload.toString(),
         points_doubt_ask: points.doubt_ask.toString(),
         points_doubt_answer: points.doubt_answer.toString(),
         points_event_attend: points.event_attend.toString(),
         points_daily_login: points.daily_login.toString(),
         streak_multiplier_enabled: streakEnabled ? 'true' : 'false',
         streak_threshold_days: streakThreshold.toString(),
         profile_animations_enabled: animationsEnabled ? 'true' : 'false'
      };

      const res = await fetch('/api/admin/settings/gamification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        showToast('success', 'Economy mechanics updated successfully');
      } else {
         throw new Error('Failed to update mechanics');
      }
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePointChange = (key: keyof typeof points, value: string) => {
     const num = parseInt(value, 10);
     if (!isNaN(num)) {
        setPoints(prev => ({ ...prev, [key]: num }));
     } else if (value === '') {
        setPoints(prev => ({ ...prev, [key]: 0 }));
     }
  };

  if (isLoading) {
    return <div className="p-12 text-center text-(--muted-fg) animate-pulse font-medium">Loading Economy Engine...</div>;
  }

  return (
    <div className="fade-in max-w-5xl space-y-8 pb-12 h-full flex flex-col">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
             <Trophy className="w-8 h-8 text-amber-500 fill-amber-500/20" />
             Gamification & Rewards Controller
          </h1>
          <p className="text-(--muted-fg)">Configure the reputation economy and engagement multipliers.</p>
        </div>
        
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="px-6 py-2.5 rounded-xl bg-amber-500 text-white font-bold hover:bg-amber-600 transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 disabled:opacity-50 disabled:cursor-not-allowed border border-amber-400"
        >
          {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          Deploy Economy Changes
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
         {/* Point Allocation Engine */}
         <div className="glass-card p-6 md:p-8 border border-(--border-color) rounded-3xl shadow-sm">
            <div className="flex items-center gap-3 mb-6">
               <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/30">
                  <Coins className="w-6 h-6" />
               </div>
               <div>
                 <h2 className="text-xl font-bold text-slate-800">Point Allocations</h2>
                 <p className="text-sm text-(--muted-fg)">Base reputation earned per action.</p>
               </div>
            </div>

            <div className="space-y-4">
               {[
                 { key: 'note_upload', label: 'Upload Study Material', desc: 'Approved notes, videos, or papers.' },
                 { key: 'doubt_answer', label: 'Answer a Doubt', desc: 'Providing a helpful solution to peer questions.' },
                 { key: 'event_attend', label: 'Attend Campus Event', desc: 'Scanning QR or marking attendance.' },
                 { key: 'doubt_ask', label: 'Ask a Doubt', desc: 'Engaging with the community.' },
                 { key: 'daily_login', label: 'Daily Login', desc: 'Opening the platform each day.' }
               ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-amber-200 transition-colors">
                     <div>
                        <p className="font-bold text-slate-700">{item.label}</p>
                        <p className="text-xs text-slate-500">{item.desc}</p>
                     </div>
                     <div className="relative w-24">
                        <input
                          type="number"
                          value={points[item.key as keyof typeof points]}
                          onChange={(e) => handlePointChange(item.key as keyof typeof points, e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-4 pr-8 text-slate-800 font-bold focus:border-amber-400 focus:ring-1 focus:ring-amber-400 outline-none text-right"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">pt</span>
                     </div>
                  </div>
               ))}
            </div>
         </div>

         {/* Streaks & Multipliers */}
         <div className="space-y-6">
            <div className="glass-card p-6 md:p-8 border border-(--border-color) rounded-3xl shadow-sm relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none group-hover:opacity-10 group-hover:scale-110 transition-all duration-500 text-orange-600">
                  <Zap className="w-32 h-32" />
               </div>

               <div className="flex items-center gap-3 mb-6 relative z-10">
                  <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-orange-400 to-rose-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/30">
                     <Zap className="w-6 h-6 fill-white/20" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-800">Streak Engine</h2>
                    <p className="text-sm text-(--muted-fg)">Multipliers for consecutive usage.</p>
                  </div>
               </div>

               <div className="space-y-6 relative z-10">
                  <label className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 cursor-pointer hover:bg-orange-50/50 transition-colors">
                     <div>
                        <p className="font-bold text-slate-700">Enable Streak Multiplier</p>
                        <p className="text-xs text-slate-500 leading-relaxed max-w-xs mt-1">If enabled, users earn 1.5x reputation points on all activities when they maintain an active daily login streak.</p>
                     </div>
                     <div className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={streakEnabled} onChange={() => setStreakEnabled(!streakEnabled)} />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
                     </div>
                  </label>

                  {streakEnabled && (
                     <div className="p-4 rounded-2xl bg-orange-50 border border-orange-100 animate-in fade-in slide-in-from-top-4">
                        <div className="flex items-center justify-between mb-2">
                           <p className="font-bold text-orange-900">Minimum Streak Threshold</p>
                           <span className="px-2 py-0.5 rounded text-xs font-bold bg-orange-200/50 text-orange-700">{streakThreshold} Days</span>
                        </div>
                        <p className="text-xs text-orange-700/80 mb-4">Users must log in consecutively for this many days before the 1.5x multiplier activates.</p>
                        
                        <input
                           type="range"
                           min="2"
                           max="14"
                           value={streakThreshold}
                           onChange={(e) => setStreakThreshold(parseInt(e.target.value))}
                           className="w-full accent-orange-500"
                        />
                        <div className="flex justify-between text-[10px] font-bold text-orange-400 mt-2 px-1">
                           <span>2d</span>
                           <span>7d</span>
                           <span>14d</span>
                        </div>
                     </div>
                  )}
               </div>
            </div>

             {/* Badge Studio */}
             <div className="glass-card p-6 md:p-8 border border-(--border-color) rounded-4xl shadow-sm relative overflow-hidden group mb-8">
                <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none group-hover:opacity-10 group-hover:scale-110 transition-all duration-700 text-sky-600">
                   <Crown className="w-40 h-40" />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 relative z-10 border-b border-slate-200/50 pb-6">
                   <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-sky-400 to-blue-600 text-white flex items-center justify-center shadow-[0_8px_30px_rgb(56,189,248,0.3)] border border-sky-300">
                         <Crown className="w-7 h-7 drop-shadow-md" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                           Badge Studio
                           <span className="px-2.5 py-1 rounded-md bg-amber-100/80 border border-amber-200 text-[10px] font-black italic text-amber-700 uppercase tracking-widest shadow-sm">Premium</span>
                        </h2>
                        <p className="text-[13px] font-medium text-slate-500 mt-0.5">Community engagement & platform analytics.</p>
                      </div>
                   </div>
                   <button
                     type="button"
                     onClick={async () => {
                       if (!badgeStudioOpen && badgeStats.length === 0) {
                         setBadgeLoading(true);
                         try {
                           const res = await fetch('/api/admin/badges/stats');
                           if (res.ok) {
                             const data = await res.json();
                             setBadgeStats(data.badges || []);
                             setTopHolders(data.topHolders || []);
                             setBadgeMeta({ totalUsers: data.totalUsers, totalBadgesEarned: data.totalBadgesEarned, avgBadgesPerUser: data.avgBadgesPerUser, rarestBadge: data.rarestBadge });
                           }
                         } catch { /* empty */ }
                         finally { setBadgeLoading(false); }
                       }
                       setBadgeStudioOpen(!badgeStudioOpen);
                     }}
                     className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm active:scale-95 ${
                        badgeStudioOpen 
                          ? 'bg-slate-100 border border-slate-200 text-slate-600 hover:bg-slate-200' 
                          : 'bg-linear-to-r from-sky-500 to-blue-600 border border-sky-400 text-white hover:from-sky-400 hover:to-blue-500 hover:shadow-[0_8px_20px_rgb(56,189,248,0.4)]'
                     }`}
                   >
                     {badgeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className={`w-4 h-4 ${!badgeStudioOpen ? 'animate-pulse' : ''}`} />}
                     {badgeStudioOpen ? 'Close Studio' : 'Launch Studio'}
                   </button>
                </div>

                {/* Collapsed preview */}
                {!badgeStudioOpen && (
                   <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="flex -space-x-3">
                         {Object.entries(BADGE_ICONS).map(([key, Icon], idx) => (
                           <div key={key} className={`w-10 h-10 rounded-full bg-white border-2 border-slate-50 shadow-sm flex items-center justify-center relative hover:-translate-y-1 transition-transform cursor-default`} style={{ zIndex: 10 - idx }}>
                             <Icon className="w-4 h-4 text-slate-400" />
                           </div>
                         ))}
                      </div>
                      <p className="text-sm text-slate-500 font-medium">Click <strong className="text-sky-600">Launch Studio</strong> to view real-time global analytics</p>
                   </div>
                )}

                {/* Expanded Badge Studio */}
                {badgeStudioOpen && (
                  <div className="relative z-10 space-y-8 animate-in fade-in slide-in-from-top-4 duration-500">
                    {/* Stats chips */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                       <div className="flex flex-col gap-1 px-5 py-4 rounded-2xl bg-linear-to-br from-indigo-50 to-blue-50 border border-indigo-100/50 shadow-sm hover:-translate-y-1 transition-transform cursor-default">
                          <div className="flex items-center gap-2 mb-2">
                             <div className="p-2 bg-white rounded-lg shadow-sm text-indigo-500 border border-indigo-50"><Award className="w-4 h-4" /></div>
                             <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Total Earned</p>
                          </div>
                          <p className="text-3xl font-black text-indigo-900 leading-none">{badgeMeta.totalBadgesEarned.toLocaleString()}</p>
                       </div>
                       <div className="flex flex-col gap-1 px-5 py-4 rounded-2xl bg-linear-to-br from-emerald-50 to-teal-50 border border-emerald-100/50 shadow-sm hover:-translate-y-1 transition-transform cursor-default">
                          <div className="flex items-center gap-2 mb-2">
                             <div className="p-2 bg-white rounded-lg shadow-sm text-emerald-500 border border-emerald-50"><TrendingUp className="w-4 h-4" /></div>
                             <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Avg Per User</p>
                          </div>
                          <p className="text-3xl font-black text-emerald-900 leading-none">{badgeMeta.avgBadgesPerUser}</p>
                       </div>
                       {badgeMeta.rarestBadge ? (
                         <div className="flex flex-col gap-1 px-5 py-4 rounded-2xl bg-linear-to-br from-amber-50 to-orange-50 border border-amber-100/50 shadow-sm hover:-translate-y-1 transition-transform cursor-default">
                            <div className="flex items-center gap-2 mb-2">
                               <div className="p-2 bg-white rounded-lg shadow-sm text-amber-500 border border-amber-50"><Star className="w-4 h-4" /></div>
                               <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest">Rarest Badge</p>
                            </div>
                            <p className="text-3xl font-black text-amber-900 leading-none truncate" title={badgeMeta.rarestBadge.name}>{badgeMeta.rarestBadge.name}</p>
                            <span className="absolute bottom-4 right-5 text-[11px] font-black text-amber-600/50 uppercase tracking-widest">{badgeMeta.rarestBadge.percent}% unlock</span>
                         </div>
                       ) : (
                         <div className="flex flex-col gap-1 px-5 py-4 rounded-2xl bg-slate-50 border border-slate-100">
                             <div className="p-2 bg-white rounded-lg shadow-sm text-slate-300 border border-slate-100"><Star className="w-4 h-4" /></div>
                             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Rarest Badge</p>
                         </div>
                       )}
                    </div>

                    {/* Badge Grid */}
                    <div className="space-y-4">
                       <h3 className="text-[12px] font-black text-slate-400 uppercase tracking-widest px-1">Global Verification Metrics</h3>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {badgeStats.map((badge) => {
                            const Icon = BADGE_ICONS[badge.id] || Award;
                            const gradient = BADGE_GRADIENTS[badge.color] || 'from-slate-400 to-slate-500';
                            const bgClass = BADGE_BG[badge.color] || 'bg-slate-50 border-slate-200';
                            const shadowClass = BADGE_SHADOW[badge.color] || 'shadow-slate-500/20';
                            const rarity = RARITY_COLORS[badge.rarity] || RARITY_COLORS.Common;
                            const circumference = 2 * Math.PI * 22;
                            const dashOffset = circumference - (badge.unlockPercent / 100) * circumference;

                            return (
                              <div key={badge.id} className={`relative px-5 py-5 rounded-[1.5rem] border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-default group/card ${bgClass}`}>
                                 <div className="flex items-start gap-4 h-full">
                                    {/* Badge Icon (Left) */}
                                    <div className="relative pt-1 shrink-0">
                                       <div className={`absolute -inset-2 bg-linear-to-br ${gradient} opacity-0 group-hover/card:opacity-20 blur-xl transition-opacity duration-500 rounded-full`} />
                                       <div className={`relative w-14 h-14 rounded-[1rem] bg-linear-to-br ${gradient} text-white flex items-center justify-center shadow-lg ${shadowClass} transition-all duration-500 group-hover/card:scale-110 group-hover/card:-rotate-6 border border-white/20`}>
                                          <Icon className="w-7 h-7 drop-shadow-md" />
                                       </div>
                                    </div>
                                    
                                    {/* Info (Right) */}
                                    <div className="flex-1 min-w-0 flex flex-col justify-between h-full pt-0.5">
                                       <div>
                                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                             <h4 className="font-black text-slate-800 text-[16px] truncate tracking-tight shrink-0">{badge.name}</h4>
                                             <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border border-white/50 shadow-sm shrink-0 ${rarity.bg} ${rarity.text}`}>
                                               <span className={`w-1 h-1 rounded-full ${rarity.dot} shadow-sm`} />
                                               {badge.rarity}
                                             </span>
                                          </div>
                                          <p className="text-[13px] text-slate-500 font-medium leading-relaxed mb-4 line-clamp-2">{badge.criteria}</p>
                                       </div>
                                       
                                       <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-200/50">
                                          <div className="flex items-baseline gap-1.5 min-w-0 pr-4">
                                            <p className="text-xl font-black text-slate-800 tabular-nums leading-none tracking-tight truncate">{badge.unlockCount.toLocaleString()}</p>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest shrink-0">Earned</span>
                                          </div>
                                          <div className="relative flex items-center justify-center shrink-0">
                                            <svg width="48" height="48" viewBox="0 0 48 48" className="-rotate-90 group-hover/card:scale-110 transition-transform duration-500 drop-shadow-sm">
                                              <circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" className="text-slate-200/50" strokeWidth="4" />
                                              <circle cx="24" cy="24" r="22" fill="none" stroke={badge.unlockPercent >= 50 ? '#10b981' : badge.unlockPercent >= 25 ? '#3b82f6' : badge.unlockPercent >= 10 ? '#8b5cf6' : badge.unlockPercent >= 5 ? '#eab308' : '#eab308'} strokeWidth="4" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={dashOffset} className="transition-all duration-1000 ease-out drop-shadow-md" />
                                            </svg>
                                            <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-slate-700">{badge.unlockPercent}%</span>
                                          </div>
                                       </div>
                                    </div>
                                 </div>
                              </div>
                            );
                          })}
                       </div>
                    </div>

                    {/* Top Badge Holders */}
                    {topHolders.length > 0 && (
                      <div className="pt-6">
                         <h3 className="text-[12px] font-black text-slate-400 uppercase tracking-widest px-1 mb-4 flex items-center gap-2">
                            <Trophy className="w-3.5 h-3.5 text-amber-500" /> Platinum Contributors
                         </h3>
                         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                           {topHolders.map((holder, idx) => (
                             <div key={holder.id} className="relative flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-100 hover:border-sky-200 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group/holder hover:bg-sky-50/10">
                                <div className={`absolute -top-2 -left-2 w-7 h-7 rounded-xl flex items-center justify-center text-[11px] font-black text-white shadow-md z-20 border-2 border-white transform transition-transform duration-300 group-hover/holder:scale-110 group-hover/holder:-rotate-12 ${
                                  idx === 0 ? 'bg-linear-to-br from-amber-400 to-orange-500' :
                                  idx === 1 ? 'bg-linear-to-br from-slate-300 to-slate-400' :
                                  'bg-linear-to-br from-orange-400 to-amber-600'
                                }`}>
                                  #{idx + 1}
                                </div>
                                <div className="w-12 h-12 rounded-full border-2 border-slate-100 shadow-sm flex items-center justify-center overflow-hidden shrink-0 bg-slate-50 relative z-10 group-hover/holder:border-sky-200 transition-colors">
                                  {holder.avatar_url ? (
                                    <img src={holder.avatar_url} alt={holder.name} className="w-full h-full object-cover" />
                                  ) : (
                                    <span className="text-sm font-black text-slate-400">{holder.name.charAt(0).toUpperCase()}</span>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0 pr-2">
                                  <p className="text-[14px] font-bold text-slate-800 truncate group-hover/holder:text-sky-700 transition-colors">{holder.name}</p>
                                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mt-0.5">{holder.reputation.toLocaleString()} rep</p>
                                </div>
                                <div className="flex flex-col items-center justify-center min-w-[36px] bg-slate-50 rounded-xl p-2.5 border border-slate-100 group-hover/holder:bg-sky-50 group-hover/holder:border-sky-200 transition-colors shadow-sm inner-shadow">
                                  <Award className="w-4 h-4 text-sky-500 mb-0.5" />
                                  <span className="text-[13px] font-black text-sky-700 leading-none">{holder.badgeCount}</span>
                                </div>
                             </div>
                           ))}
                         </div>
                      </div>
                    )}
                  </div>
                )}
             </div>

            <div className="glass-card p-6 border border-(--border-color) rounded-3xl relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none group-hover:opacity-10 transition-all duration-500 text-purple-600">
                  <Crown className="w-32 h-32" />
               </div>
               <div className="flex items-center gap-3 mb-6 relative z-10">
                  <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-purple-400 to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-purple-500/30">
                     <Sparkles className="w-6 h-6 fill-white/20" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-800">Profile Aesthetics</h2>
                    <p className="text-sm text-(--muted-fg)">Control global UI enhancements.</p>
                  </div>
               </div>

               <div className="space-y-6 relative z-10">
                  <label className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 cursor-pointer hover:bg-purple-50/50 transition-colors">
                     <div>
                        <p className="font-bold text-slate-700">Enable Special Profile Animations</p>
                        <p className="text-xs text-slate-500 leading-relaxed max-w-xs mt-1">If enabled, users with high-tier badges will get premium animated borders around their profile avatars (Nanobanana Pro 2 effects).</p>
                     </div>
                     <div className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={animationsEnabled} onChange={() => setAnimationsEnabled(!animationsEnabled)} />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-500"></div>
                     </div>
                  </label>
               </div>
            </div>
         </div>
      </div>
    </div>
  );
}
