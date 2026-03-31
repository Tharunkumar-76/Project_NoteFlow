'use client';

import { useState, useEffect } from 'react';
import { Building2, Loader2, Users, BookOpen, FileText, MessageCircleQuestion, Video, GraduationCap } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function DepartmentAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/admin/departments');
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
        <Loader2 className="w-10 h-10 animate-spin text-violet-500" />
        <p className="font-bold tracking-tight">Analyzing Departments...</p>
      </div>
    );
  }

  if (!data) return <div className="p-12 text-center text-(--muted-fg)">Failed to load.</div>;

  const { departments } = data;

  return (
    <div className="fade-in max-w-7xl space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
          <Building2 className="w-8 h-8 text-violet-500" />
          Department Analytics
        </h1>
        <p className="text-(--muted-fg)">Compare departments by students, faculty, content, and engagement from real data.</p>
      </div>

      {/* Department Comparison Chart */}
      <div className="glass-card p-6 border border-slate-200 rounded-3xl">
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-violet-500" /> Department Comparison
        </h2>
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={departments.slice(0, 8)} margin={{ top: 10, right: 10, left: 0, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="name"
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                angle={-25}
                textAnchor="end"
                height={70}
              />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
              <Tooltip
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }}
                itemStyle={{ fontWeight: 600 }}
              />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              <Bar dataKey="students" name="Students" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={30} />
              <Bar dataKey="teachers" name="Teachers" fill="#8b5cf6" radius={[4, 4, 0, 0]} maxBarSize={30} />
              <Bar dataKey="subjects" name="Subjects" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={30} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Department Detail Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {departments.map((dept: any) => (
          <div key={dept.name} className="glass-card p-5 border border-slate-200 rounded-2xl hover:border-violet-200 transition-colors">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-sm">{dept.name}</h3>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                  {dept.subjectsPerFaculty} subjects/faculty
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Students', value: dept.students, icon: Users, color: 'text-blue-500' },
                { label: 'Teachers', value: dept.teachers, icon: GraduationCap, color: 'text-purple-500' },
                { label: 'Subjects', value: dept.subjects, icon: BookOpen, color: 'text-emerald-500' },
                { label: 'Notes', value: dept.notes, icon: FileText, color: 'text-rose-500' },
                { label: 'Doubts', value: dept.doubts, icon: MessageCircleQuestion, color: 'text-amber-500' },
                { label: 'Videos', value: dept.videos, icon: Video, color: 'text-pink-500' },
              ].map(s => {
                const Icon = s.icon;
                return (
                  <div key={s.label} className="flex items-center gap-2 p-2 rounded-lg bg-slate-50">
                    <Icon className={`w-3.5 h-3.5 ${s.color}`} />
                    <span className="text-xs font-bold text-slate-700">{s.value}</span>
                    <span className="text-[10px] text-slate-400">{s.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {departments.length === 0 && (
          <div className="col-span-full p-12 text-center text-slate-400">No department data found.</div>
        )}
      </div>
    </div>
  );
}
