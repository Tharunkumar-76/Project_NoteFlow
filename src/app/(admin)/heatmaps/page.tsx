'use client';

import { useState, useEffect, useMemo } from 'react';
import { Grid3x3, Loader2, Calendar, TrendingUp, Clock, Flame } from 'lucide-react';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getHeatColor(count: number, max: number): string {
  if (count === 0) return 'bg-slate-100';
  const ratio = count / max;
  if (ratio < 0.25) return 'bg-emerald-200';
  if (ratio < 0.5) return 'bg-emerald-400';
  if (ratio < 0.75) return 'bg-emerald-500';
  return 'bg-emerald-600';
}

function getHourlyHeatColor(count: number, max: number): string {
  if (count === 0) return 'bg-slate-100';
  const ratio = count / max;
  if (ratio < 0.25) return 'bg-indigo-200';
  if (ratio < 0.5) return 'bg-indigo-400';
  if (ratio < 0.75) return 'bg-indigo-500';
  return 'bg-indigo-600';
}

export default function UsageHeatmapsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/admin/heatmaps');
        if (!res.ok) throw new Error('Failed to load');
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  // Build week columns from daily data
  const { weeks, maxDaily, monthMarkers } = useMemo(() => {
    if (!data?.dailyData) return { weeks: [], maxDaily: 1, monthMarkers: [] };
    const dailyData = data.dailyData;
    const maxD = Math.max(...dailyData.map((d: any) => d.count), 1);

    // Group into weeks (each week = 7 days, column in the grid)
    const w: any[][] = [];
    let currentWeek: any[] = [];
    
    // Find what day of week the first date starts on
    const firstDate = new Date(dailyData[0].date);
    const startDay = firstDate.getDay();
    
    // Pad the first week with empty cells
    for (let i = 0; i < startDay; i++) {
      currentWeek.push(null);
    }
    
    const markers: { week: number; month: string }[] = [];
    let lastMonth = -1;

    dailyData.forEach((entry: any, idx: number) => {
      const d = new Date(entry.date);
      const month = d.getMonth();
      if (month !== lastMonth) {
        markers.push({ week: w.length, month: MONTH_LABELS[month] });
        lastMonth = month;
      }

      currentWeek.push(entry);
      if (currentWeek.length === 7) {
        w.push(currentWeek);
        currentWeek = [];
      }
    });
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) currentWeek.push(null);
      w.push(currentWeek);
    }

    return { weeks: w, maxDaily: maxD, monthMarkers: markers };
  }, [data]);

  const maxHourly = useMemo(() => {
    if (!data?.hourlyGrid) return 1;
    return Math.max(...data.hourlyGrid.flat(), 1);
  }, [data]);

  if (loading) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center text-(--muted-fg) space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-500" />
        <p className="font-bold tracking-tight">Aggregating Activity Data...</p>
      </div>
    );
  }

  if (!data) {
    return <div className="p-12 text-center text-(--muted-fg)">Failed to load heatmap data.</div>;
  }

  const { summary, hourlyGrid } = data;

  return (
    <div className="fade-in max-w-7xl space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
          <Grid3x3 className="w-8 h-8 text-emerald-500" />
          Usage Heatmaps
        </h1>
        <p className="text-(--muted-fg)">GitHub-style activity intensity map from real platform data.</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Activities', value: summary.totalActivities.toLocaleString(), icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Active Days', value: `${summary.activeDays} / 365`, icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Avg Daily', value: summary.averageDaily, icon: Flame, color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'Peak Hour', value: `${summary.busiestHour}:00`, icon: Clock, color: 'text-indigo-600', bg: 'bg-indigo-50' },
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

      {/* Year Heatmap */}
      <div className="glass-card p-6 border border-slate-200 rounded-3xl overflow-x-auto">
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-emerald-500" /> Year Activity Map
        </h2>

        {/* Month labels */}
        <div className="flex gap-0 ml-10 mb-1">
          {monthMarkers.map((m, i) => (
            <div
              key={i}
              className="text-[10px] font-bold text-slate-400 uppercase"
              style={{ position: 'relative', left: `${m.week * 14}px` }}
            >
              {m.month}
            </div>
          ))}
        </div>

        <div className="flex gap-[1px] relative" onMouseLeave={() => setTooltip(null)}>
          {/* Day labels */}
          <div className="flex flex-col gap-[1px] mr-1 shrink-0 pt-0">
            {DAY_LABELS.map((d, i) => (
              <div key={d} className="h-[13px] flex items-center text-[9px] font-bold text-slate-400 w-8">
                {i % 2 === 1 ? d : ''}
              </div>
            ))}
          </div>

          {/* Grid */}
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-[1px]">
              {week.map((day: any, di: number) => (
                <div
                  key={di}
                  className={`w-[13px] h-[13px] rounded-sm transition-all ${
                    day ? getHeatColor(day.count, maxDaily) : 'bg-transparent'
                  } ${day ? 'hover:ring-2 hover:ring-slate-400 cursor-default' : ''}`}
                  onMouseEnter={(e) => {
                    if (day) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setTooltip({
                        text: `${day.date}: ${day.count} activit${day.count === 1 ? 'y' : 'ies'}`,
                        x: rect.left + rect.width / 2,
                        y: rect.top - 8
                      });
                    }
                  }}
                  onMouseLeave={() => setTooltip(null)}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 mt-4 justify-end text-[10px] text-slate-500">
          <span>Less</span>
          <div className="w-3 h-3 rounded-sm bg-slate-100" />
          <div className="w-3 h-3 rounded-sm bg-emerald-200" />
          <div className="w-3 h-3 rounded-sm bg-emerald-400" />
          <div className="w-3 h-3 rounded-sm bg-emerald-500" />
          <div className="w-3 h-3 rounded-sm bg-emerald-600" />
          <span>More</span>
        </div>
      </div>

      {/* Hourly Heatmap */}
      <div className="glass-card p-6 border border-slate-200 rounded-3xl">
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-indigo-500" /> Weekly Hourly Patterns
        </h2>
        <p className="text-sm text-slate-500 mb-6">Activity intensity by day of week and hour (last 7 days)</p>

        <div className="overflow-x-auto">
          <div className="min-w-[700px]">
            {/* Hour labels */}
            <div className="flex gap-[2px] ml-12 mb-1">
              {Array.from({ length: 24 }, (_, i) => (
                <div key={i} className="w-[26px] text-center text-[9px] font-bold text-slate-400">
                  {i % 3 === 0 ? `${i}` : ''}
                </div>
              ))}
            </div>

            {/* Grid rows */}
            {DAY_LABELS.map((day, di) => (
              <div key={day} className="flex items-center gap-[2px] mb-[2px]">
                <span className="w-10 text-[11px] font-bold text-slate-500 text-right mr-2 shrink-0">{day}</span>
                {hourlyGrid[di].map((count: number, hi: number) => (
                  <div
                    key={hi}
                    className={`w-[26px] h-[26px] rounded-md ${getHourlyHeatColor(count, maxHourly)} transition-all hover:ring-2 hover:ring-indigo-300 cursor-default flex items-center justify-center`}
                    title={`${day} ${hi}:00 — ${count} activities`}
                  >
                    {count > 0 && <span className="text-[8px] font-bold text-white/80">{count}</span>}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 mt-4 justify-end text-[10px] text-slate-500">
          <span>Less</span>
          <div className="w-3 h-3 rounded-sm bg-slate-100" />
          <div className="w-3 h-3 rounded-sm bg-indigo-200" />
          <div className="w-3 h-3 rounded-sm bg-indigo-400" />
          <div className="w-3 h-3 rounded-sm bg-indigo-500" />
          <div className="w-3 h-3 rounded-sm bg-indigo-600" />
          <span>More</span>
        </div>
      </div>

      {/* Tooltip overlay */}
      {tooltip && (
        <div
          className="fixed z-50 px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg shadow-xl pointer-events-none"
          style={{ left: tooltip.x, top: tooltip.y, transform: 'translate(-50%, -100%)' }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}
