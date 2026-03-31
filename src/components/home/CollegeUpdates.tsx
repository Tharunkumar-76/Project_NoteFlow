'use client';

import { useState, useEffect, useCallback } from 'react';
import { Newspaper, Megaphone, CalendarDays, ExternalLink, RefreshCw, AlertCircle, Radio } from 'lucide-react';
import { cn } from '@/lib/utils';

interface UpdateItem {
  title: string;
  url: string;
  category: 'news' | 'announcement' | 'event';
}

interface CollegeData {
  news: UpdateItem[];
  announcements: UpdateItem[];
  events: UpdateItem[];
  lastUpdated: string;
  error?: string;
}

type TabKey = 'news' | 'announcements' | 'events';

const tabs: { key: TabKey; label: string; icon: typeof Newspaper; color: string; bg: string; dotColor: string; badgeBg: string }[] = [
  { key: 'news', label: 'News', icon: Newspaper, color: 'text-blue-500', bg: 'bg-blue-500/10', dotColor: 'bg-blue-500', badgeBg: 'bg-blue-100 text-blue-700' },
  { key: 'announcements', label: 'Announcements', icon: Megaphone, color: 'text-amber-500', bg: 'bg-amber-500/10', dotColor: 'bg-amber-500', badgeBg: 'bg-amber-100 text-amber-700' },
  { key: 'events', label: 'Events', icon: CalendarDays, color: 'text-emerald-500', bg: 'bg-emerald-500/10', dotColor: 'bg-emerald-500', badgeBg: 'bg-emerald-100 text-emerald-700' },
];

export default function CollegeUpdates() {
  const [data, setData] = useState<CollegeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('news');
  const [refreshing, setRefreshing] = useState(false);

  const fetchUpdates = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError(false);
      const res = await fetch('/api/college-updates');
      if (!res.ok) throw new Error('Failed to fetch');
      const json: CollegeData = await res.json();
      setData(json);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchUpdates();

    // Auto-refresh every 30 minutes
    const interval = setInterval(() => fetchUpdates(true), 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchUpdates]);

  const currentItems = data ? data[activeTab] : [];
  const currentTab = tabs.find((t) => t.key === activeTab)!;

  return (
    <section className="w-full py-24 bg-white relative overflow-hidden">
      {/* Subtle background pattern */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.025]"
           style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)', backgroundSize: '40px 40px' }} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 border border-red-100 text-red-600 text-sm font-medium mb-6">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
            </span>
            Live Updates
          </div>

          <h2 className="text-3xl md:text-4xl font-bold text-zinc-900 mb-4">
            Vel Tech Campus Updates
          </h2>
          <p className="text-lg text-zinc-500">
            Stay informed with the latest news, announcements, and events from your campus — updated automatically.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center justify-center gap-2 mb-10">
          {tabs.map((tab) => {
            const count = data ? data[tab.key].length : 0;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 border',
                  isActive
                    ? 'bg-zinc-900 text-white border-zinc-900 shadow-lg shadow-zinc-900/20'
                    : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50'
                )}
              >
                <tab.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
                {count > 0 && (
                  <span className={cn(
                    'text-xs px-1.5 py-0.5 rounded-full font-semibold min-w-[20px] text-center',
                    isActive ? 'bg-white/20 text-white' : 'bg-zinc-100 text-zinc-500'
                  )}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}

          {/* Refresh Button */}
          <button
            onClick={() => fetchUpdates(true)}
            disabled={refreshing}
            className="ml-2 p-2.5 rounded-full border border-zinc-200 text-zinc-400 hover:text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50 transition-all disabled:opacity-50"
            title="Refresh updates"
          >
            <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-2xl border border-zinc-100 p-5 animate-pulse">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-zinc-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-zinc-100 rounded-lg w-3/4" />
                    <div className="h-3 bg-zinc-50 rounded-lg w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-red-50 mb-4">
              <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <h3 className="text-lg font-semibold text-zinc-700 mb-2">Unable to load updates</h3>
            <p className="text-zinc-400 mb-6 text-sm">Could not connect to Vel Tech website. Please try again.</p>
            <button
              onClick={() => fetchUpdates()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-zinc-900 text-white rounded-full text-sm font-medium hover:bg-zinc-800 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </div>
        )}

        {/* Cards Grid */}
        {!loading && !error && currentItems.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {currentItems.map((item, idx) => (
              <a
                key={`${item.url}-${idx}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="college-update-card group relative rounded-2xl border border-zinc-100 bg-white p-5 transition-all duration-300 hover:shadow-xl hover:shadow-zinc-200/50 hover:-translate-y-1 hover:border-zinc-200"
                style={{ animationDelay: `${idx * 0.06}s` }}
              >
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div className={cn(
                    'shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110',
                    currentTab.bg
                  )}>
                    <currentTab.icon className={cn('w-5 h-5', currentTab.color)} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-zinc-800 leading-snug line-clamp-2 group-hover:text-zinc-900 transition-colors mb-2">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider', currentTab.badgeBg)}>
                        {currentTab.label}
                      </span>
                      <span className="text-xs text-zinc-400 flex items-center gap-1 group-hover:text-(--primary) transition-colors">
                        Read more
                        <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>

                {/* Hover shimmer overlay */}
                <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none overflow-hidden">
                  <div className="absolute inset-0 bg-linear-to-r from-transparent via-blue-50/50 to-transparent -translate-x-full group-hover:translate-x-[200%] transition-transform duration-800" />
                </div>
              </a>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && currentItems.length === 0 && (
          <div className="text-center py-16">
            <div className={cn('inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4', currentTab.bg)}>
              <currentTab.icon className={cn('w-8 h-8', currentTab.color)} />
            </div>
            <h3 className="text-lg font-semibold text-zinc-700 mb-2">No {currentTab.label.toLowerCase()} right now</h3>
            <p className="text-zinc-400 text-sm">Check back later for new updates.</p>
          </div>
        )}

        {/* Last Updated Timestamp */}
        {data?.lastUpdated && (
          <div className="text-center mt-8">
            <p className="text-xs text-zinc-400 flex items-center justify-center gap-1.5">
              <Radio className="w-3 h-3" />
              Last synced: {new Date(data.lastUpdated).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              <span className="text-zinc-300">•</span>
              <a href="https://www.veltech.edu.in/" target="_blank" rel="noopener noreferrer" className="text-(--primary) hover:underline">
                veltech.edu.in
              </a>
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
