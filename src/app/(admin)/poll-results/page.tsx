'use client';

import { useState, useEffect } from 'react';
import { BarChart2, Loader2, Vote, Users, PieChart, Filter } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';

export default function PollResultsConsolePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    async function fetchData() {
      try {
        const params = filter !== 'ALL' ? `?type=${filter}` : '';
        const res = await fetch(`/api/admin/poll-results${params}`);
        if (!res.ok) throw new Error('Failed');
        setData(await res.json());
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    setLoading(true);
    fetchData();
  }, [filter]);

  if (loading) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center text-(--muted-fg) space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-sky-500" />
        <p className="font-bold tracking-tight">Loading Poll Data...</p>
      </div>
    );
  }

  if (!data) return <div className="p-12 text-center text-(--muted-fg)">Failed to load.</div>;

  const { polls, summary } = data;

  return (
    <div className="fade-in max-w-6xl space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
          <BarChart2 className="w-8 h-8 text-sky-500" />
          Poll Results Console
        </h1>
        <p className="text-(--muted-fg)">Live results from every community poll — real vote distributions.</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Polls', value: summary.totalPolls, icon: PieChart, color: 'text-sky-600', bg: 'bg-sky-50' },
          { label: 'Total Votes', value: summary.totalVotes, icon: Vote, color: 'text-violet-600', bg: 'bg-violet-50' },
          { label: 'Avg Votes/Poll', value: summary.avgVotesPerPoll, icon: Users, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Knowledge Checks', value: summary.knowledgeCount, icon: BarChart2, color: 'text-amber-600', bg: 'bg-amber-50' },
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

      {/* Filters */}
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-slate-400" />
        {[
          { key: 'ALL', label: 'All Polls' },
          { key: 'OPINION', label: 'Opinion' },
          { key: 'KNOWLEDGE_CHECK', label: 'Knowledge Check' },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
              filter === f.key
                ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Poll Cards */}
      <div className="space-y-4">
        {polls.length === 0 ? (
          <div className="glass-card p-12 text-center border-dashed rounded-3xl">
            <BarChart2 className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-700">No polls found</h3>
            <p className="text-slate-500 mt-1">Polls will appear here once users create them.</p>
          </div>
        ) : (
          polls.map((poll: any) => (
            <div key={poll.id} className="glass-card p-6 border border-slate-200 rounded-2xl hover:border-sky-200 transition-colors">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 mb-4">
                <div className="flex-1">
                  <p className="font-bold text-slate-800 text-[15px] leading-snug">{poll.question}</p>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className="text-xs text-slate-400">by <span className="font-bold text-slate-600">{poll.author}</span></span>
                    {poll.subject && (
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-600 font-bold">{poll.subject}</span>
                    )}
                    <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider ${
                      poll.type === 'OPINION' ? 'bg-sky-100 text-sky-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {poll.type?.replace('_', ' ')}
                    </span>
                    {poll.isAnonymous && (
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-200 text-slate-600 font-bold">Anonymous</span>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-lg font-black text-sky-500">{poll.totalVotes}</p>
                  <p className="text-[10px] text-slate-400 font-bold">total votes</p>
                </div>
              </div>

              {/* Option bars */}
              <div className="space-y-2">
                {poll.options.map((option: any) => {
                  const isWinner = option.votes > 0 && option.votes === Math.max(...poll.options.map((o: any) => o.votes));
                  return (
                    <div key={option.id} className="relative">
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-sm font-medium ${isWinner ? 'text-sky-700 font-bold' : 'text-slate-600'}`}>
                          {option.text}
                        </span>
                        <span className={`text-xs font-bold ${isWinner ? 'text-sky-600' : 'text-slate-400'}`}>
                          {option.votes} ({option.percentage}%)
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${isWinner ? 'bg-sky-500' : 'bg-slate-300'}`}
                          style={{ width: `${option.percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <span>{poll.createdAt ? formatRelativeTime(poll.createdAt) : '—'}</span>
                {poll.expiresAt && (
                  <span className="text-rose-400 font-bold">Expires: {new Date(poll.expiresAt).toLocaleDateString()}</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
