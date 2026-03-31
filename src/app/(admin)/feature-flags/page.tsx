'use client';

import { useState, useEffect } from 'react';
import { ToggleRight, Save, Loader2, Search, CheckCircle2, XCircle, Shield } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

type Flag = {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
};

export default function FeatureFlagsPage() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const { showToast } = useToast();

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/admin/feature-flags');
        if (!res.ok) throw new Error('Failed to load flags');
        const data = await res.json();
        setFlags(data.flags);
      } catch (err: any) {
        showToast('error', err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [showToast]);

  const toggleFlag = (key: string) => {
    setFlags(flags.map(f => f.key === key ? { ...f, enabled: !f.enabled } : f));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/feature-flags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flags: flags.map(f => ({ key: f.key, enabled: f.enabled })) }),
      });
      if (!res.ok) throw new Error('Failed to save');
      showToast('success', 'Feature flags deployed successfully');
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const filtered = flags.filter(f =>
    f.label.toLowerCase().includes(search.toLowerCase()) ||
    f.description.toLowerCase().includes(search.toLowerCase())
  );

  const enabledCount = flags.filter(f => f.enabled).length;

  if (loading) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center text-(--muted-fg) space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-teal-500" />
        <p className="font-bold tracking-tight">Loading Feature Flags...</p>
      </div>
    );
  }

  return (
    <div className="fade-in max-w-6xl space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
            <ToggleRight className="w-8 h-8 text-teal-500" />
            Feature Flags
          </h1>
          <p className="text-(--muted-fg)">Enable or disable platform features in real-time.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-teal-600 text-white font-bold hover:bg-teal-700 transition-all flex items-center gap-2 shadow-lg shadow-teal-500/20 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          Deploy Changes
        </button>
      </div>

      {/* Summary bar */}
      <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
        <div className="flex items-center gap-2 text-sm font-bold">
          <Shield className="w-4 h-4 text-teal-500" />
          <span className="text-teal-700">{enabledCount} active</span>
          <span className="text-slate-300">·</span>
          <span className="text-slate-500">{flags.length - enabledCount} disabled</span>
          <span className="text-slate-300">·</span>
          <span className="text-slate-400">{flags.length} total</span>
        </div>
        <div className="flex-1" />
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search flags..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium outline-none focus:border-teal-400 w-56"
          />
        </div>
      </div>

      {/* Flags Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map(flag => (
          <div
            key={flag.key}
            className={`p-5 rounded-2xl border transition-all cursor-pointer hover:shadow-md ${
              flag.enabled
                ? 'bg-teal-50/50 border-teal-200 hover:border-teal-300'
                : 'bg-slate-50 border-slate-200 hover:border-slate-300'
            }`}
            onClick={() => toggleFlag(flag.key)}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  {flag.enabled ? (
                    <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <h3 className="font-bold text-slate-800">{flag.label}</h3>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed ml-6">{flag.description}</p>
              </div>
              <div className="relative inline-flex items-center cursor-pointer shrink-0 mt-1" onClick={e => { e.stopPropagation(); toggleFlag(flag.key); }}>
                <input type="checkbox" className="sr-only peer" checked={flag.enabled} readOnly />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-500"></div>
              </div>
            </div>
            <div className="mt-3 ml-6">
              <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                flag.enabled ? 'bg-teal-100 text-teal-700' : 'bg-slate-200 text-slate-500'
              }`}>
                {flag.enabled ? 'Active' : 'Disabled'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
