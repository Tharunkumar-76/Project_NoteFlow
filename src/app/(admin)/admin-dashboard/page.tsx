'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { 
  Users, FileText, MessageCircleQuestion, Lightbulb, 
  TrendingUp, AlertCircle, Settings, Activity, Trophy
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { formatRelativeTime } from '@/lib/utils';

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/admin/stats');
      if (!res.ok) throw new Error('Failed to fetch admin stats');
      const json = await res.json();
      setData(json);
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message);
      else setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    
    // Auto-refresh the dashboard every 60 seconds
    const interval = setInterval(fetchStats, 60000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="fade-in space-y-6">
        <h1 className="text-3xl font-bold">Admin Overview</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1,2,3,4].map(i => (
            <div key={i} className="glass-card p-6 h-32 flex flex-col justify-center">
              <div className="skeleton-pulse h-4 w-1/2 mb-4" />
              <div className="skeleton-pulse h-8 w-1/4" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 glass-card bg-red-500/10 border border-red-500/20 text-red-500 flex items-center gap-3">
        <AlertCircle className="w-5 h-5" />
        <p>Error loading dashboard: {error}</p>
      </div>
    );
  }

  const { stats, activityChartData, contentDistribution, recentActivity, topUsers } = data;

  const statCards = [
    { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
    { label: 'Notes Uploaded', value: stats.totalNotes, icon: FileText, color: 'text-purple-500', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
    { label: 'Doubts Asked', value: stats.totalDoubts, icon: MessageCircleQuestion, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
    { label: 'Ideas Shared', value: stats.totalIdeas, icon: Lightbulb, color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  ];

  return (
    <div className="fade-in space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2 flex items-center gap-3">
             Admin Overview
          </h1>
          <p className="text-(--muted-fg)">High-level statistics and real-time database health.</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-bold uppercase tracking-wider">
           <span className="relative flex h-2 w-2">
             <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
             <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
           </span>
           Live Feed Active
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`glass-card p-6 slide-up stagger-${index + 1} ${card.border} hover:scale-[1.02] transition-transform duration-300 relative overflow-hidden group`}>
              <div className={`absolute -right-4 -bottom-4 w-24 h-24 rounded-full ${card.bg} blur-2xl group-hover:blur-3xl transition-all duration-500 -z-10`} />
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-semibold text-(--muted-fg)">{card.label}</p>
                <div className={`p-2.5 rounded-xl ${card.bg}`}>
                  <Icon className={`w-5 h-5 ${card.color}`} />
                </div>
              </div>
              <div className="flex items-end gap-3">
                <h3 className="text-3xl font-black">{card.value}</h3>
                <span className="flex items-center text-xs font-bold text-emerald-500 mb-1.5">
                  <TrendingUp className="w-3 h-3 mr-0.5" />
                  Up
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Main Chart */}
         <div className="lg:col-span-2 glass-card p-6 border-slate-500/10">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
               <Activity className="w-5 h-5 text-sky-500" /> Platform Engagement (7 Days)
            </h3>
            <div className="h-[300px] w-full">
               <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={activityChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                   <defs>
                     <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
                       <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                       <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                     </linearGradient>
                     <linearGradient id="colorContent" x1="0" y1="0" x2="0" y2="1">
                       <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                       <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                     </linearGradient>
                   </defs>
                   <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                   <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333333" opacity={0.2} />
                   <Tooltip 
                     contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '12px', borderColor: 'var(--border-color)', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                     itemStyle={{ fontWeight: 'bold' }}
                   />
                   <Area type="monotone" dataKey="active" stroke="#0ea5e9" strokeWidth={3} fillOpacity={1} fill="url(#colorActive)" name="Active Users" />
                   <Area type="monotone" dataKey="content" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorContent)" name="Content Created" />
                 </AreaChart>
               </ResponsiveContainer>
            </div>
         </div>
         
         {/* Distribution Chart */}
         <div className="glass-card p-6 border-slate-500/10 flex flex-col">
            <h3 className="text-lg font-bold mb-2">Content Distribution</h3>
            <div className="flex-1 min-h-[250px] w-full mt-4">
               <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                   <Pie
                     data={contentDistribution}
                     cx="50%"
                     cy="50%"
                     innerRadius={60}
                     outerRadius={100}
                     paddingAngle={5}
                     dataKey="value"
                     stroke="none"
                   >
                     {contentDistribution.map((entry: any, index: number) => (
                       <Cell key={`cell-${index}`} fill={entry.color} />
                     ))}
                   </Pie>
                   <Tooltip 
                     contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '12px', borderColor: 'var(--border-color)' }}
                   />
                   <Legend verticalAlign="bottom" height={36} iconType="circle" />
                 </PieChart>
               </ResponsiveContainer>
            </div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        {/* Top Contributors */}
        <div className="glass-card p-0 overflow-hidden border-orange-500/20">
           <div className="p-5 border-b border-(--border-color) bg-orange-500/5 flex items-center justify-between">
              <h3 className="text-lg font-bold flex items-center gap-2 text-orange-600">
                 <Trophy className="w-5 h-5" /> Top Contributors
              </h3>
           </div>
           <div className="divide-y divide-(--border-color)">
              {topUsers?.map((u: any, i: number) => (
                 <div key={u.id} className="p-4 flex items-center justify-between hover:bg-(--muted)/30 transition-colors cursor-default">
                    <div className="flex items-center gap-3">
                       <div className="w-8 h-8 rounded-full bg-(--primary) flex items-center justify-center font-bold text-xs text-white shadow-sm">
                          {u.name.charAt(0).toUpperCase()}
                       </div>
                       <div>
                          <p className="font-semibold text-sm">{u.name}</p>
                          <p className="text-xs text-(--muted-fg)">{u.role}</p>
                       </div>
                    </div>
                    <div className="text-right">
                       <p className="font-bold text-orange-500 text-sm">{u.reputation_points} pts</p>
                    </div>
                 </div>
              ))}
              {(!topUsers || topUsers.length === 0) && (
                 <div className="p-8 text-center text-(--muted-fg)">No user data available.</div>
              )}
           </div>
        </div>

        {/* Live Activity Stream */}
        <div className="glass-card p-0 overflow-hidden">
           <div className="p-5 border-b border-(--border-color) flex items-center justify-between">
              <h3 className="text-lg font-bold flex items-center gap-2">
                 <Activity className="w-5 h-5 text-emerald-500" /> Recent Activity
              </h3>
              <Link href="/activity" className="text-xs text-(--primary) font-semibold hover:underline">View All</Link>
           </div>
           <div className="divide-y divide-(--border-color)">
              {recentActivity?.map((log: any) => (
                 <div key={log.id} className="p-4 flex items-start gap-3 hover:bg-(--muted)/30 transition-colors">
                    <div className="mt-0.5">
                       <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                    </div>
                    <div className="flex-1">
                       <p className="text-sm">
                          <span className="font-semibold">{log.users?.name || 'Unknown'}</span> performed action{' '}
                          <span className="font-mono text-xs font-bold text-emerald-500 uppercase tracking-tight">{log.action_type.replace(/_/g, ' ')}</span>
                       </p>
                       <p className="text-xs text-(--muted-fg) mt-1">{formatRelativeTime(log.created_at)}</p>
                    </div>
                 </div>
              ))}
              {(!recentActivity || recentActivity.length === 0) && (
                 <div className="p-8 text-center text-(--muted-fg)">No recent activity.</div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
}
