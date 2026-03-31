'use client';

import { useState, useEffect } from 'react';
import { Activity, Server, Database, Key, HardDrive, Cpu, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

export default function SystemHealthMonitor() {
  const [healthData, setHealthData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchHealth = async () => {
    try {
      const res = await fetch('/api/admin/health');
      if (!res.ok) throw new Error('API Error');
      const data = await res.json();
      setHealthData(data);
    } catch (err) {
      setError('System degraded or unreachable.');
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 15000); // Poll every 15s
    return () => clearInterval(interval);
  }, []);

  const formatBytes = (bytes: number) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const formatUptime = (seconds: number) => {
    if (!seconds) return '0s';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}h ${m}m ${Math.floor(seconds % 60)}s`;
  };

  if (error) {
     return (
        <div className="h-[50vh] flex flex-col items-center justify-center text-rose-500 space-y-4">
           <AlertTriangle className="w-12 h-12" />
           <p className="font-bold tracking-wider">{error}</p>
        </div>
     );
  }

  if (!healthData) {
     return <div className="p-12 text-center text-(--muted-fg) animate-pulse font-medium">Running Diagnostics...</div>;
  }

  const { database, api, server } = healthData;

  const StatusIcon = ({ status }: { status: string }) => {
     if (status === 'OPERATIONAL') return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
     return <XCircle className="w-5 h-5 text-rose-500" />;
  };

  return (
    <div className="fade-in max-w-5xl space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
           <Activity className="w-8 h-8 text-emerald-500" />
           System Resource & API Monitor
        </h1>
        <p className="text-(--muted-fg)">Real-time telemetry of database scaling and external API connections.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
         {/* Database Telemetry */}
         <div className="glass-card p-6 border border-slate-200 rounded-3xl shadow-sm">
            <div className="flex items-center gap-3 mb-6">
               <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Database className="w-5 h-5" />
               </div>
               <h2 className="text-xl font-bold text-slate-800">Database Ecosystem</h2>
            </div>
            <div className="space-y-3">
               {[
                 { label: 'Registered Users', value: database.users, color: 'text-blue-600' },
                 { label: 'Subjects Catalog', value: database.subjects, color: 'text-indigo-600' },
                 { label: 'Documents & Notes', value: database.notes, color: 'text-emerald-600' },
                 { label: 'Doubts Asked', value: database.doubts, color: 'text-amber-600' },
                 { label: 'Ideas Shared', value: database.ideas, color: 'text-lime-600' },
                 { label: 'Events Hosted', value: database.events, color: 'text-rose-600' },
                 { label: 'Enrollments', value: database.enrollments, color: 'text-cyan-600' },
                 { label: 'Activity Logs', value: database.activityLogs, color: 'text-orange-600' },
                 { label: 'Bookmarks', value: database.bookmarks, color: 'text-pink-600' },
                 { label: 'Notifications', value: database.notifications, color: 'text-violet-600' },
                 { label: 'Polls Created', value: database.polls, color: 'text-fuchsia-600' },
                 { label: 'Subject Connections', value: database.connections, color: 'text-purple-600' },
               ].map((stat, i) => (
                 <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-colors">
                    <span className="font-medium text-slate-600">{stat.label}</span>
                    <span className={`font-bold font-mono ${stat.color}`}>{(stat.value ?? 0).toLocaleString()} rows</span>
                 </div>
               ))}
            </div>
         </div>

         <div className="space-y-6">
            {/* Server Health */}
            <div className="glass-card p-6 border border-slate-200 rounded-3xl shadow-sm bg-linear-to-br from-slate-900 to-slate-800 text-white relative overflow-hidden group">
               <div className="absolute -right-6 -bottom-6 opacity-10 group-hover:scale-110 transition-transform duration-500">
                  <Server className="w-48 h-48" />
               </div>
               <div className="flex items-center gap-3 mb-6 relative z-10">
                  <div className="w-10 h-10 rounded-xl bg-white/10 text-white flex items-center justify-center">
                     <HardDrive className="w-5 h-5" />
                  </div>
                  <h2 className="text-xl font-bold">Node Runtime Status</h2>
               </div>
               <div className="grid grid-cols-2 gap-4 relative z-10">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                     <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Heap Memory used</p>
                     <p className="text-2xl font-black">{formatBytes(server.memoryUsage)}</p>
                     <p className="text-emerald-400 text-xs mt-1">/{formatBytes(server.totalMemory)} Total</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                     <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Process Uptime</p>
                     <p className="text-2xl font-black">{formatUptime(server.uptime)}</p>
                     <p className="text-emerald-400 text-xs mt-1 flex items-center gap-1"><Cpu className="w-3 h-3" /> Vercel Env</p>
                  </div>
               </div>
            </div>

            {/* External API Links */}
            <div className="glass-card p-6 border border-slate-200 rounded-3xl shadow-sm">
               <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                     <Key className="w-5 h-5" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-800">API Telemetry</h2>
               </div>
               <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50">
                     <span className="font-bold text-slate-700">HuggingFace Inference (LLM)</span>
                     <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-500">
                        {api.hugging_face} <StatusIcon status={api.hugging_face} />
                     </div>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50">
                     <span className="font-bold text-slate-700">PostHog Analytics</span>
                     <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-500">
                        {api.posthog} <StatusIcon status={api.posthog} />
                     </div>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50">
                     <span className="font-bold text-slate-700">Cloudinary Blob Storage</span>
                     <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-500">
                        {api.cloudinary} <StatusIcon status={api.cloudinary} />
                     </div>
                  </div>
               </div>
            </div>
         </div>
      </div>
    </div>
  );
}
