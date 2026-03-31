'use client';

import { useState, useEffect } from 'react';
import { ShieldCheck, Search, Database, ShieldAlert, ArrowDownUp } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';

interface AuditLog {
  id: number;
  admin_id: number;
  action: string;
  details: string | null;
  created_at: string;
  users: { name: string; email: string };
}

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const logsPerPage = 10;

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/admin/audit');
      const data = await res.json();
      if (data.logs) setLogs(data.logs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(l => 
     l.users.name.toLowerCase().includes(search.toLowerCase()) ||
     l.action.toLowerCase().includes(search.toLowerCase()) ||
     (l.details && l.details.toLowerCase().includes(search.toLowerCase()))
  );

  // Pagination
  const indexOfLastLog = currentPage * logsPerPage;
  const indexOfFirstLog = indexOfLastLog - logsPerPage;
  const currentLogs = filteredLogs.slice(indexOfFirstLog, indexOfLastLog);
  const totalPages = Math.ceil(filteredLogs.length / logsPerPage);

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  return (
    <div className="fade-in space-y-6 relative h-full flex flex-col">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2 flex items-center gap-3">
             <ShieldCheck className="w-8 h-8 text-rose-500" />
             Admin Audit Trail
          </h1>
          <p className="text-(--muted-fg)">Immutable record of all sensitive administrative actions taken on the platform.</p>
        </div>
        
        <div className="flex items-center gap-3">
            <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-(--muted-fg)" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search admin name, action, or details..."
                  className="py-2.5 pl-[2.75rem] pr-4 w-[320px] rounded-xl bg-(--card) border border-(--border-color) focus:border-rose-500 outline-none transition-all text-sm shadow-sm text-(--fg)"
                />
            </div>
            <button onClick={fetchLogs} className="py-2.5 px-4 rounded-xl bg-(--card) border border-(--border-color) hover:bg-(--muted) transition-colors shadow-sm flex items-center gap-2">
                <ArrowDownUp className="w-4 h-4" /> Refresh
            </button>
        </div>
      </div>

      <div className="glass-card flex-1 overflow-hidden border border-(--border-color) shadow-lg flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase bg-rose-500/5 text-rose-600 border-b border-rose-500/20">
              <tr>
                <th className="px-6 py-4">Timestamp</th>
                <th className="px-6 py-4">Administrator</th>
                <th className="px-6 py-4">Action Taken</th>
                <th className="px-6 py-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--border-color)">
              {loading ? (
                 <tr><td colSpan={4} className="px-6 py-12 text-center text-(--muted-fg)">Fetching security logs...</td></tr>
              ) : currentLogs.map(log => (
                <tr key={log.id} className="hover:bg-(--muted)/30 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-(--muted-fg) font-mono text-xs">
                     {new Date(log.created_at).toLocaleString()}
                     <p className="invisible h-0 group-hover/tr:visible text-rose-500 mt-1">{formatRelativeTime(log.created_at)}</p>
                  </td>
                  <td className="px-6 py-4">
                     <p className="font-bold text-(--fg)">{log.users.name}</p>
                     <p className="text-xs text-(--muted-fg)">{log.users.email}</p>
                  </td>
                  <td className="px-6 py-4">
                     <span className="px-2.5 py-1 rounded-md bg-rose-500/10 text-rose-500 border border-rose-500/20 font-mono text-xs font-bold uppercase tracking-wider">
                        {log.action}
                     </span>
                  </td>
                  <td className="px-6 py-4 text-(--muted-fg) max-w-xl truncate" title={log.details || ''}>
                     {log.details || <span className="italic opacity-50">No additional details</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {!loading && currentLogs.length === 0 && (
             <div className="text-center py-16 flex flex-col items-center">
                <Database className="w-12 h-12 text-(--muted-fg) opacity-30 mb-3" />
                <p className="text-(--muted-fg)">No audit logs match your search, or the log is empty.</p>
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
