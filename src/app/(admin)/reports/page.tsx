'use client';

import { useState, useEffect } from 'react';
import { Flag, Search, CheckCircle, XCircle, Clock, ShieldAlert, AlertTriangle, AlertCircle, Ban, UserX, RefreshCcw, ExternalLink, Eye, ChevronDown, X, MessageSquareWarning, Inbox } from 'lucide-react';
import ConfirmModal from '@/components/ui/ConfirmModal';

interface Report {
  id: number;
  reporter_id: number;
  item_type: 'DOUBT' | 'ANSWER' | 'IDEA' | 'GROUP_MESSAGE' | 'NOTE';
  item_id: number;
  reason: string;
  reason_text?: string | null;
  category?: string | null;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | null;
  anonymous?: boolean;
  evidence_url?: string | null;
  status: 'PENDING' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED';
  created_at: string;
  reporter_name?: string;
}

const severityConfig = {
  HIGH: { label: 'High', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', icon: ShieldAlert, dot: 'bg-rose-500' },
  MEDIUM: { label: 'Medium', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', icon: AlertTriangle, dot: 'bg-amber-500' },
  LOW: { label: 'Low', bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200', icon: AlertCircle, dot: 'bg-slate-400' },
};

const statusConfig = {
  PENDING: { label: 'Pending', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', icon: Clock },
  REVIEWED: { label: 'Reviewed', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', icon: Search },
  RESOLVED: { label: 'Resolved', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', icon: CheckCircle },
  DISMISSED: { label: 'Dismissed', bg: 'bg-slate-100', text: 'text-slate-500', border: 'border-slate-200', icon: XCircle },
};

function formatCategory(cat: string) {
  return cat.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function getCleanReasonText(report: Report): string | null {
  // If reason_text is already clean, use it
  if (report.reason_text && !report.reason_text.trim().startsWith('{')) {
    return report.reason_text;
  }
  // If reason_text starts with { it's raw JSON — ignore it
  // If reason (legacy) is not JSON, use it
  if (report.reason && !report.reason.trim().startsWith('{')) {
    return report.reason;
  }
  // Try to extract details from JSON reason
  if (report.reason && report.reason.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(report.reason.trim());
      if (parsed.details && typeof parsed.details === 'string') return parsed.details;
    } catch { /* ignore */ }
  }
  return null;
}

function getCategory(report: Report): string | null {
  if (report.category) return report.category;
  if (report.reason && report.reason.trim().startsWith('{')) {
    try { return JSON.parse(report.reason.trim()).category || null; } catch { /* */ }
  }
  return null;
}

function getSeverity(report: Report): string | null {
  if (report.severity) return report.severity;
  if (report.reason && report.reason.trim().startsWith('{')) {
    try { return JSON.parse(report.reason.trim()).severity || null; } catch { /* */ }
  }
  return null;
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PENDING' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED'>('ALL');
  const [filterSeverity, setFilterSeverity] = useState<'' | 'LOW' | 'MEDIUM' | 'HIGH'>('');
  const [search, setSearch] = useState('');
  const [selectedReports, setSelectedReports] = useState<number[]>([]);
  const [detailReport, setDetailReport] = useState<Report | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'suspend' | 'ban' | 'resolve' | 'dismiss' | null>(null);
  const [confirmReportIds, setConfirmReportIds] = useState<number[]>([]);
  const [confirmDefaultDuration] = useState<number | undefined>(7);

  useEffect(() => { fetchReports(); }, []);

  const fetchReports = async () => {
    try {
      const res = await fetch('/api/admin/reports');
      if (!res.ok) throw new Error('Failed to fetch reports');
      const data = await res.json();
      setReports(data.reports || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedReports(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const openConfirm = (action: 'suspend' | 'ban' | 'resolve' | 'dismiss', ids?: number[]) => {
    const target = ids ?? selectedReports;
    if (!target || target.length === 0) return alert('Select at least one report');
    setConfirmAction(action);
    setConfirmReportIds(target);
    setConfirmOpen(true);
  };

  const runBulkAction = async (action: 'suspend' | 'ban' | 'resolve' | 'dismiss', overrideReportIds?: number[], durationDays?: number | undefined) => {
    const ids = overrideReportIds ?? selectedReports;
    if (!ids || ids.length === 0) return alert('Select at least one report');
    try {
      const res = await fetch('/api/admin/reports/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportIds: ids, action, durationDays })
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        console.error('Server error info:', errorData);
        throw new Error(errorData?.detail || 'Action failed');
      }
      const result = await res.json();
      console.log('[ADMIN] Action result:', result);
      await fetchReports();
      if (!overrideReportIds) setSelectedReports([]);
      alert(`Action completed!\nUsers affected: ${result.actedOnUsers}\nReports found: ${result.debug?.reportsFound ?? '?'}\nOwner IDs: ${JSON.stringify(result.debug?.resolvedOwnerIds ?? [])}`);
    } catch (err: any) {
      console.error(err);
      alert('Failed to perform action: ' + err.message);
    }
  };

  const updateStatus = async (id: number, status: string) => {
    const original = [...reports];
    setReports(reports.map(r => r.id === id ? { ...r, status: status as any } : r));
    try {
      const res = await fetch('/api/admin/reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status })
      });
      if (!res.ok) throw new Error('Failed to update status');
    } catch (error) {
      console.error(error);
      setReports(original);
      alert('Failed to update report status');
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="fade-in space-y-6 max-w-6xl mx-auto pb-12">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-100 rounded-2xl animate-pulse" />
          <div className="space-y-2">
            <div className="h-7 w-44 bg-slate-100 animate-pulse rounded-lg" />
            <div className="h-4 w-64 bg-slate-50 animate-pulse rounded-lg" />
          </div>
        </div>
        <div className="grid gap-4">
          {[1,2,3].map(i => <div key={i} className="h-32 bg-slate-50 animate-pulse rounded-2xl border border-slate-100" />)}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="max-w-lg mx-auto mt-20 p-8 bg-white border border-rose-100 rounded-3xl shadow-lg flex flex-col items-center text-center gap-4">
        <div className="w-16 h-16 rounded-full bg-rose-50 border-2 border-rose-100 flex items-center justify-center text-rose-500">
          <XCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Failed to load reports</h2>
        <p className="text-slate-500 text-sm">{error}</p>
        <button onClick={fetchReports} className="mt-2 px-6 py-2.5 bg-slate-900 text-white rounded-xl hover:bg-black transition-colors font-semibold text-sm flex items-center gap-2">
          <RefreshCcw className="w-4 h-4" /> Retry
        </button>
      </div>
    );
  }

  const pendingCount = reports.filter(r => r.status === 'PENDING').length;
  const highSeverityCount = reports.filter(r => getSeverity(r) === 'HIGH' && r.status === 'PENDING').length;

  const filteredReports = reports
    .filter(r => filterStatus === 'ALL' ? true : r.status === filterStatus)
    .filter(r => filterSeverity ? getSeverity(r) === filterSeverity : true)
    .filter(r => {
      if (!search.trim()) return true;
      const s = search.toLowerCase();
      const cleanReason = getCleanReasonText(r) || '';
      return (r.reporter_name || '').toLowerCase().includes(s) || cleanReason.toLowerCase().includes(s) || String(r.item_id).includes(s);
    });

  return (
    <div className="fade-in space-y-6 max-w-6xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-100 text-rose-600 text-[10px] font-bold tracking-widest uppercase mb-3">
            <ShieldAlert className="w-3 h-3" /> Moderation
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">User Reports</h1>
          <p className="text-sm text-slate-500 mt-1">Review and resolve community-flagged content.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-4 py-2 rounded-xl bg-white border border-slate-200 shadow-sm text-center min-w-[80px]">
            <div className="text-xl font-extrabold text-slate-900 leading-none">{pendingCount}</div>
            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1">Pending</div>
          </div>
          {highSeverityCount > 0 && (
            <div className="px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 shadow-sm text-center min-w-[80px]">
              <div className="text-xl font-extrabold text-rose-600 leading-none">{highSeverityCount}</div>
              <div className="text-[9px] font-bold text-rose-500 uppercase tracking-wider mt-1">Critical</div>
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reports..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100 outline-none text-sm font-medium placeholder:text-slate-400 transition-all"
          />
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="appearance-none pl-3 pr-8 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100 outline-none"
            >
              <option value="ALL">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="REVIEWED">Reviewed</option>
              <option value="RESOLVED">Resolved</option>
              <option value="DISMISSED">Dismissed</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>
          <div className="relative">
            <select
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value as any)}
              className="appearance-none pl-3 pr-8 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100 outline-none"
            >
              <option value="">All Severity</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedReports.length > 0 && (
        <div className="flex items-center gap-2 p-3 bg-indigo-50 border border-indigo-100 rounded-xl animate-in slide-in-from-top-2">
          <span className="text-sm font-bold text-indigo-700">{selectedReports.length} selected</span>
          <div className="h-4 w-px bg-indigo-200 mx-1" />
          <button onClick={() => runBulkAction('resolve')} className="px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 text-xs font-bold transition-colors">Resolve</button>
          <button onClick={() => runBulkAction('dismiss')} className="px-3 py-1.5 rounded-lg bg-white text-slate-600 hover:bg-slate-100 text-xs font-bold border border-slate-200 transition-colors">Dismiss</button>
          <button onClick={() => openConfirm('suspend')} className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-200 text-xs font-bold transition-colors">Suspend</button>
          <button onClick={() => openConfirm('ban')} className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200 text-xs font-bold transition-colors">Ban</button>
          <button onClick={() => setSelectedReports([])} className="ml-auto p-1 rounded-lg hover:bg-indigo-100 text-indigo-400 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Report Cards */}
      <div className="space-y-3">
        {filteredReports.map((report) => {
          const category = getCategory(report);
          const severity = getSeverity(report) as keyof typeof severityConfig | null;
          const reasonText = getCleanReasonText(report);
          const sevConfig = severity ? severityConfig[severity] : null;
          const statConfig = statusConfig[report.status];
          const StatIcon = statConfig.icon;

          return (
            <div
              key={report.id}
              className={`group relative bg-white rounded-2xl border transition-all duration-200 hover:shadow-md ${
                selectedReports.includes(report.id)
                  ? 'border-indigo-300 ring-2 ring-indigo-100 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="p-5">
                {/* Top row: checkbox + meta + status + actions */}
                <div className="flex items-start gap-4">
                  {/* Checkbox */}
                  <input
                    type="checkbox"
                    checked={selectedReports.includes(report.id)}
                    onChange={() => toggleSelect(report.id)}
                    className="mt-1 w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer shrink-0"
                  />

                  {/* Main content */}
                  <div className="flex-1 min-w-0">
                    {/* Row 1: ID + reporter + date | status + actions */}
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <span className="text-sm font-extrabold text-slate-900">#{report.id}</span>
                        <span className="text-xs text-slate-400">•</span>
                        {report.anonymous ? (
                          <span className="text-xs font-medium text-slate-400 italic">Anonymous</span>
                        ) : (
                          <span className="text-xs font-semibold text-indigo-600">{report.reporter_name || 'Unknown'}</span>
                        )}
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs text-slate-400 font-medium">
                          {new Date(report.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {/* Status badge */}
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${statConfig.bg} ${statConfig.text} border ${statConfig.border}`}>
                          <StatIcon className="w-3 h-3" />
                          {statConfig.label}
                        </span>

                        {/* Quick actions */}
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => setDetailReport(report)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {report.status === 'PENDING' && (
                            <>
                              <button
                                onClick={() => updateStatus(report.id, 'RESOLVED')}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                                title="Resolve"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => updateStatus(report.id, 'DISMISSED')}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                                title="Dismiss"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Row 2: Tags (category + severity + item type) */}
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      {/* Item type */}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-bold border border-slate-200">
                        <MessageSquareWarning className="w-3 h-3" />
                        {report.item_type} #{report.item_id}
                      </span>

                      {/* Category */}
                      {category && (
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-bold border border-indigo-100">
                          {formatCategory(category)}
                        </span>
                      )}

                      {/* Severity */}
                      {sevConfig && (
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${sevConfig.bg} ${sevConfig.text} border ${sevConfig.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${sevConfig.dot}`} />
                          {sevConfig.label}
                        </span>
                      )}
                    </div>

                    {/* Row 3: Reason text */}
                    {reasonText ? (
                      <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">{reasonText}</p>
                    ) : (
                      <p className="text-sm text-slate-400 italic">No additional details provided.</p>
                    )}

                    {/* Evidence link */}
                    {report.evidence_url && (
                      <a href={report.evidence_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline">
                        <ExternalLink className="w-3 h-3" /> View evidence
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Empty state */}
        {filteredReports.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 bg-slate-50 border-2 border-dashed border-slate-200 rounded-full flex items-center justify-center mb-4">
              <Inbox className="w-7 h-7 text-slate-300" />
            </div>
            <h3 className="text-base font-bold text-slate-700">No reports found</h3>
            <p className="text-sm text-slate-400 mt-1">Adjust your filters or check back later.</p>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {detailReport && (() => {
        const category = getCategory(detailReport);
        const severity = getSeverity(detailReport) as keyof typeof severityConfig | null;
        const reasonText = getCleanReasonText(detailReport);
        const sevConfig = severity ? severityConfig[severity] : null;
        const statConfig = statusConfig[detailReport.status];
        const StatIcon = statConfig.icon;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setDetailReport(null)} />
            <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden relative z-10 flex flex-col max-h-[85vh]">
              {/* Modal header */}
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
                    <Flag className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">Report #{detailReport.id}</h3>
                    <span className="text-xs text-slate-400 font-medium">{new Date(detailReport.created_at).toLocaleString()}</span>
                  </div>
                </div>
                <button onClick={() => setDetailReport(null)} className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal body */}
              <div className="p-6 overflow-y-auto flex-1 space-y-5">
                {/* Status + Severity + Category tags */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${statConfig.bg} ${statConfig.text} border ${statConfig.border}`}>
                    <StatIcon className="w-3.5 h-3.5" /> {statConfig.label}
                  </span>
                  {sevConfig && (
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${sevConfig.bg} ${sevConfig.text} border ${sevConfig.border}`}>
                      <sevConfig.icon className="w-3.5 h-3.5" /> {sevConfig.label} Severity
                    </span>
                  )}
                  {category && (
                    <span className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-100">
                      {formatCategory(category)}
                    </span>
                  )}
                </div>

                {/* Info grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Reporter</div>
                    <div className="text-sm font-bold text-slate-900">
                      {detailReport.anonymous ? (
                        <span className="text-slate-400 italic flex items-center gap-1.5">
                          <UserX className="w-3.5 h-3.5" /> Anonymous
                        </span>
                      ) : (
                        detailReport.reporter_name || 'Unknown User'
                      )}
                    </div>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Flagged Content</div>
                    <div className="text-sm font-bold text-slate-900">
                      {detailReport.item_type} <span className="text-slate-400">#{detailReport.item_id}</span>
                    </div>
                  </div>
                </div>

                {/* Reason text */}
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Report Details</div>
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                    {reasonText ? (
                      <p className="text-sm text-slate-700 font-medium leading-relaxed whitespace-pre-wrap">{reasonText}</p>
                    ) : (
                      <p className="text-sm text-slate-400 italic">No additional details provided by the reporter.</p>
                    )}
                  </div>
                </div>

                {/* Evidence */}
                {detailReport.evidence_url && (
                  <a href={detailReport.evidence_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 text-blue-700 font-semibold text-sm border border-blue-100 hover:bg-blue-100 transition-colors">
                    <ExternalLink className="w-4 h-4" /> View Evidence
                  </a>
                )}
              </div>

              {/* Modal actions */}
              <div className="p-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  <button onClick={() => { setDetailReport(null); openConfirm('resolve', [detailReport.id]); }} className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 font-bold text-sm transition-colors flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4" /> Resolve
                  </button>
                  <button onClick={() => { setDetailReport(null); openConfirm('dismiss', [detailReport.id]); }} className="px-4 py-2 rounded-xl bg-white text-slate-600 hover:bg-slate-50 border border-slate-200 font-bold text-sm transition-colors flex items-center gap-1.5">
                    <XCircle className="w-4 h-4" /> Dismiss
                  </button>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => { setDetailReport(null); openConfirm('suspend', [detailReport.id]); }} className="px-4 py-2 rounded-xl bg-amber-500 text-white hover:bg-amber-600 font-bold text-sm transition-colors flex items-center gap-1.5 shadow-sm">
                    <UserX className="w-4 h-4" /> Suspend
                  </button>
                  <button onClick={() => { setDetailReport(null); openConfirm('ban', [detailReport.id]); }} className="px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-black font-bold text-sm transition-colors flex items-center gap-1.5 shadow-sm">
                    <Ban className="w-4 h-4" /> Ban
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <ConfirmModal
        isOpen={confirmOpen}
        title={confirmAction === 'ban' ? 'Ban Content Owner' : confirmAction === 'suspend' ? 'Suspend Owner' : 'Confirm Action'}
        description={confirmAction === 'suspend' ? 'Suspend the owner of the reported content for the specified duration.' : confirmAction === 'ban' ? 'Permanently ban the owner. This is irreversible.' : 'Are you sure you want to proceed?'}
        confirmLabel={confirmAction === 'ban' ? 'Ban Permanently' : 'Confirm'}
        danger={confirmAction === 'ban'}
        showDurationInput={confirmAction === 'suspend'}
        defaultDuration={confirmDefaultDuration}
        onCancel={() => { setConfirmOpen(false); setConfirmAction(null); setConfirmReportIds([]); }}
        onConfirm={async (duration) => {
          setConfirmOpen(false);
          if (!confirmAction) return;
          await runBulkAction(confirmAction, confirmReportIds, duration);
          setConfirmAction(null);
          setConfirmReportIds([]);
        }}
      />
    </div>
  );
}
