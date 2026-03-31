'use client';

import { useState, useEffect, useCallback } from 'react';
import { Highlighter, MessageSquare, Trash2, Loader2, Users, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

interface Annotation {
  id: number;
  highlight_text: string;
  comment: string;
  color: string;
  start_offset: number;
  end_offset: number;
  is_public: boolean;
  created_at: string;
  author_name: string;
}

interface PopularHighlight {
  highlight_text: string;
  student_count: number;
}

const COLORS = [
  { name: 'Yellow', value: '#fbbf24' },
  { name: 'Green', value: '#34d399' },
  { name: 'Blue', value: '#60a5fa' },
  { name: 'Pink', value: '#f472b6' },
  { name: 'Purple', value: '#a78bfa' },
];

export default function AnnotationsPanel({ noteId }: { noteId: number }) {
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [popular, setPopular] = useState<PopularHighlight[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'mine' | 'community'>('mine');
  const [showAdd, setShowAdd] = useState(false);
  const [newHighlight, setNewHighlight] = useState('');
  const [newComment, setNewComment] = useState('');
  const [newColor, setNewColor] = useState('#fbbf24');
  const [newPublic, setNewPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  const fetchAnnotations = useCallback(async () => {
    try {
      const res = await fetch(`/api/annotations?noteId=${noteId}&view=${view}`);
      if (res.ok) {
        const data = await res.json();
        setAnnotations(data.annotations || []);
        setPopular(data.popularHighlights || []);
      }
    } catch { /* empty */ } finally {
      setLoading(false);
    }
  }, [noteId, view]);

  useEffect(() => { fetchAnnotations(); }, [fetchAnnotations]);

  const handleAdd = async () => {
    if (!newHighlight.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/annotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          note_id: noteId,
          highlight_text: newHighlight,
          comment: newComment,
          color: newColor,
          is_public: newPublic
        })
      });
      if (res.ok) {
        showToast('success', 'Annotation Added', 'Your highlight has been saved.');
        setNewHighlight('');
        setNewComment('');
        setShowAdd(false);
        fetchAnnotations();
      }
    } catch { /* empty */ } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await fetch(`/api/annotations?id=${id}`, { method: 'DELETE' });
      setAnnotations(prev => prev.filter(a => a.id !== id));
      showToast('success', 'Deleted', 'Annotation removed.');
    } catch { /* empty */ }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold flex items-center gap-2">
          <Highlighter className="w-4 h-4 text-(--primary)" />
          Annotations
        </h3>
        <button onClick={() => setShowAdd(!showAdd)} className="text-xs font-bold text-(--primary) hover:text-(--primary)/80 transition-colors">
          {showAdd ? 'Cancel' : '+ Add'}
        </button>
      </div>

      {/* View Toggle */}
      <div className="inline-flex gap-1 p-1 bg-(--muted) rounded-xl w-full">
        <button onClick={() => setView('mine')} className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${view === 'mine' ? 'bg-white text-(--primary) shadow-sm' : 'text-(--muted-fg)'}`}>
          <Eye className="w-3 h-3" /> My Highlights
        </button>
        <button onClick={() => setView('community')} className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${view === 'community' ? 'bg-white text-(--primary) shadow-sm' : 'text-(--muted-fg)'}`}>
          <Users className="w-3 h-3" /> Community
        </button>
      </div>

      {/* Add Annotation Form */}
      {showAdd && (
        <div className="p-4 rounded-xl border border-(--border-color) bg-(--muted)/20 space-y-3 slide-down">
          <textarea value={newHighlight} onChange={e => setNewHighlight(e.target.value)} rows={2} placeholder="Paste or type the text you want to highlight..." className="w-full px-3 py-2 rounded-lg bg-white/50 border border-(--border-color) focus:border-(--primary) outline-none text-sm resize-none" />
          <textarea value={newComment} onChange={e => setNewComment(e.target.value)} rows={1} placeholder="Add a comment (optional)..." className="w-full px-3 py-2 rounded-lg bg-white/50 border border-(--border-color) focus:border-(--primary) outline-none text-sm resize-none" />
          <div className="flex items-center justify-between">
            <div className="flex gap-1.5">
              {COLORS.map(c => (
                <button key={c.value} onClick={() => setNewColor(c.value)} className={`w-6 h-6 rounded-full transition-all ${newColor === c.value ? 'ring-2 ring-offset-2 ring-(--primary) scale-110' : 'hover:scale-110'}`} style={{ backgroundColor: c.value }} title={c.name} />
              ))}
            </div>
            <button onClick={() => setNewPublic(!newPublic)} className="text-[10px] font-bold flex items-center gap-1 text-(--muted-fg) hover:text-(--fg)">
              {newPublic ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              {newPublic ? 'Public' : 'Private'}
            </button>
          </div>
          <button onClick={handleAdd} disabled={saving || !newHighlight.trim()} className="w-full py-2 rounded-lg bg-(--primary) text-white text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Highlighter className="w-4 h-4" />}
            Save Highlight
          </button>
        </div>
      )}

      {/* Annotations List */}
      {loading ? (
        <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-(--muted-fg)" /></div>
      ) : annotations.length === 0 ? (
        <div className="text-center py-6 text-(--muted-fg)">
          <Highlighter className="w-6 h-6 mx-auto mb-2 opacity-30" />
          <p className="text-xs font-semibold">{view === 'mine' ? 'No highlights yet' : 'No community highlights'}</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-80 overflow-y-auto custom-scrollbar pr-1">
          {annotations.map(a => (
            <div key={a.id} className="p-3 rounded-xl border border-(--border-color) bg-white/50 dark:bg-black/20 group">
              <div className="flex items-start gap-2">
                <div className="w-1 h-full rounded-full shrink-0 self-stretch min-h-[20px]" style={{ backgroundColor: a.color }} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-relaxed rounded px-1.5 py-0.5" style={{ backgroundColor: a.color + '20' }}>
                    &ldquo;{a.highlight_text}&rdquo;
                  </p>
                  {a.comment && (
                    <p className="text-xs text-(--muted-fg) mt-1.5 flex items-start gap-1">
                      <MessageSquare className="w-3 h-3 shrink-0 mt-0.5" />{a.comment}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[10px] text-(--muted-fg) font-semibold">{view === 'community' ? a.author_name : ''}</span>
                    {view === 'mine' && (
                      <button onClick={() => handleDelete(a.id)} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-(--destructive)/10 transition-all">
                        <Trash2 className="w-3 h-3 text-(--destructive)" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Popular Highlights Social Indicator */}
      {popular.length > 0 && view === 'community' && (
        <div className="pt-3 border-t border-(--border-color)/50">
          <p className="text-[10px] font-bold uppercase tracking-wider text-(--muted-fg) mb-2 flex items-center gap-1">
            <Users className="w-3 h-3" /> Most Highlighted
          </p>
          <div className="space-y-2">
            {popular.slice(0, 3).map((p, i) => (
              <div key={i} className="text-xs p-2 rounded-lg bg-amber-500/5 border border-amber-500/20">
                <span className="font-medium text-(--fg)">&ldquo;{p.highlight_text.slice(0, 60)}...&rdquo;</span>
                <span className="text-amber-600 font-bold ml-2">{p.student_count} students</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
