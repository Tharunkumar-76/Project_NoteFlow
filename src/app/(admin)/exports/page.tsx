'use client';

import { useState } from 'react';
import { Download, Users, FileText, MessageCircleQuestion, CalendarDays, Activity, GraduationCap, Video, Lightbulb, Loader2, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

const ENTITIES = [
  { key: 'users', label: 'Users', desc: 'All registered users and profiles', icon: Users, color: 'text-blue-500', bg: 'bg-blue-50', border: 'border-blue-200' },
  { key: 'notes', label: 'Notes', desc: 'Uploaded study materials', icon: FileText, color: 'text-purple-500', bg: 'bg-purple-50', border: 'border-purple-200' },
  { key: 'doubts', label: 'Doubts', desc: 'Questions asked by students', icon: MessageCircleQuestion, color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-200' },
  { key: 'events', label: 'Events', desc: 'Campus events and hackathons', icon: CalendarDays, color: 'text-rose-500', bg: 'bg-rose-50', border: 'border-rose-200' },
  { key: 'activity_log', label: 'Activity Logs', desc: 'All user actions and interactions', icon: Activity, color: 'text-emerald-500', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  { key: 'enrollments', label: 'Enrollments', desc: 'Student subject enrollments', icon: GraduationCap, color: 'text-cyan-500', bg: 'bg-cyan-50', border: 'border-cyan-200' },
  { key: 'videos', label: 'Videos', desc: 'YouTube video resources', icon: Video, color: 'text-pink-500', bg: 'bg-pink-50', border: 'border-pink-200' },
  { key: 'ideas', label: 'Ideas', desc: 'Shared ideas and proposals', icon: Lightbulb, color: 'text-lime-600', bg: 'bg-lime-50', border: 'border-lime-200' },
];

const QUICK_REPORTS = [
  { label: 'All Users', entity: 'users', from: '', to: '' },
  { label: 'This Month\'s Activity', entity: 'activity_log', from: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0], to: '' },
  { label: 'Content Inventory', entity: 'notes', from: '', to: '' },
  { label: 'All Doubts', entity: 'doubts', from: '', to: '' },
];

export default function DataExportCenterPage() {
  const [selected, setSelected] = useState('users');
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [downloading, setDownloading] = useState(false);
  const { showToast } = useToast();

  const handleDownload = async (entity?: string, fromDate?: string, toDate?: string) => {
    setDownloading(true);
    try {
      const e = entity || selected;
      const f = fromDate ?? from;
      const t = toDate ?? to;
      const params = new URLSearchParams({ entity: e, format });
      if (f) params.set('from', f);
      if (t) params.set('to', t);

      const res = await fetch(`/api/admin/exports?${params}`);
      if (!res.ok) throw new Error('Export failed');

      if (format === 'csv') {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${e}_export.csv`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const data = await res.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${e}_export.json`;
        a.click();
        URL.revokeObjectURL(url);
      }

      showToast('success', `${e} data exported as ${format.toUpperCase()}`);
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fade-in max-w-6xl space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
          <Download className="w-8 h-8 text-cyan-500" />
          Data Export Center
        </h1>
        <p className="text-(--muted-fg)">Export any platform data as CSV or JSON with date filtering.</p>
      </div>

      {/* Quick Reports */}
      <div>
        <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Quick Reports</h2>
        <div className="flex flex-wrap gap-2">
          {QUICK_REPORTS.map(report => (
            <button
              key={report.label}
              onClick={() => handleDownload(report.entity, report.from, report.to)}
              disabled={downloading}
              className="px-4 py-2 rounded-xl bg-slate-100 border border-slate-200 text-sm font-bold text-slate-700 hover:bg-cyan-50 hover:border-cyan-200 hover:text-cyan-700 transition-all flex items-center gap-2"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {report.label}
            </button>
          ))}
        </div>
      </div>

      {/* Entity Selection Grid */}
      <div>
        <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Select Entity</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {ENTITIES.map(entity => {
            const Icon = entity.icon;
            const isSelected = selected === entity.key;
            return (
              <button
                key={entity.key}
                onClick={() => setSelected(entity.key)}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  isSelected
                    ? `${entity.bg} ${entity.border} ring-2 ring-offset-1 ring-current ${entity.color} shadow-md`
                    : 'bg-white border-slate-200 hover:border-slate-300 text-slate-600'
                }`}
              >
                <Icon className={`w-6 h-6 mb-2 ${isSelected ? entity.color : 'text-slate-400'}`} />
                <p className="font-bold text-sm">{entity.label}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">{entity.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters & Download */}
      <div className="glass-card p-6 border border-slate-200 rounded-3xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">From Date</label>
            <input
              type="date"
              value={from}
              onChange={e => setFrom(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium outline-none focus:border-cyan-400"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">To Date</label>
            <input
              type="date"
              value={to}
              onChange={e => setTo(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium outline-none focus:border-cyan-400"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Format</label>
            <div className="flex gap-2">
              {(['csv', 'json'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`flex-1 px-3 py-2.5 rounded-xl text-sm font-bold uppercase transition-all ${
                    format === f
                      ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={() => handleDownload()}
            disabled={downloading}
            className="px-6 py-2.5 rounded-xl bg-cyan-600 text-white font-bold hover:bg-cyan-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 disabled:opacity-50"
          >
            {downloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
            Download {ENTITIES.find(e => e.key === selected)?.label}
          </button>
        </div>
      </div>
    </div>
  );
}
