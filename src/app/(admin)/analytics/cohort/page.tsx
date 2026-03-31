'use client';

import { useState, useEffect } from 'react';
import { PieChart as PieChartIcon, LineChart as LineChartIcon, Loader2, ArrowUpRight, TrendingUp } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';

export default function CohortAnalytics() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const res = await fetch('/api/admin/analytics/cohort');
        if (!res.ok) throw new Error('Failed to load cohort analytics');
        const json = await res.json();
        setData(json);
      } catch (err: any) {
        showToast('error', err.message);
      } finally {
        setIsLoading(false);
      }
    }
    fetchAnalytics();
  }, [showToast]);

  if (isLoading) {
    return (
       <div className="h-[80vh] flex flex-col items-center justify-center text-(--muted-fg) space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
          <p className="font-bold tracking-tight">Crunching Telemetry Data...</p>
       </div>
    );
  }

  return (
    <div className="fade-in max-w-7xl space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
             <PieChartIcon className="w-8 h-8 text-indigo-500" />
             Cohort & Retention Analytics
          </h1>
          <p className="text-(--muted-fg)">Visualize engagement drop-off rates and systemic feature adoption.</p>
        </div>
        <div className="px-4 py-2 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-700 font-bold tracking-wider text-sm flex items-center gap-2">
           <TrendingUp className="w-4 h-4" /> Live Aggregation
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
         {/* Monthly Retention Trend */}
         <div className="glass-card p-6 border border-slate-200 rounded-3xl shadow-sm">
            <div className="flex items-center gap-3 mb-6">
               <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                  <LineChartIcon className="w-5 h-5" />
               </div>
               <div>
                  <h2 className="text-xl font-bold text-slate-800">Retention by Signup Cohort</h2>
                  <p className="text-sm text-(--muted-fg)">Percentage of users returning within 30 days of their respective grouping.</p>
               </div>
            </div>

            <div className="h-[350px] w-full">
               <ResponsiveContainer width="100%" height="100%">
                 <LineChart data={data?.cohortData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                   <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={12} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} />
                   <YAxis tickLine={false} axisLine={false} tickMargin={12} tick={{ fill: '#64748b', fontSize: 12 }} />
                   <Tooltip 
                     contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' }}
                     itemStyle={{ fontWeight: 600 }}
                   />
                   <Line type="monotone" dataKey="newUsers" name="New Signups" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                   <Line type="monotone" dataKey="retentionRate" name="Retention (%)" stroke="#10b981" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                 </LineChart>
               </ResponsiveContainer>
            </div>
         </div>

         {/* Feature Adoption by Action Type */}
         <div className="glass-card p-6 border border-slate-200 rounded-3xl shadow-sm">
            <div className="flex items-center gap-3 mb-6">
               <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <PieChartIcon className="w-5 h-5" />
               </div>
               <div>
                  <h2 className="text-xl font-bold text-slate-800">Feature Adoption Rate</h2>
                  <p className="text-sm text-(--muted-fg)">Percentage of active users who have used each feature (from real activity logs).</p>
               </div>
            </div>

            <div className="h-[350px] w-full">
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={data?.adoptionData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }} layout="vertical">
                   <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                   <XAxis type="number" tickLine={false} axisLine={false} tickMargin={12} tick={{ fill: '#64748b', fontSize: 12 }} unit="%" />
                   <YAxis type="category" dataKey="category" tickLine={false} axisLine={false} tickMargin={12} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} width={120} />
                   <Tooltip 
                     cursor={{ fill: '#f1f5f9' }}
                     contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }}
                     formatter={(value: any, name: any) => [`${value}%`, name]}
                   />
                   <Legend verticalAlign="top" height={36} iconType="circle" />
                   <Bar dataKey="percentage" name="Adoption %" fill="#6366f1" radius={[0, 4, 4, 0]} maxBarSize={30} />
                 </BarChart>
               </ResponsiveContainer>
            </div>

            {data?.totalActiveUsers && (
               <p className="text-xs text-(--muted-fg) mt-4 text-center font-medium">
                  Based on <span className="font-bold text-indigo-600">{data.totalActiveUsers}</span> unique active users in activity logs.
               </p>
            )}
         </div>
         
         <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
           <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
             <ArrowUpRight className="w-4 h-4" /> Export Analytics Payload
           </div>
           <button className="px-4 py-2 bg-indigo-100 text-indigo-700 hover:bg-indigo-200 transition-colors rounded-lg font-bold text-sm">
              Download CSV
           </button>
         </div>

      </div>
    </div>
  );
}
