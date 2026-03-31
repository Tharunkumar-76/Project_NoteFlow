'use client';

import { useState, useEffect } from 'react';
import { BarChart3, Loader2, Trophy, Medal, Crown, Star, BookOpen, Users, Bookmark, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function EngagementScoreboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/admin/engagement');
        if (!res.ok) throw new Error('Failed');
        setData(await res.json());
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center text-(--muted-fg) space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-orange-500" />
        <p className="font-bold tracking-tight">Computing Engagement Metrics...</p>
      </div>
    );
  }

  if (!data) return <div className="p-12 text-center text-(--muted-fg)">Failed to load.</div>;

  const { topSubjects, topUsers, overview } = data;

  const medalIcons = [Crown, Medal, Medal];
  const medalColors = ['text-amber-500', 'text-slate-400', 'text-orange-400'];

  return (
    <div className="fade-in max-w-7xl space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
          <BarChart3 className="w-8 h-8 text-orange-500" />
          Engagement Scoreboard
        </h1>
        <p className="text-(--muted-fg)">Top subjects, most active users, and platform engagement metrics from real data.</p>
      </div>

      {/* Engagement Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Avg Notes/User', value: overview.avgNotesPerUser, icon: BookOpen, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Avg Doubts/User', value: overview.avgDoubtsPerUser, icon: Star, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Avg Bookmarks/User', value: overview.avgBookmarksPerUser, icon: Bookmark, color: 'text-rose-600', bg: 'bg-rose-50' },
          { label: 'Avg Actions/User', value: overview.avgActionsPerUser, icon: Activity, color: 'text-blue-600', bg: 'bg-blue-50' },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className={`p-4 rounded-2xl border border-slate-200 ${s.bg} flex items-center gap-3`}>
              <Icon className={`w-5 h-5 ${s.color}`} />
              <div>
                <p className="text-xl font-black text-slate-800">{s.value}</p>
                <p className="text-xs font-semibold text-slate-500">{s.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Subjects Chart */}
        <div className="glass-card p-6 border border-slate-200 rounded-3xl">
          <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-purple-500" /> Top Subjects by Content
          </h2>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topSubjects.slice(0, 8)} margin={{ top: 10, right: 10, left: 0, bottom: 60 }} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                  angle={-35}
                  textAnchor="end"
                  height={80}
                />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }}
                  itemStyle={{ fontWeight: 600 }}
                />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Bar dataKey="notes" name="Notes" fill="#8b5cf6" radius={[4, 4, 0, 0]} maxBarSize={25} />
                <Bar dataKey="doubts" name="Doubts" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={25} />
                <Bar dataKey="videos" name="Videos" fill="#ec4899" radius={[4, 4, 0, 0]} maxBarSize={25} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Users */}
        <div className="glass-card p-0 overflow-hidden border border-slate-200 rounded-3xl">
          <div className="p-5 border-b border-slate-100 bg-orange-50/50 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-orange-500" />
            <h2 className="text-xl font-bold text-slate-800">Most Active Users</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {topUsers.map((u: any, i: number) => {
              const MedalIcon = i < 3 ? medalIcons[i] : null;
              const medalColor = i < 3 ? medalColors[i] : '';
              return (
                <div key={i} className="p-4 flex items-center gap-4 hover:bg-slate-50/50 transition-colors">
                  <div className="w-8 h-8 flex items-center justify-center shrink-0">
                    {MedalIcon ? (
                      <MedalIcon className={`w-6 h-6 ${medalColor}`} />
                    ) : (
                      <span className="text-sm font-black text-slate-400">#{u.rank}</span>
                    )}
                  </div>
                  <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-white text-sm font-bold shrink-0 shadow-sm">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-slate-800 truncate">{u.name}</p>
                    <p className="text-[11px] text-slate-400">{u.role} · {u.department}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-black text-orange-500 text-sm">{u.actions}</p>
                    <p className="text-[10px] text-slate-400 font-bold">actions</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-indigo-500 text-sm">{u.reputation}</p>
                    <p className="text-[10px] text-slate-400 font-bold">rep pts</p>
                  </div>
                </div>
              );
            })}
            {topUsers.length === 0 && (
              <div className="p-8 text-center text-slate-400 font-medium">No activity data found.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
