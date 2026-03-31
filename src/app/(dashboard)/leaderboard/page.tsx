'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Trophy, Medal, Crown, Loader2, Share2, ChevronUp, Users, GraduationCap, Flame, Star, ArrowUpRight } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import FeatureDisabledState from '@/components/ui/FeatureDisabledState';

interface RankedUser {
  id: number;
  name: string;
  role: string;
  department: string | null;
  avatar_url: string | null;
  points: number;
}

interface MyRank extends RankedUser {
  rank: number;
  percentile: number;
}

export default function LeaderboardPage() {
  const [rankings, setRankings] = useState<RankedUser[]>([]);
  const [myRank, setMyRank] = useState<MyRank | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'all' | 'month' | 'week'>('all');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'STUDENT' | 'TEACHER'>('ALL');
  const [featureEnabled, setFeatureEnabled] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [settingsRes, lbRes] = await Promise.all([
           fetch('/api/admin/settings'),
           fetch(`/api/leaderboard?period=${period}&role=${roleFilter}`)
        ]);

        if (settingsRes.ok) {
           const settings = await settingsRes.json();
           if (settings.enable_leaderboard === false) {
              setFeatureEnabled(false);
              return;
           }
        }

        if (lbRes.ok) {
           const data = await lbRes.json();
           if (data.success) {
             setRankings(data.rankings);
             setMyRank(data.myRank);
             setTotal(data.total);
           }
        }
      } catch { /* empty */ }
      finally { setLoading(false); }
    };
    fetchData();
  }, [period, roleFilter]);

  const handleShare = () => {
    if (!myRank) return;
    const text = `🏆 I'm ranked #${myRank.rank} on NoteFlow with ${myRank.points} contributor points! Top ${100 - myRank.percentile}% of all users. #NoteFlow #LearningCommunity`;
    if (navigator.share) {
      navigator.share({ title: 'My NoteFlow Score', text });
    } else {
      navigator.clipboard.writeText(text);
      showToast('success', 'Copied!', 'Share text copied to clipboard. Paste it on LinkedIn!');
    }
  };

  const getMedalColor = (rank: number) => {
    if (rank === 1) return { bg: 'from-amber-400 to-yellow-500', border: 'border-amber-300', text: 'text-amber-900', shadow: 'shadow-amber-500/30', icon: Crown };
    if (rank === 2) return { bg: 'from-slate-300 to-slate-400', border: 'border-slate-200', text: 'text-slate-800', shadow: 'shadow-slate-400/30', icon: Medal };
    if (rank === 3) return { bg: 'from-orange-400 to-amber-600', border: 'border-orange-300', text: 'text-orange-900', shadow: 'shadow-orange-500/30', icon: Medal };
    return null;
  };

  const top3 = rankings.slice(0, 3);
  const rest = rankings.slice(3);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-3 sm:px-4 md:px-8 space-y-6 sm:space-y-8 py-6 sm:py-8 w-full">
        {/* Hero Skeleton */}
        <div className="h-[280px] sm:h-[320px] rounded-[2.5rem] bg-(--muted)/30 animate-pulse border border-(--border-color)" />
        
        {/* Filters Skeleton */}
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div className="h-12 w-full sm:w-72 bg-(--muted)/30 animate-pulse rounded-2xl" />
          <div className="h-12 w-full sm:w-80 bg-(--muted)/30 animate-pulse rounded-2xl" />
        </div>
        
        {/* Podium Skeleton */}
        <div className="hidden md:flex justify-center items-end gap-6 h-56 pt-8">
          <div className="w-1/3 max-w-[200px] h-32 bg-(--muted)/30 animate-pulse rounded-2xl" />
          <div className="w-1/3 max-w-[220px] h-44 bg-(--muted)/30 animate-pulse rounded-2xl" />
          <div className="w-1/3 max-w-[200px] h-32 bg-(--muted)/30 animate-pulse rounded-2xl" />
        </div>
        
        {/* Table Skeleton */}
        <div className="glass-card rounded-2xl p-6 space-y-4 border border-(--border-color)">
          <div className="h-6 w-48 bg-(--muted)/30 animate-pulse rounded mb-4" />
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 w-full bg-(--muted)/30 animate-pulse rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!featureEnabled) return <FeatureDisabledState featureName="Leaderboard" />;

  return (
    <div className="max-w-6xl mx-auto fade-in pb-16 px-3 sm:px-4 md:px-8 space-y-6 sm:space-y-8 font-sans">
      
      {/* Hero */}
      <div className="relative rounded-[2.5rem] overflow-hidden bg-(--card) border border-(--border-color) shadow-[0_8px_40px_rgba(0,0,0,0.06)]">
        <div className="absolute inset-0 z-0 opacity-80">
          <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[70%] bg-amber-500/20 blur-[100px] rounded-full mix-blend-multiply animate-pulse" style={{ animationDuration: '10s' }}></div>
          <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[70%] bg-purple-500/20 blur-[120px] rounded-full mix-blend-multiply animate-pulse" style={{ animationDuration: '7s' }}></div>
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080801a_1px,transparent_1px),linear-gradient(to_bottom,#8080801a_1px,transparent_1px)] bg-size-[24px_24px]"></div>
          <div className="absolute inset-0 bg-linear-to-t from-(--card) via-(--card)/90 to-transparent"></div>
        </div>

        <div className="relative z-10 px-4 sm:px-8 md:px-12 py-8 sm:py-12 md:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 sm:gap-8">
            <div className="space-y-3 sm:space-y-4">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-600 bg-amber-500/10 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl border border-amber-500/20">
                <Trophy className="w-4 h-4" /> Campus Rankings
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-(--fg) tracking-tight">
                Leaderboard
              </h1>
              <p className="text-(--muted-fg) text-sm sm:text-lg font-medium max-w-xl">
                Climb the ranks by helping peers, sharing resources, and contributing to the community.
              </p>
            </div>

            {/* My Rank Card */}
            {myRank && (
              <div className="glass-card p-4 sm:p-6 min-w-0 sm:min-w-[280px] relative overflow-hidden group w-full sm:w-auto">
                <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl"></div>
                <div className="flex items-center gap-4 mb-4 relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-black text-xl shadow-lg">
                    #{myRank.rank}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-(--muted-fg) uppercase tracking-wider">Your Rank</p>
                    <p className="text-2xl font-black text-(--fg)">{myRank.points} pts</p>
                  </div>
                </div>
                <div className="flex items-center justify-between relative z-10">
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20">
                    Top {Math.max(1, 100 - myRank.percentile)}%
                  </span>
                  <button onClick={handleShare} className="flex items-center gap-1.5 text-xs font-bold text-(--primary) hover:underline">
                    <Share2 className="w-3.5 h-3.5" /> Share Score
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex w-full sm:w-auto bg-(--muted)/30 p-1.5 rounded-2xl border border-(--border-color) shadow-sm">
          {[
            { id: 'all', label: 'All Time' },
            { id: 'month', label: 'This Month' },
            { id: 'week', label: 'This Week' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setPeriod(tab.id as any)}
              className={`flex-1 sm:flex-none py-2.5 px-5 text-sm font-bold rounded-xl transition-all ${
                period === tab.id ? 'bg-(--bg) text-(--fg) shadow-sm border border-(--border-color)' : 'text-(--muted-fg) hover:text-(--fg)'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex w-full sm:w-auto bg-(--muted)/30 p-1.5 rounded-2xl border border-(--border-color) shadow-sm">
          {[
            { id: 'ALL', label: 'Everyone', icon: Users },
            { id: 'STUDENT', label: 'Students', icon: GraduationCap },
            { id: 'TEACHER', label: 'Teachers', icon: Star }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setRoleFilter(tab.id as any)}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 py-2 px-3 sm:px-4 text-xs sm:text-sm font-bold rounded-xl transition-all ${
                roleFilter === tab.id ? 'bg-(--bg) text-(--fg) shadow-sm border border-(--border-color)' : 'text-(--muted-fg) hover:text-(--fg)'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" /> {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Podium — Top 3 */}
      {top3.length > 0 && (
        <div className="flex items-end justify-center gap-2 sm:gap-4 md:gap-6 py-4 sm:py-8 px-2 sm:px-4">
          {/* 2nd Place */}
          {top3[1] && (
            <Link href={`/profile/${top3[1].id}`} className="flex flex-col items-center w-1/3 max-w-[200px] animate-in slide-in-from-bottom-4 duration-500 group/card cursor-pointer" style={{ animationDelay: '100ms' }}>
              <div className="relative mb-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-linear-to-br from-slate-300 to-slate-400 flex items-center justify-center border-3 sm:border-4 border-white shadow-xl overflow-hidden group-hover/card:scale-105 transition-transform">
                  {top3[1].avatar_url ? (
                    <img src={top3[1].avatar_url} alt={top3[1].name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl sm:text-2xl md:text-3xl font-black text-white">{top3[1].name.charAt(0)}</span>
                  )}
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-slate-400 text-white font-black text-[10px] sm:text-sm flex items-center justify-center border-2 border-white shadow-md">2</div>
              </div>
              <div className="bg-(--card) rounded-xl sm:rounded-2xl border border-(--border-color) p-2.5 sm:p-4 w-full text-center shadow-sm group-hover/card:border-(--primary)/50 group-hover/card:shadow-md transition-all" style={{ minHeight: '90px' }}>
                <p className="font-bold text-xs sm:text-sm text-(--fg) truncate group-hover/card:text-(--primary) transition-colors">{top3[1].name}</p>
                <p className="text-[10px] sm:text-xs text-(--muted-fg) mb-1 sm:mb-2 truncate">{top3[1].department || 'General'}</p>
                <p className="text-base sm:text-xl font-black text-(--fg)">{top3[1].points}</p>
                <p className="text-[9px] sm:text-[10px] font-bold text-(--muted-fg) uppercase tracking-wider">points</p>
              </div>
            </Link>
          )}

          {/* 1st Place */}
          {top3[0] && (
            <Link href={`/profile/${top3[0].id}`} className="flex flex-col items-center w-1/3 max-w-[220px] -mt-8 animate-in slide-in-from-bottom-4 duration-500 group/card cursor-pointer">
              <div className="relative mb-4">
                <div className="absolute -inset-3 rounded-full bg-linear-to-r from-amber-400 via-yellow-300 to-amber-400 opacity-40 blur-lg animate-pulse"></div>
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full bg-linear-to-br from-amber-400 to-yellow-500 flex items-center justify-center border-3 sm:border-4 border-white shadow-2xl overflow-hidden group-hover/card:scale-105 transition-transform">
                  {top3[0].avatar_url ? (
                    <img src={top3[0].avatar_url} alt={top3[0].name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl sm:text-3xl md:text-4xl font-black text-white">{top3[0].name.charAt(0)}</span>
                  )}
                </div>
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Crown className="w-8 h-8 text-amber-500 drop-shadow-md" />
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-amber-500 text-white font-black text-[10px] sm:text-sm flex items-center justify-center border-2 border-white shadow-md">1</div>
              </div>
              <div className="bg-(--card) rounded-xl sm:rounded-2xl border border-amber-200 p-3 sm:p-5 w-full text-center shadow-md group-hover/card:border-amber-400 group-hover/card:shadow-lg transition-all" style={{ minHeight: '100px' }}>
                <p className="font-bold text-sm sm:text-base text-(--fg) truncate group-hover/card:text-amber-600 transition-colors">{top3[0].name}</p>
                <p className="text-[10px] sm:text-xs text-(--muted-fg) mb-1 sm:mb-2 truncate">{top3[0].department || 'General'}</p>
                <p className="text-xl sm:text-3xl font-black text-amber-600">{top3[0].points}</p>
                <p className="text-[9px] sm:text-[10px] font-bold text-amber-600 uppercase tracking-wider">points</p>
              </div>
            </Link>
          )}

          {/* 3rd Place */}
          {top3[2] && (
            <Link href={`/profile/${top3[2].id}`} className="flex flex-col items-center w-1/3 max-w-[200px] animate-in slide-in-from-bottom-4 duration-500 group/card cursor-pointer" style={{ animationDelay: '200ms' }}>
              <div className="relative mb-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-linear-to-br from-orange-400 to-amber-600 flex items-center justify-center border-3 sm:border-4 border-white shadow-xl overflow-hidden group-hover/card:scale-105 transition-transform">
                  {top3[2].avatar_url ? (
                    <img src={top3[2].avatar_url} alt={top3[2].name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl sm:text-2xl md:text-3xl font-black text-white">{top3[2].name.charAt(0)}</span>
                  )}
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-orange-500 text-white font-black text-[10px] sm:text-sm flex items-center justify-center border-2 border-white shadow-md">3</div>
              </div>
              <div className="bg-(--card) rounded-xl sm:rounded-2xl border border-(--border-color) p-2.5 sm:p-4 w-full text-center shadow-sm group-hover/card:border-(--primary)/50 group-hover/card:shadow-md transition-all" style={{ minHeight: '90px' }}>
                <p className="font-bold text-xs sm:text-sm text-(--fg) truncate group-hover/card:text-(--primary) transition-colors">{top3[2].name}</p>
                <p className="text-[10px] sm:text-xs text-(--muted-fg) mb-1 sm:mb-2 truncate">{top3[2].department || 'General'}</p>
                <p className="text-base sm:text-xl font-black text-(--fg)">{top3[2].points}</p>
                <p className="text-[9px] sm:text-[10px] font-bold text-(--muted-fg) uppercase tracking-wider">points</p>
              </div>
            </Link>
          )}
        </div>
      )}

      {/* Full Rankings Table */}
      <div className="glass-card overflow-hidden">
        <div className="px-4 sm:px-6 md:px-8 py-4 sm:py-5 border-b border-(--border-color) flex items-center justify-between">
          <h2 className="text-lg font-bold text-(--fg) flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" /> Full Rankings
          </h2>
          <span className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider bg-(--muted)/30 px-3 py-1.5 rounded-lg border border-(--border-color)">
            {total} participants
          </span>
        </div>
        
        <div className="divide-y divide-(--border-color)">
          {rankings.length === 0 ? (
            <div className="py-20 text-center text-(--muted-fg) font-medium">
              No rankings available for this filter.
            </div>
          ) : (
            rankings.map((user, i) => {
              const rank = i + 1;
              const isMe = user.id === myRank?.id;
              return (
                <Link 
                  href={`/profile/${user.id}`}
                  key={user.id}
                  className={`flex items-center gap-2.5 sm:gap-4 px-3 sm:px-6 md:px-8 py-3 sm:py-4 transition-colors hover:bg-(--muted)/20 group/row ${isMe ? 'bg-(--primary)/5 border-l-4 border-l-(--primary)' : ''}`}
                >
                  <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center text-xs sm:text-sm font-black shrink-0 ${
                    rank === 1 ? 'bg-amber-500/15 text-amber-600' :
                    rank === 2 ? 'bg-slate-400/15 text-slate-600' :
                    rank === 3 ? 'bg-orange-500/15 text-orange-600' :
                    'bg-(--muted)/30 text-(--muted-fg)'
                  }`}>
                    {rank <= 3 ? (
                      rank === 1 ? <Crown className="w-5 h-5" /> : <Medal className="w-5 h-5" />
                    ) : rank}
                  </div>
                  
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-(--muted) border border-(--border-color) flex items-center justify-center overflow-hidden shrink-0">
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-sm font-bold text-(--fg)">{user.name.charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-(--fg) truncate group-hover/row:text-(--primary) transition-colors">{user.name}</span>
                      {isMe && <span className="text-[10px] font-black text-(--primary) bg-(--primary)/10 px-2 py-0.5 rounded-md uppercase tracking-wider">You</span>}
                    </div>
                    <span className="text-xs text-(--muted-fg) truncate block">{user.department || 'General'} · {user.role}</span>
                  </div>
                  
                  <div className="text-right shrink-0">
                    <span className="text-lg font-black text-(--fg) tabular-nums">{user.points}</span>
                    <span className="text-xs text-(--muted-fg) ml-1">pts</span>
                  </div>
                  
                  {rank <= 10 && (
                    <div className="hidden md:flex">
                      <ChevronUp className={`w-4 h-4 ${rank <= 3 ? 'text-emerald-500' : 'text-(--muted-fg)/30'}`} />
                    </div>
                  )}
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
