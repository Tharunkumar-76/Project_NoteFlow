'use client';

import { useState, useEffect } from 'react';
import { Activity, Clock, Search } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';

interface ActivityLog {
  id: number;
  user_id: number;
  action_type: string;
  item_id: number | null;
  duration_seconds: number;
  created_at: string;
  users: {
    name: string;
    email: string;
    role: string;
  };
}

export default function AdminActivityPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const logsPerPage = 10;

  useEffect(() => {
    async function fetchLogs() {
      try {
        const res = await fetch('/api/admin/activity');
        if (res.ok) {
          const data = await res.json();
          setLogs(data.logs);
        }
      } catch (e) {
        console.error('Failed to fetch logs:', e);
      } finally {
        setLoading(false);
      }
    }
    fetchLogs();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchLogs, 30000);
    return () => clearInterval(interval);
  }, []);

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.users.name.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'ALL' || log.action_type === filterType;
    return matchesSearch && matchesType;
  });

  // Pagination
  const indexOfLastLog = currentPage * logsPerPage;
  const indexOfFirstLog = indexOfLastLog - logsPerPage;
  const currentLogs = filteredLogs.slice(indexOfFirstLog, indexOfLastLog);
  const totalPages = Math.ceil(filteredLogs.length / logsPerPage);

  // Reset page when search/filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterType]);

  const getActionColor = (action: string) => {
    if (action.includes('UPLOAD') || action.includes('ASK') || action.includes('CREATE')) return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
    if (action.includes('VIEW') || action.includes('WATCH')) return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
    if (action.includes('DELETE') || action.includes('REMOVE')) return 'bg-red-500/10 text-red-500 border-red-500/20';
    return 'bg-(--muted) text-(--muted-fg) border-(--border-color)';
  };
  
  const getActionName = (action: string) => {
     return action.replace(/_/g, ' ');
  };

  return (
    <div className="fade-in space-y-6 relative h-full flex flex-col">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2 flex items-center gap-3">
             <Activity className="w-8 h-8 text-sky-500" />
             System Activity Log
          </h1>
          <p className="text-(--muted-fg) flex items-center gap-2">
             <span className="relative flex h-2 w-2">
               <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
               <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
             </span>
             Live trailing 200 system events across NoteFlow.
          </p>
        </div>
        
        <div className="flex gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-[250px]">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-(--muted-fg) focus-within:text-(--primary) transition-colors" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by user name..."
                  className="py-2.5 pl-[2.75rem] pr-4 w-full rounded-xl bg-(--card) border border-(--border-color) focus:border-sky-500 outline-none transition-all text-[15px] shadow-sm text-(--fg)"
                />
            </div>
            <select 
              value={filterType} 
              onChange={(e) => setFilterType(e.target.value)}
              className="py-2.5 px-4 rounded-xl bg-(--card) border border-(--border-color) focus:border-sky-500 outline-none transition-all text-[15px] shadow-sm text-(--fg) cursor-pointer"
            >
              <option value="ALL">All Actions</option>
              {/* Extract unique action types from the loaded logs dynamically to avoid hardcoding if enum changes */}
              {Array.from(new Set(logs.map(log => log.action_type))).map(type => (
                 <option key={type} value={type}>{getActionName(type)}</option>
              ))}
            </select>
        </div>
      </div>

      <div className="glass-card transform-none! overflow-hidden border border-sky-500/10 shadow-lg flex-1 flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase bg-(--muted) text-(--muted-fg) border-b border-(--border-color)">
              <tr>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Action</th>
                <th className="px-6 py-4">Context (Item ID)</th>
                <th className="px-6 py-4">Time Elapsed</th>
                <th className="px-6 py-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                   <td colSpan={5} className="px-6 py-8 text-center text-(--muted-fg)">Loading system stream...</td>
                </tr>
              ) : currentLogs.map((log) => (
                <tr key={log.id} className="border-b border-(--border-color) hover:bg-(--muted)/30 transition-colors">
                  <td className="px-6 py-4">
                     <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-sky-500/10 text-sky-500 border border-sky-500/20 flex items-center justify-center font-bold text-xs">
                          {log.users.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-(--fg)">{log.users.name}</div>
                          <div className="text-xs text-(--muted-fg)">{log.users.role}</div>
                        </div>
                     </div>
                  </td>
                  <td className="px-6 py-4">
                     <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold font-mono border uppercase tracking-wider ${getActionColor(log.action_type)}`}>
                        {getActionName(log.action_type)}
                     </span>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-(--muted-fg)">
                     {log.item_id ? `#${log.item_id}` : '—'}
                  </td>
                  <td className="px-6 py-4 text-(--muted-fg)">
                     {log.duration_seconds > 0 ? (
                       <span className="flex items-center gap-1.5"><Clock className="w-3 h-3" /> {Math.round(log.duration_seconds / 60)}m {log.duration_seconds % 60}s</span>
                     ) : '—'}
                  </td>
                  <td className="px-6 py-4 text-right text-(--muted-fg)">
                     {formatRelativeTime(log.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {!loading && currentLogs.length === 0 && (
             <div className="text-center py-12 text-(--muted-fg) flex flex-col items-center gap-3">
                <Activity className="w-10 h-10 opacity-20" />
                <p>No activity records found.</p>
             </div>
          )}
        </div>

        {/* Pagination Console */}
        {!loading && totalPages > 1 && (
           <div className="border-t border-(--border-color) p-4 flex items-center justify-between bg-(--muted)/20 mt-auto">
              <span className="text-sm text-(--muted-fg)">Showing {indexOfFirstLog + 1} to {Math.min(indexOfLastLog, filteredLogs.length)} of {filteredLogs.length} entries</span>
              <div className="flex gap-1">
                 <button 
                   onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                   disabled={currentPage === 1}
                   className="px-3 py-1.5 border border-(--border-color) rounded bg-(--card) hover:bg-(--muted) disabled:opacity-50 text-sm font-medium"
                 >
                   Prev
                 </button>
                 <button 
                   onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                   disabled={currentPage === totalPages}
                   className="px-3 py-1.5 border border-(--border-color) rounded bg-(--card) hover:bg-(--muted) disabled:opacity-50 text-sm font-medium"
                 >
                   Next
                 </button>
              </div>
           </div>
        )}
      </div>
    </div>
  );
}
