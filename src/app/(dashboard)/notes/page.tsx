'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  BookOpen, Search, Filter, FileText, Calendar, User,
  Download, Pencil, Trash2, X, Loader2, Play, HelpCircle, Library, Clock, Share2
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import BookmarkButton from '@/components/ui/BookmarkButton';
import FeatureDisabledState from '@/components/ui/FeatureDisabledState';

const VideosView = dynamic(() => import('@/app/(dashboard)/videos/page'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-3 border-(--primary) border-t-transparent rounded-full animate-spin" />
    </div>
  ),
});

const PapersView = dynamic(() => import('@/app/(dashboard)/papers/page'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-3 border-(--primary) border-t-transparent rounded-full animate-spin" />
    </div>
  ),
});

interface Note {
  id: number;
  title: string;
  description?: string;
  file_url: string;
  page_count: number;
  created_at: string;
  course_code: string;
  subject_name: string;
  department: string;
  semester: number;
  uploader_name: string;
  uploaded_by: number;
  unit?: number;
  view_count: number;
  download_count: number;
  bookmark_count: number;
  average_rating: number;
  rating_count: number;
}

interface Subject {
  id: number;
  course_code: string;
  name: string;
  department: string;
}

interface SessionUser {
  id: number;
  name: string;
  role: string;
}

export default function NotesPage() {
  const [libraryTab, setLibraryTab] = useState<'notes' | 'videos' | 'papers'>('notes');
  const [notes, setNotes] = useState<Note[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [featureEnabled, setFeatureEnabled] = useState(true);
  const router = useRouter();

  // Edit modal state
  const [editNote, setEditNote] = useState<Note | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete confirmation state
  const [deleteNote, setDeleteNote] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { showToast } = useToast();
  
  const handleComingSoon = (feature: string) => {
    showToast('info', 'Coming Soon', `${feature} will be available in a future update!`);
  };

  // Fetch current user
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [userRes, settingsRes] = await Promise.all([
          fetch('/api/auth/me'),
          fetch('/api/admin/settings')
        ]);
        
        const data = await userRes.json();
        if (!cancelled && data.user) setCurrentUser(data.user);

        if (settingsRes.ok) {
           const settings = await settingsRes.json();
           if (settings.enable_notes === false) {
              setFeatureEnabled(false);
           }
        }
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch('/api/subjects');
      const data = await res.json();
      if (!cancelled && data.subjects) setSubjects(data.subjects);
    })();
    return () => { cancelled = true; };
  }, []);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterDept) params.set('department', filterDept);
    if (filterSubject) params.set('courseCode', filterSubject);

    const res = await fetch(`/api/notes?${params}`);
    const data = await res.json();
    if (data.notes) setNotes(data.notes);
    setLoading(false);
  }, [filterDept, filterSubject]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const departments = [...new Set(subjects.map((s) => s.department))];

  const filteredNotes = notes.filter((n) =>
    n.title.toLowerCase().includes(search.toLowerCase()) ||
    n.course_code.toLowerCase().includes(search.toLowerCase()) ||
    n.subject_name.toLowerCase().includes(search.toLowerCase())
  );

  const canManage = (note: Note) =>
    currentUser && (note.uploaded_by === currentUser.id || currentUser.role === 'ADMIN');

  // ─── Edit handlers ───
  const openEdit = (note: Note) => {
    setEditNote(note);
    setEditTitle(note.title);
    setEditDescription(note.description || '');
  };

  const handleSaveEdit = async () => {
    if (!editNote || !editTitle.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/notes/${editNote.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editTitle.trim(), description: editDescription.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('success', 'Note updated', `"${editTitle.trim()}" has been saved.`);
        setNotes((prev) =>
          prev.map((n) =>
            n.id === editNote.id ? { ...n, title: editTitle.trim(), description: editDescription.trim() || undefined } : n
          )
        );
        setEditNote(null);
      } else {
        showToast('error', 'Update failed', data.error || 'Something went wrong.');
      }
    } catch {
      showToast('error', 'Update failed', 'Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ─── Delete handlers ───
  const handleDelete = async () => {
    if (!deleteNote) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/notes/${deleteNote.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        showToast('success', 'Note deleted', `"${deleteNote.title}" has been permanently removed.`);
        setNotes((prev) => prev.filter((n) => n.id !== deleteNote.id));
        setDeleteNote(null);
      } else {
        showToast('error', 'Delete failed', data.error || 'Something went wrong.');
      }
    } catch {
      showToast('error', 'Delete failed', 'Network error. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  if (!featureEnabled) return <FeatureDisabledState featureName="Notes Library" />;

  return (
    <div className="fade-in">
      {/* Library Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 shrink-0 rounded-xl bg-(--primary) text-white hover:opacity-90 transition-all shadow-sm flex items-center justify-center">
            <Library className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight truncate">Library</h1>
            <p className="text-(--muted-fg) text-sm truncate">Browse notes, videos, and past papers</p>
          </div>
        </div>

        {/* Sub-tab Navigation */}
        <div className="flex w-full md:w-auto overflow-x-auto scrollbar-hide max-w-[500px] bg-(--muted)/30 p-1.5 rounded-2xl border border-(--border-color) shadow-sm shrink-0">
          {[
            { id: 'notes', icon: BookOpen, label: 'Notes' },
            { id: 'videos', icon: Play, label: 'Videos' },
            { id: 'papers', icon: HelpCircle, label: 'Past Papers' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setLibraryTab(tab.id as 'notes' | 'videos' | 'papers')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-bold rounded-xl transition-all whitespace-nowrap
                ${libraryTab === tab.id
                  ? 'bg-white text-(--fg) shadow-sm border border-(--border-color)'
                  : 'text-(--muted-fg) hover:text-(--fg) hover:bg-white/50'}
              `}
            >
              <tab.icon className={`w-4 h-4 ${libraryTab === tab.id ? 'text-(--primary)' : 'opacity-70'}`} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Videos Tab */}
      {libraryTab === 'videos' && <VideosView />}

      {/* Papers Tab */}
      {libraryTab === 'papers' && <PapersView />}

      {/* Notes Tab */}
      {libraryTab === 'notes' && (
      <>

      {/* Filters */}
      <div className="glass-card p-3 sm:p-4 mb-6 transform-none! shadow-lg">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-(--muted-fg) group-focus-within:text-(--primary) transition-colors" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, course code..."
              style={{ paddingLeft: '2.75rem', paddingRight: '1rem' }}
              className="w-full py-2.5 sm:py-3.5 rounded-xl bg-(--bg) border border-(--border-color) focus:border-(--primary) focus:ring-4 focus:ring-(--primary)/15 outline-none transition-all text-sm sm:text-[15px] shadow-inner text-(--fg) placeholder:text-(--muted-fg)"
            />
          </div>
          <div className="grid grid-cols-2 sm:flex gap-2 sm:gap-3 w-full sm:w-auto">
            <div className="relative group col-span-1 w-full sm:w-auto">
              <Filter className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-(--muted-fg) group-focus-within:text-(--primary) transition-colors" />
              <select
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
                className="w-full sm:w-auto py-2.5 sm:py-3.5 pl-8 sm:pl-10 pr-2 sm:pr-4 rounded-xl bg-(--bg) border border-(--border-color) focus:border-(--primary) focus:ring-4 focus:ring-(--primary)/15 outline-none transition-all text-xs sm:text-[15px] appearance-none cursor-pointer shadow-inner text-(--fg) truncate"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="relative group col-span-1 w-full sm:w-auto">
              <BookOpen className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-(--muted-fg) group-focus-within:text-(--primary) transition-colors" />
              <select
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value)}
                className="w-full sm:w-auto py-2.5 sm:py-3.5 pl-8 sm:pl-10 pr-2 sm:pr-4 rounded-xl bg-(--bg) border border-(--border-color) focus:border-(--primary) focus:ring-4 focus:ring-(--primary)/15 outline-none transition-all text-xs sm:text-[15px] appearance-none cursor-pointer shadow-inner text-(--fg) truncate"
              >
              <option value="">All Subjects</option>
              {Array.from(
                new Map(
                  subjects
                    .filter((s) => !filterDept || s.department === filterDept)
                    .map((s) => [s.course_code, s])
                ).values()
              ).map((s) => (
                <option key={s.course_code} value={s.course_code}>
                  {s.course_code} — {s.name}
                </option>
              ))}
            </select>
            </div>
          </div>
        </div>
      </div>

      {/* Notes Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="glass-card p-5 transform-none!">
              <div className="skeleton-pulse h-5 w-3/4 mb-3" />
              <div className="skeleton-pulse h-4 w-1/2 mb-4" />
              <div className="skeleton-pulse h-3 w-full mb-2" />
              <div className="skeleton-pulse h-3 w-2/3" />
            </div>
          ))}
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="text-center py-20">
          <FileText className="w-16 h-16 mx-auto text-(--muted-fg) mb-4 opacity-40" />
          <h3 className="text-lg font-semibold mb-2">No notes found</h3>
          <p className="text-(--muted-fg) text-sm">
            {notes.length === 0
              ? 'No notes have been uploaded yet. Ask your teachers to upload study materials.'
              : 'Try adjusting your search or filters.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note, i) => (
            <div
              key={note.id}
              onClick={() => {
                fetch(`/api/notes/${note.id}/track`, { method: 'POST', body: JSON.stringify({ action: 'view' }) }).catch(() => {});
                setNotes((prev) => prev.map((n) => n.id === note.id ? { ...n, view_count: (n.view_count || 0) + 1 } : n));
                router.push(`/notes/${note.id}`);
              }}
              className={`glass-card p-5 group cursor-pointer slide-up stagger-${(i % 4) + 1}`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2 flex-1 min-w-0 pr-2">
                  <span className="text-xs font-bold text-white bg-(--primary) px-2 py-0.5 rounded-md shadow-sm shrink-0">
                    {note.course_code}
                  </span>
                  <span className="text-xs font-semibold text-(--primary) truncate">
                    {note.subject_name.toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {/* Edit & Delete buttons — only for owner */}
                  {canManage(note) && (
                    <>
                      <button
                        onClick={(e) => { e.stopPropagation(); openEdit(note); }}
                        title="Edit note"
                        className="p-1.5 rounded-lg hover:bg-(--muted) transition-colors opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                      >
                        <Pencil className="w-4 h-4 text-(--primary)" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setDeleteNote(note); }}
                        title="Delete note"
                        className="p-1.5 rounded-lg hover:bg-red-500/10 transition-colors opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      fetch(`/api/notes/${note.id}/track`, { method: 'POST', body: JSON.stringify({ action: 'download' }) }).catch(() => {});
                      setNotes((prev) => prev.map((n) => n.id === note.id ? { ...n, download_count: (n.download_count || 0) + 1 } : n));
                      window.open(note.file_url, '_blank', 'noopener,noreferrer');
                    }}
                    title="Download note"
                    className="p-1.5 hover:bg-(--muted) hover:text-(--primary) rounded-lg transition-colors opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                   >
                     <Download className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleComingSoon('Share Note');
                    }}
                    title="Share note" 
                    className="p-1.5 hover:bg-(--muted) hover:text-(--primary) rounded-lg transition-colors opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                  >
                     <Share2 className="w-4 h-4" />
                  </button>
                  <div onClick={(e) => e.stopPropagation()}>
                    <BookmarkButton itemType="NOTE" itemId={note.id} size="sm" />
                  </div>
                </div>
            </div>
            
            <h3 className="font-bold text-[15px] mb-1 line-clamp-2 leading-tight">
              {note.title === note.title.toUpperCase() ? note.title.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : note.title}
            </h3>

            {/* Global Resource Type Tabs - MAGNETIC RIBBON */}
            <div className="flex items-center gap-1.5 p-1.5 bg-indigo-950/40 backdrop-blur-md rounded-2xl border border-indigo-400/20 shadow-inner overflow-x-auto scrollbar-hide max-w-full">
              {note.unit && <span className="text-(--primary) font-semibold bg-(--primary)/5 px-1.5 rounded">Unit {note.unit}</span>}
              {note.unit && <span>•</span>}
              <span>Sem {note.semester || 'N/A'}</span>
              <span>•</span>
              <span className="truncate max-w-[120px]">{note.department || 'N/A'}</span>
            </div>

            {note.description && (
              <p className="text-xs text-(--muted-fg) mb-3 line-clamp-2 leading-relaxed">{note.description}</p>
            )}

            {/* Metrics & Meta */}
            <div className="mt-3 pt-3 border-t border-(--border-color) flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11px] text-(--muted-fg) font-medium">
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
                  <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> {note.page_count}p</span>
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> ~{note.page_count * 2}m</span>
                  <span className="flex items-center gap-1 text-[10px]"><Calendar className="w-3.5 h-3.5" /> {formatRelativeTime(note.created_at)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-semibold">
                <div className="flex items-center gap-1 text-amber-500">
                  <span className="text-sm">★</span>
                  <span>{note.average_rating > 0 ? note.average_rating.toFixed(1) : 'New'}</span>
                  <span className="text-(--muted-fg) font-normal">({note.rating_count})</span>
                </div>
                <div className="flex items-center gap-3 text-(--muted-fg)">
                  <span className="flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>
                    {note.view_count || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <Download className="w-3 h-3" />
                    {note.download_count || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* ─────── Edit Modal ─────── */}
      {editNote && (
        <div className="fixed inset-0 z-100 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !saving && setEditNote(null)}
          />
          <div className="relative glass-card p-6 w-full max-w-md mx-4 slide-up shadow-2xl" style={{ transform: 'none' }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Pencil className="w-5 h-5 text-(--primary)" />
                Edit Note
              </h2>
              <button
                onClick={() => !saving && setEditNote(null)}
                className="p-1.5 rounded-lg hover:bg-(--muted) transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2">Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Description <span className="font-normal text-(--muted-fg)">(optional)</span>
                </label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setEditNote(null)}
                disabled={saving}
                className="flex-1 py-3 rounded-xl border border-(--border-color) text-sm font-medium hover:bg-(--muted) transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={saving || !editTitle.trim()}
                className="flex-1 py-3 rounded-xl bg-(--primary) text-white text-sm font-semibold hover:opacity-90 disabled:opacity-40 transition-all shadow-sm btn-press flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────── Delete Confirmation Modal ─────── */}
      {deleteNote && (
        <div className="fixed inset-0 z-100 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !deleting && setDeleteNote(null)}
          />
          <div className="relative glass-card p-6 w-full max-w-sm mx-4 slide-up shadow-2xl" style={{ transform: 'none' }}>
            <div className="text-center mb-5">
              <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-7 h-7 text-red-400" />
              </div>
              <h2 className="text-lg font-bold mb-2">Delete Note?</h2>
              <p className="text-sm text-(--muted-fg)">
                This will <strong className="text-red-400">permanently delete</strong>{' '}
                <strong>&ldquo;{deleteNote.title}&rdquo;</strong> and all its associated data
                (text chunks, embeddings, and the uploaded file). This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteNote(null)}
                disabled={deleting}
                className="flex-1 py-3 rounded-xl border border-(--border-color) text-sm font-medium hover:bg-(--muted) transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-3 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600 disabled:opacity-50 transition-all btn-press flex items-center justify-center gap-2"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete Permanently'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
