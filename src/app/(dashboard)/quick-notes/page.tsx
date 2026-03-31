'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { StickyNote, Plus, Search, Pin, Trash2, Palette, X, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

interface QuickNote {
  id: number;
  content: string;
  color: string;
  pinned: boolean;
  created_at: string;
  updated_at: string;
}

const COLORS = [
  '#fef3c7', // amber-100
  '#fce7f3', // pink-100
  '#dbeafe', // blue-100
  '#d1fae5', // emerald-100
  '#ede9fe', // violet-100
  '#ffedd5', // orange-100
  '#f0fdfa', // teal-50
  '#fdf2f8', // pink-50
];

export default function QuickNotesPage() {
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [colorPickerId, setColorPickerId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const { showToast } = useToast();

  // Debounce timers for auto-save
  const saveTimers = useRef<Record<number, NodeJS.Timeout>>({});

  // Fetch notes from API
  const fetchNotes = useCallback(async () => {
    try {
      const res = await fetch('/api/quick-notes');
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes || []);
      }
    } catch (err) {
      console.error('Failed to fetch quick notes:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      Object.values(saveTimers.current).forEach(clearTimeout);
    };
  }, []);

  const createNote = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const res = await fetch('/api/quick-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: '',
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          pinned: false,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setNotes(prev => [data.note, ...prev]);
        setEditingId(data.note.id);
      } else {
        showToast('error', 'Error', 'Failed to create note.');
      }
    } catch {
      showToast('error', 'Error', 'Something went wrong.');
    } finally {
      setCreating(false);
    }
  };

  const updateNote = (id: number, content: string) => {
    // Update local state immediately
    setNotes(prev => prev.map(n => n.id === id ? { ...n, content, updated_at: new Date().toISOString() } : n));

    // Debounce the API call (500ms)
    if (saveTimers.current[id]) clearTimeout(saveTimers.current[id]);
    saveTimers.current[id] = setTimeout(async () => {
      try {
        await fetch('/api/quick-notes', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, content }),
        });
      } catch (err) {
        console.error('Failed to save note:', err);
      }
    }, 500);
  };

  const deleteNote = async (id: number) => {
    // Optimistic delete
    setNotes(prev => prev.filter(n => n.id !== id));
    if (editingId === id) setEditingId(null);

    try {
      await fetch('/api/quick-notes', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
    } catch {
      showToast('error', 'Error', 'Failed to delete note.');
      fetchNotes(); // Refetch on failure
    }
  };

  const togglePin = async (id: number) => {
    const note = notes.find(n => n.id === id);
    if (!note) return;
    const newPinned = !note.pinned;

    // Optimistic update
    setNotes(prev => prev.map(n => n.id === id ? { ...n, pinned: newPinned } : n));

    try {
      await fetch('/api/quick-notes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, pinned: newPinned }),
      });
    } catch {
      showToast('error', 'Error', 'Failed to pin note.');
      fetchNotes();
    }
  };

  const changeColor = async (id: number, color: string) => {
    // Optimistic update
    setNotes(prev => prev.map(n => n.id === id ? { ...n, color } : n));
    setColorPickerId(null);

    try {
      await fetch('/api/quick-notes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, color }),
      });
    } catch {
      showToast('error', 'Error', 'Failed to change color.');
      fetchNotes();
    }
  };

  const filtered = notes
    .filter(n => !search || n.content.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      const timeB = b.updated_at ? new Date(b.updated_at).getTime() : new Date(b.created_at || 0).getTime();
      const timeA = a.updated_at ? new Date(a.updated_at).getTime() : new Date(a.created_at || 0).getTime();
      return timeB - timeA;
    });

  return (
    <div className="max-w-6xl mx-auto fade-in pb-16 px-4 md:px-8 space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-(--fg) tracking-tight flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/10 rounded-2xl text-amber-500 border border-amber-500/20">
              <StickyNote className="w-7 h-7" />
            </div>
            Quick Notes
          </h1>
          <p className="text-(--muted-fg) font-medium mt-2 text-sm">Jot down thoughts instantly. Synced to your account across devices.</p>
        </div>
        <button
          onClick={createNote}
          disabled={creating}
          className="flex items-center gap-2 px-5 py-3 bg-(--primary) text-white rounded-2xl font-bold text-sm shadow-lg shadow-(--primary)/20 hover:opacity-90 active:scale-95 transition-all disabled:opacity-60"
        >
          {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} New Note
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-(--muted-fg)" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search notes..."
          className="w-full pl-11 pr-4 py-3 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-(--primary) focus:ring-1 focus:ring-(--primary) outline-none text-sm text-(--fg) transition-all"
        />
      </div>

      {/* Notes Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-(--primary)" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 bg-(--muted)/30 rounded-full flex items-center justify-center mx-auto mb-6 border border-(--border-color)">
            <StickyNote className="w-8 h-8 text-(--muted-fg)" />
          </div>
          <h3 className="text-xl font-bold mb-2 text-(--fg)">
            {search ? 'No matching notes' : 'No notes yet'}
          </h3>
          <p className="text-(--muted-fg) text-sm mb-6">
            {search ? 'Try a different search term.' : 'Click "New Note" to create your first sticky.'}
          </p>
          {!search && (
            <button onClick={createNote} disabled={creating} className="px-6 py-2.5 bg-(--primary) text-white rounded-xl font-bold text-sm shadow-md hover:opacity-90 active:scale-95 transition-all">
              <Plus className="w-4 h-4 inline mr-1" /> Create Note
            </button>
          )}
        </div>
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4">
          {filtered.map(note => (
            <div
              key={note.id}
              className="break-inside-avoid rounded-2xl border border-(--border-color) shadow-sm hover:shadow-md transition-all group relative overflow-hidden"
              style={{ backgroundColor: `var(--quick-note-bg, ${note.color})` }}
            >
              {/* Pin indicator */}
              {note.pinned && (
                <div className="absolute top-2 right-2 z-10">
                  <Pin className="w-3.5 h-3.5 text-amber-600 fill-amber-600" />
                </div>
              )}

              {/* Content */}
              <div className="p-4 pb-2">
                <textarea
                  value={note.content}
                  onChange={e => updateNote(note.id, e.target.value)}
                  onClick={() => setEditingId(note.id)}
                  placeholder="Type your note..."
                  className="w-full bg-transparent resize-none outline-none text-sm text-slate-800 dark:text-(--fg) font-medium leading-relaxed min-h-[80px] placeholder:text-slate-400"
                  rows={Math.max(3, note.content.split('\n').length)}
                />
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 px-3 pb-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => togglePin(note.id)} className={`p-1.5 rounded-lg transition-colors ${note.pinned ? 'text-amber-600 bg-amber-100' : 'text-slate-400 hover:text-slate-600 hover:bg-white/50'}`} title="Pin">
                  <Pin className="w-3.5 h-3.5" />
                </button>
                <div className="relative">
                  <button onClick={() => setColorPickerId(colorPickerId === note.id ? null : note.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white/50 transition-colors" title="Color">
                    <Palette className="w-3.5 h-3.5" />
                  </button>
                  {colorPickerId === note.id && (
                    <div className="absolute bottom-full left-0 mb-2 flex gap-1 p-2 bg-white rounded-xl shadow-xl border z-20">
                      {COLORS.map(c => (
                        <button key={c} onClick={() => changeColor(note.id, c)} className="w-6 h-6 rounded-full border-2 border-white shadow-sm hover:scale-110 transition-transform" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                  )}
                </div>
                <button onClick={() => deleteNote(note.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors ml-auto" title="Delete">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Date */}
              <div className="px-4 pb-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {new Date(note.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
