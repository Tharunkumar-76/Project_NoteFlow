'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Bookmark, FolderOpen, Plus, X, Trash2, Search, FileText,
  Play, MessageCircleQuestion, Lightbulb, Loader2, FolderPlus,
  ExternalLink, Grid3X3, List,
  Sparkles, Hash, Clock, AlertTriangle, Eraser,
  Map,
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import Link from 'next/link';
import FeatureDisabledState from '@/components/ui/FeatureDisabledState';
import { useToast } from '@/components/ui/toast';

interface BookmarkItem {
  id: number;
  user_id: number;
  item_type: 'NOTE' | 'VIDEO' | 'DOUBT' | 'IDEA' | 'TRAIL';
  item_id: number;
  collection_id: number | null;
  created_at: string;
  collection_name?: string;
  collection_color?: string;
  item: any;
  is_deleted?: boolean;
}

interface Collection {
  id: number;
  name: string;
  description?: string;
  color: string;
  bookmark_count: number;
}

const ITEM_TYPE_CONFIG: Record<string, { icon: any; label: string; color: string; gradient: string; bgColor: string }> = {
  NOTE: { icon: FileText, label: 'Note', color: '#3b82f6', gradient: 'from-blue-500 to-blue-600', bgColor: 'rgba(59,130,246,0.08)' },
  VIDEO: { icon: Play, label: 'Video', color: '#ef4444', gradient: 'from-red-500 to-rose-600', bgColor: 'rgba(239,68,68,0.08)' },
  DOUBT: { icon: MessageCircleQuestion, label: 'Doubt', color: '#8b5cf6', gradient: 'from-violet-500 to-purple-600', bgColor: 'rgba(139,92,246,0.08)' },
  IDEA: { icon: Lightbulb, label: 'Idea', color: '#f59e0b', gradient: 'from-amber-500 to-orange-500', bgColor: 'rgba(245,158,11,0.08)' },
  TRAIL: { icon: Map, label: 'Trail', color: '#10b981', gradient: 'from-emerald-500 to-teal-600', bgColor: 'rgba(16,185,129,0.08)' },
};

const COLLECTION_COLORS = [
  '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6',
  '#8b5cf6', '#ef4444', '#14b8a6', '#f97316', '#06b6d4',
];

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [activeCollection, setActiveCollection] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [featureEnabled, setFeatureEnabled] = useState(true);
  const { showToast } = useToast();

  // Create collection modal
  const [showCreateCollection, setShowCreateCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDesc, setNewCollectionDesc] = useState('');
  const [newCollectionColor, setNewCollectionColor] = useState('#6366f1');
  const [creating, setCreating] = useState(false);

  // Move to collection dropdown
  const [moveDropdown, setMoveDropdown] = useState<number | null>(null);

  // Scroll ref for collections
  const collectionsRef = useRef<HTMLDivElement>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      let url = '/api/bookmarks?';
      if (activeFilter !== 'ALL') url += `itemType=${activeFilter}&`;
      if (activeCollection !== null) url += `collectionId=${activeCollection}&`;

      const [bmRes, colRes, settingsRes] = await Promise.all([
        fetch(url),
        fetch('/api/collections'),
        fetch('/api/admin/settings')
      ]);

      if (settingsRes.ok) {
        const settings = await settingsRes.json();
        if (settings.enable_bookmarks === false) {
          setFeatureEnabled(false);
          setLoading(false);
          return;
        }
      }

      if (bmRes.ok) {
        const data = await bmRes.json();
        setBookmarks(data.bookmarks || []);
      }
      if (colRes.ok) {
        const data = await colRes.json();
        setCollections(data.collections || []);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }, [activeFilter, activeCollection]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Close move dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (moveDropdown !== null) setMoveDropdown(null);
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, [moveDropdown]);

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim() || creating) return;
    setCreating(true);
    try {
      const res = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCollectionName.trim(),
          description: newCollectionDesc.trim() || null,
          color: newCollectionColor,
        }),
      });
      if (res.ok) {
        showToast('success', 'Collection Created', `"${newCollectionName}" is now active.`);
        setNewCollectionName('');
        setNewCollectionDesc('');
        setShowCreateCollection(false);
        fetchData();
      } else {
        const data = await res.json();
        showToast('error', 'Creation Failed', data.error || 'Please try again.');
      }
    } catch {
      showToast('error', 'Error', 'Something went wrong.');
    }
    setCreating(false);
  };

  const handleDeleteCollection = async (id: number, name: string) => {
    try {
      const res = await fetch('/api/collections', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        showToast('success', 'Collection Removed', `"${name}" has been deleted. Bookmarks are now uncategorized.`);
        if (activeCollection === id) setActiveCollection(null);
        fetchData();
      } else {
        showToast('error', 'Delete Failed', 'Could not delete collection.');
      }
    } catch {
      showToast('error', 'Error', 'Something went wrong.');
    }
  };

  const handleMoveBookmark = async (bookmarkId: number, collectionId: number | null) => {
    try {
      const res = await fetch('/api/bookmarks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookmarkId, collectionId }),
      });
      if (res.ok) {
        showToast('success', 'Moved!', 'Bookmark moved to collection.');
        setMoveDropdown(null);
        fetchData();
      } else {
        showToast('error', 'Failed', 'Could not move bookmark.');
      }
    } catch {
      showToast('error', 'Error', 'Something went wrong.');
    }
  };

  const handleRemoveBookmark = async (itemType: string, itemId: number) => {
    try {
      const res = await fetch('/api/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemType, itemId }),
      });
      if (res.ok) {
        showToast('success', 'Bookmark Removed');
        fetchData();
      } else {
        showToast('error', 'Action failed');
      }
    } catch {
      showToast('error', 'Error', 'Check your connection.');
    }
  };

  const handleCleanupDeleted = async () => {
    const deletedBms = bookmarks.filter(bm => bm.is_deleted);
    let count = 0;
    for (const bm of deletedBms) {
      try {
        const res = await fetch('/api/bookmarks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ itemType: bm.item_type, itemId: bm.item_id }),
        });
        if (res.ok) count++;
      } catch {}
    }
    if (count > 0) {
      showToast('success', 'Library Cleaned', `Removed ${count} orphaned reference(s).`);
    }
    fetchData();
  };

  const deletedCount = bookmarks.filter(bm => bm.is_deleted).length;

  const filteredBookmarks = bookmarks.filter((bm) => {
    if (!searchQuery) return true;
    if (bm.is_deleted) return false; // exclude deleted from search
    const q = searchQuery.toLowerCase();
    const title = bm.item?.title?.toLowerCase() || '';
    const desc = bm.item?.description?.toLowerCase() || bm.item?.question?.toLowerCase() || '';
    return title.includes(q) || desc.includes(q);
  });

  const getItemLink = (bm: BookmarkItem) => {
    switch (bm.item_type) {
      case 'NOTE': return bm.item?.file_url || '#';
      case 'VIDEO': return bm.item?.youtube_url || '#';
      case 'DOUBT': return `/hub?tab=doubts&id=${bm.item_id}`;
      case 'IDEA': return `/hub?tab=ideas&id=${bm.item_id}`;
      case 'TRAIL': return `/hub?tab=trails`;
      default: return '#';
    }
  };

  // Count by type for stats
  const typeCounts = bookmarks.reduce((acc, bm) => {
    acc[bm.item_type] = (acc[bm.item_type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const activeCollectionData = collections.find(c => c.id === activeCollection);

  if (!featureEnabled) return <FeatureDisabledState featureName="Bookmarks" />;

  return (
    <div className="space-y-4 sm:space-y-6 fade-in pb-10 px-1 sm:px-0">
      {/* ====== HERO HEADER ====== */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-(--border-color) bg-linear-to-br from-white to-blue-50/40 dark:from-(--card) dark:to-(--card)" style={{ minHeight: 180 }}>
        {/* Floating accent shapes */}
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-(--primary)/5 blur-3xl bm-float" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-violet-500/5 blur-3xl bm-float" style={{ animationDelay: '2s' }} />
        <div className="absolute top-8 right-1/4 w-24 h-24 rounded-full bg-amber-500/5 blur-2xl bm-float" style={{ animationDelay: '4s' }} />

        <div className="relative z-10 p-5 sm:p-8 md:p-10 flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-(--primary)/8 text-(--primary) text-xs font-bold tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              Your Library
            </div>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-(--fg)">
              Bookmarks
            </h1>
            <p className="text-(--muted-fg) max-w-lg text-sm md:text-base leading-relaxed">
              All your saved notes, videos, doubts, and ideas — beautifully organized.
            </p>

            {/* Stat pills */}
            <div className="flex items-center gap-2 flex-wrap pt-1">
              {Object.entries(ITEM_TYPE_CONFIG).map(([type, config]) => {
                const count = typeCounts[type] || 0;
                const Icon = config.icon;
                return (
                  <div
                    key={type}
                    className="bm-stat-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                    style={{
                      backgroundColor: config.bgColor,
                      color: config.color,
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{count}</span>
                    <span className="opacity-60">{config.label}s</span>
                  </div>
                );
              })}
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-(--muted) text-(--muted-fg)">
                <Hash className="w-3.5 h-3.5" />
                <span>{bookmarks.length}</span>
                <span className="opacity-60">Total</span>
              </div>
            </div>
          </div>

          {/* Search bar — right side on desktop */}
          <div className="glass-card px-4 py-3 rounded-2xl border border-(--border-color) w-full md:w-80 flex items-center gap-3 shadow-sm shrink-0">
            <Search className="w-5 h-5 text-(--muted-fg)" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your bookmarks..."
              className="bg-transparent border-none outline-none w-full text-sm text-(--fg) placeholder:text-(--muted-fg)"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="p-0.5 rounded-md hover:bg-(--muted) text-(--muted-fg)">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ====== COLLECTIONS HORIZONTAL ROW ====== */}
      <div className="space-y-3 slide-up" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-semibold text-(--muted-fg) uppercase tracking-wider flex items-center gap-2">
            <FolderOpen className="w-4 h-4" />
            Collections
          </h3>
          <button
            onClick={() => setShowCreateCollection(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-(--primary) hover:text-(--primary)/80 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New
          </button>
        </div>

        <div ref={collectionsRef} className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
          {/* All Bookmarks card */}
          <button
            onClick={() => { setActiveCollection(null); setActiveFilter('ALL'); }}
            className={`bm-collection-chip shrink-0 flex flex-col gap-2 px-5 py-4 rounded-2xl border transition-all min-w-[140px] text-left ${
              activeCollection === null
                ? 'border-(--primary)/40 bg-(--primary)/5 shadow-md shadow-(--primary)/10'
                : 'border-(--border-color) bg-white hover:border-(--primary)/20 hover:shadow-sm'
            }`}
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              activeCollection === null ? 'bg-(--primary) text-white' : 'bg-(--muted) text-(--muted-fg)'
            }`}>
              <Bookmark className="w-4.5 h-4.5" />
            </div>
            <span className={`text-sm font-semibold truncate ${activeCollection === null ? 'text-(--primary)' : 'text-(--fg)'}`}>
              All Bookmarks
            </span>
            <span className="text-xs text-(--muted-fg)">{bookmarks.length} items</span>
          </button>

          {/* Collection cards */}
          {collections.map((col) => (
            <div key={col.id} className="relative group shrink-0">
              <button
                onClick={() => { setActiveCollection(col.id); setActiveFilter('ALL'); }}
                className={`bm-collection-chip flex flex-col gap-2 px-5 py-4 rounded-2xl border transition-all min-w-[140px] text-left ${
                  activeCollection === col.id
                    ? 'border-transparent shadow-md'
                    : 'border-(--border-color) bg-white hover:shadow-sm'
                }`}
                style={activeCollection === col.id ? {
                  backgroundColor: col.color + '0D',
                  borderColor: col.color + '40',
                  boxShadow: `0 4px 12px ${col.color}15`,
                } : {}}
              >
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white" style={{ backgroundColor: col.color }}>
                  <FolderOpen className="w-4.5 h-4.5" />
                </div>
                <span className={`text-sm font-semibold truncate max-w-[100px] ${
                  activeCollection === col.id ? 'text-(--fg)' : 'text-(--fg)'
                }`}>
                  {col.name}
                </span>
                <span className="text-xs text-(--muted-fg)">{col.bookmark_count} items</span>
              </button>

              {/* Delete button */}
              <button
                onClick={(e) => { 
                  e.stopPropagation(); 
                  if (window.confirm(`Delete the collection "${col.name}"? All bookmarks within it will be moved to Uncategorized.`)) {
                    handleDeleteCollection(col.id, col.name); 
                  }
                }}
                className="absolute -top-1.5 -right-1.5 p-1 rounded-full bg-white border border-(--border-color) shadow-sm opacity-100 hover:bg-red-50 hover:border-red-200 text-red-500 transition-all z-10"
                title="Delete collection"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}

          {/* Add collection card */}
          <button
            onClick={() => setShowCreateCollection(true)}
            className="bm-collection-chip shrink-0 flex flex-col items-center justify-center gap-2 px-5 py-4 rounded-2xl border border-dashed border-(--border-color) hover:border-(--primary)/30 hover:bg-(--primary)/3 transition-all min-w-[120px] text-(--muted-fg) hover:text-(--primary)"
          >
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-(--muted) group-hover:bg-(--primary)/10">
              <FolderPlus className="w-4.5 h-4.5" />
            </div>
            <span className="text-xs font-semibold">Add New</span>
          </button>
        </div>
      </div>

      {/* ====== FILTER BAR + VIEW TOGGLE ====== */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 slide-up" style={{ animationDelay: '200ms' }}>
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-(--muted)/50 border border-(--border-color) overflow-x-auto scrollbar-hide w-full sm:w-auto">
          {[
            { key: 'ALL', label: 'All', icon: Bookmark },
            ...Object.entries(ITEM_TYPE_CONFIG).map(([key, config]) => ({
              key,
              label: config.label + 's',
              icon: config.icon,
            })),
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => { setActiveFilter(key); setActiveCollection(null); }}
              className={`bm-filter-btn flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                activeFilter === key && activeCollection === null
                  ? 'bg-white text-(--fg) shadow-sm border border-(--border-color)'
                  : 'text-(--muted-fg) hover:text-(--fg)'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-(--muted)/50 border border-(--border-color) shrink-0">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-lg transition-all ${
              viewMode === 'grid' ? 'bg-white shadow-sm text-(--fg)' : 'text-(--muted-fg) hover:text-(--fg)'
            }`}
            title="Grid view"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-lg transition-all ${
              viewMode === 'list' ? 'bg-white shadow-sm text-(--fg)' : 'text-(--muted-fg) hover:text-(--fg)'
            }`}
            title="List view"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active collection banner */}
      {activeCollectionData && (
        <div
          className="flex items-center gap-3 px-5 py-3 rounded-2xl border slide-up"
          style={{
            backgroundColor: activeCollectionData.color + '08',
            borderColor: activeCollectionData.color + '25',
          }}
        >
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: activeCollectionData.color }}>
            <FolderOpen className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-(--fg)">{activeCollectionData.name}</h4>
            {activeCollectionData.description && (
              <p className="text-xs text-(--muted-fg) truncate">{activeCollectionData.description}</p>
            )}
          </div>
          <button
            onClick={() => { setActiveCollection(null); setActiveFilter('ALL'); }}
            className="p-1.5 rounded-lg hover:bg-black/5 text-(--muted-fg) transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {/* ====== DELETED ITEMS CLEANUP BANNER ====== */}
      {deletedCount > 0 && (
        <div className="flex items-center gap-4 px-5 py-4 rounded-2xl border border-amber-300/50 bg-amber-50 slide-up" style={{ animationDelay: '150ms' }}>
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-amber-800">{deletedCount} bookmark{deletedCount > 1 ? 's' : ''} reference{deletedCount > 1 ? '' : 's'} deleted content</h4>
            <p className="text-xs text-amber-600 mt-0.5">Content was removed by the teacher. You can clean up these orphaned bookmarks.</p>
          </div>
          <button
            onClick={handleCleanupDeleted}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 transition-colors shadow-sm shrink-0"
          >
            <Eraser className="w-3.5 h-3.5" />
            Clean Up All
          </button>
        </div>
      )}

      {/* ====== BOOKMARKS CONTENT ====== */}
      {loading ? (
        /* Skeleton loading */
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-2xl border border-(--border-color) bg-white p-5 animate-pulse">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-xl bg-(--muted)" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-(--muted) rounded-lg w-3/4" />
                    <div className="h-3 bg-(--muted) rounded-lg w-1/2" />
                  </div>
                </div>
                <div className="h-3 bg-(--muted) rounded-lg w-full mb-2" />
                <div className="h-3 bg-(--muted) rounded-lg w-2/3" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-xl border border-(--border-color) bg-white p-4 animate-pulse flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-(--muted) shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-(--muted) rounded-lg w-1/3" />
                  <div className="h-3 bg-(--muted) rounded-lg w-1/4" />
                </div>
                <div className="h-6 w-16 bg-(--muted) rounded-lg" />
              </div>
            ))}
          </div>
        )
      ) : filteredBookmarks.length === 0 ? (
        /* Empty state */
        <div className="rounded-3xl border border-dashed border-(--primary)/15 p-16 text-center flex flex-col items-center max-w-2xl mx-auto bg-linear-to-br from-white to-blue-50/30">
          <div className="relative mb-6">
            <div className="w-24 h-24 bg-(--primary)/5 rounded-full flex items-center justify-center bm-float">
              <Bookmark className="w-12 h-12 text-(--primary)/40" />
            </div>
            <div className="absolute -top-2 -right-2 w-8 h-8 bg-amber-500/10 rounded-full flex items-center justify-center bm-float" style={{ animationDelay: '1s' }}>
              <Sparkles className="w-4 h-4 text-amber-500/60" />
            </div>
            <div className="absolute -bottom-1 -left-3 w-6 h-6 bg-violet-500/10 rounded-full bm-float" style={{ animationDelay: '2s' }} />
          </div>
          <h3 className="text-xl font-bold text-(--fg) mb-2">No bookmarks yet</h3>
          <p className="text-(--muted-fg) mb-6 max-w-md leading-relaxed text-sm">
            Start saving your favorite notes, videos, doubts, and ideas. They&apos;ll appear here, neatly organized for you.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            <Link href="/notes" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-(--primary) text-white text-sm font-bold hover:opacity-90 transition-all shadow-sm hover:shadow-md active:scale-95">
              <FileText className="w-4 h-4" />
              Browse Library
            </Link>
            <Link href="/hub" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-(--border-color) text-(--fg) text-sm font-bold hover:bg-(--muted) transition-all shadow-sm active:scale-95">
              <Lightbulb className="w-4 h-4" />
              Explore Community
            </Link>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* ====== GRID VIEW ====== */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredBookmarks.map((bm, i) => {
            const config = ITEM_TYPE_CONFIG[bm.item_type] || ITEM_TYPE_CONFIG.NOTE;
            const Icon = config.icon;

            // ====== DELETED ITEM CARD (Grid) ======
            if (bm.is_deleted) {
              return (
                <div
                  key={bm.id}
                  className="group relative rounded-2xl border-2 border-dashed border-amber-300/60 bg-amber-50/50 overflow-hidden transition-all duration-300 hover:border-amber-400 slide-up"
                  style={{ animationDelay: `${(i % 9) * 60}ms` }}
                >
                  <div className="p-6 flex flex-col items-center text-center">
                    <div className="w-14 h-14 rounded-2xl bg-amber-100 flex items-center justify-center mb-4">
                      <AlertTriangle className="w-7 h-7 text-amber-500" />
                    </div>
                    <h4 className="font-bold text-sm text-amber-800 mb-1">Content Unavailable</h4>
                    <p className="text-xs text-amber-600/80 mb-1">This {config.label.toLowerCase()} was removed by the teacher.</p>
                    <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider mb-5">{bm.item_type} #{bm.item_id}</span>
                    <button
                      onClick={() => handleRemoveBookmark(bm.item_type, bm.item_id)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 transition-all shadow-sm hover:shadow-md"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove Bookmark
                    </button>
                  </div>
                </div>
              );
            }

            // ====== NORMAL ITEM CARD ======
            const title = bm.item?.title || bm.item?.question || 'Untitled';
            const subtitle = bm.item?.subject_name
              ? `${bm.item.course_code} · ${bm.item.subject_name}`
              : bm.item?.author_name || '';
            const desc = bm.item?.description || bm.item?.content || '';
            const isVideo = bm.item_type === 'VIDEO';
            const thumbnail = bm.item?.thumbnail_url;

            return (
              <div
                key={bm.id}
                className="bm-card group relative rounded-2xl border border-(--border-color) bg-white overflow-hidden transition-all duration-300 hover:shadow-lg hover:border-(--primary)/20 hover:-translate-y-0.5 slide-up"
                style={{ animationDelay: `${(i % 9) * 60}ms` }}
              >
                {/* Color accent strip */}
                <div className="absolute top-0 left-0 w-1 h-full rounded-l-2xl transition-all duration-300 group-hover:w-1.5" style={{ backgroundColor: config.color }} />

                {/* Video thumbnail background */}
                {isVideo && thumbnail && (
                  <div className="relative h-32 overflow-hidden bg-(--muted)">
                    <img
                      src={thumbnail}
                      alt=""
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/20 to-transparent" />
                    <div className="absolute bottom-3 left-4 flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center">
                        <Play className="w-4 h-4 text-white fill-white" />
                      </div>
                      <span className="text-white text-xs font-semibold drop-shadow-sm">{bm.item?.video_type || 'Video'}</span>
                    </div>
                  </div>
                )}

                <div className="p-5 pl-6">
                  {/* Header row */}
                  <div className="flex items-start gap-3 mb-3">
                    {!isVideo && (
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105"
                        style={{ backgroundColor: config.bgColor, color: config.color }}
                      >
                        <Icon className="w-5.5 h-5.5" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm text-(--fg) line-clamp-2 leading-snug">{title}</h4>
                      {subtitle && <p className="text-xs text-(--muted-fg) mt-0.5 truncate">{subtitle}</p>}
                    </div>
                  </div>

                  {/* Description */}
                  {desc && (
                    <p className="text-xs text-(--muted-fg) line-clamp-2 mb-4 leading-relaxed">{desc}</p>
                  )}

                  {/* Footer */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {bm.collection_name && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold"
                          style={{ backgroundColor: bm.collection_color + '15', color: bm.collection_color }}
                        >
                          <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: bm.collection_color }} />
                          {bm.collection_name}
                        </span>
                      )}
                      <span
                        className="px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase"
                        style={{ backgroundColor: config.bgColor, color: config.color }}
                      >
                        {config.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 text-[10px] text-(--muted-fg)">
                      <Clock className="w-3 h-3" />
                      <span>{bm.created_at ? formatRelativeTime(bm.created_at) : ''}</span>
                    </div>
                  </div>
                </div>

                {/* Hover action bar */}
                <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-1 group-hover:translate-y-0">
                  <a
                    href={getItemLink(bm)}
                    target={bm.item_type === 'NOTE' || bm.item_type === 'VIDEO' ? '_blank' : undefined}
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg bg-white/90 backdrop-blur-sm border border-(--border-color) text-(--muted-fg) hover:text-(--primary) hover:border-(--primary)/30 transition-all shadow-sm"
                    title="Open"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={(e) => { e.stopPropagation(); setMoveDropdown(moveDropdown === bm.id ? null : bm.id); }}
                      className="p-1.5 rounded-lg bg-white/90 backdrop-blur-sm border border-(--border-color) text-(--muted-fg) hover:text-(--fg) hover:border-(--primary)/30 transition-all shadow-sm"
                      title="Move to collection"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                    </button>
                    {moveDropdown === bm.id && (
                      <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl border border-(--border-color) shadow-xl z-30 py-1 slide-up" style={{ animationDuration: '0.2s' }}>
                        <button
                          onClick={() => handleMoveBookmark(bm.id, null)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-(--muted-fg) hover:bg-(--muted) hover:text-(--fg) transition-colors"
                        >
                          <Bookmark className="w-3.5 h-3.5" /> Uncategorized
                        </button>
                        {collections.map((col) => (
                          <button
                            key={col.id}
                            onClick={() => handleMoveBookmark(bm.id, col.id)}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-(--muted-fg) hover:bg-(--muted) hover:text-(--fg) transition-colors"
                          >
                            <div className="w-3 h-3 rounded" style={{ backgroundColor: col.color }} />
                            {col.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleRemoveBookmark(bm.item_type, bm.item_id)}
                    className="p-1.5 rounded-lg bg-white/90 backdrop-blur-sm border border-(--border-color) text-(--muted-fg) hover:text-red-500 hover:border-red-200 transition-all shadow-sm"
                    title="Remove bookmark"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ====== LIST VIEW ====== */
        <div className="space-y-2">
          {filteredBookmarks.map((bm, i) => {
            const config = ITEM_TYPE_CONFIG[bm.item_type] || ITEM_TYPE_CONFIG.NOTE;
            const Icon = config.icon;

            // ====== DELETED ITEM ROW (List) ======
            if (bm.is_deleted) {
              return (
                <div
                  key={bm.id}
                  className="group flex items-center gap-4 px-5 py-3.5 rounded-xl border-2 border-dashed border-amber-300/60 bg-amber-50/50 transition-all slide-up"
                  style={{ animationDelay: `${(i % 12) * 40}ms` }}
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-amber-100">
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm text-amber-800">Content Unavailable</h4>
                    <p className="text-xs text-amber-600/80">This {config.label.toLowerCase()} was removed by the teacher</p>
                  </div>
                  <span className="hidden md:block px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase bg-amber-100 text-amber-600">{bm.item_type}</span>
                  <button
                    onClick={() => handleRemoveBookmark(bm.item_type, bm.item_id)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 transition-all shadow-sm shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove
                  </button>
                </div>
              );
            }

            // ====== NORMAL ITEM ROW ======
            const title = bm.item?.title || bm.item?.question || 'Untitled';
            const subtitle = bm.item?.subject_name
              ? `${bm.item.course_code} · ${bm.item.subject_name}`
              : bm.item?.author_name || '';

            return (
              <div
                key={bm.id}
                className="bm-list-item group flex items-center gap-4 px-5 py-3.5 rounded-xl border border-(--border-color) bg-white hover:border-(--primary)/20 hover:shadow-sm transition-all slide-up"
                style={{ animationDelay: `${(i % 12) * 40}ms` }}
              >
                {/* Type icon */}
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: config.bgColor, color: config.color }}
                >
                  <Icon className="w-5 h-5" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-sm text-(--fg) truncate">{title}</h4>
                  {subtitle && <p className="text-xs text-(--muted-fg) truncate">{subtitle}</p>}
                </div>

                {/* Badges */}
                <div className="hidden md:flex items-center gap-2 shrink-0">
                  {bm.collection_name && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold"
                      style={{ backgroundColor: bm.collection_color + '15', color: bm.collection_color }}
                    >
                      <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: bm.collection_color }} />
                      {bm.collection_name}
                    </span>
                  )}
                  <span
                    className="px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase"
                    style={{ backgroundColor: config.bgColor, color: config.color }}
                  >
                    {config.label}
                  </span>
                </div>

                {/* Time */}
                <span className="hidden sm:flex items-center gap-1 text-[11px] text-(--muted-fg) shrink-0 min-w-[70px] justify-end">
                  <Clock className="w-3 h-3" />
                  {bm.created_at ? formatRelativeTime(bm.created_at) : ''}
                </span>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-all">
                  <a
                    href={getItemLink(bm)}
                    target={bm.item_type === 'NOTE' || bm.item_type === 'VIDEO' ? '_blank' : undefined}
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg text-(--muted-fg) hover:text-(--primary) hover:bg-(--primary)/10 transition-all"
                    title="Open"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={(e) => { e.stopPropagation(); setMoveDropdown(moveDropdown === bm.id ? null : bm.id); }}
                      className="p-1.5 rounded-lg text-(--muted-fg) hover:text-(--fg) hover:bg-(--muted) transition-all"
                      title="Move to collection"
                    >
                      <FolderOpen className="w-4 h-4" />
                    </button>
                    {moveDropdown === bm.id && (
                      <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl border border-(--border-color) shadow-xl z-30 py-1 slide-up" style={{ animationDuration: '0.2s' }}>
                        <button
                          onClick={() => handleMoveBookmark(bm.id, null)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-(--muted-fg) hover:bg-(--muted) hover:text-(--fg) transition-colors"
                        >
                          <Bookmark className="w-3.5 h-3.5" /> Uncategorized
                        </button>
                        {collections.map((col) => (
                          <button
                            key={col.id}
                            onClick={() => handleMoveBookmark(bm.id, col.id)}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-(--muted-fg) hover:bg-(--muted) hover:text-(--fg) transition-colors"
                          >
                            <div className="w-3 h-3 rounded" style={{ backgroundColor: col.color }} />
                            {col.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleRemoveBookmark(bm.item_type, bm.item_id)}
                    className="p-1.5 rounded-lg text-(--muted-fg) hover:text-red-500 hover:bg-red-500/10 transition-all"
                    title="Remove bookmark"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ====== CREATE COLLECTION MODAL ====== */}
      {showCreateCollection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-md" onClick={() => setShowCreateCollection(false)} />
          <div className="relative bg-white rounded-3xl border border-(--border-color) p-8 w-full max-w-md shadow-2xl slide-up" style={{ animationDuration: '0.3s' }}>
            <button
              onClick={() => setShowCreateCollection(false)}
              className="absolute top-4 right-4 p-2 rounded-xl hover:bg-(--muted) transition-colors text-(--muted-fg)"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white" style={{ backgroundColor: newCollectionColor }}>
                <FolderPlus className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-(--fg)">New Collection</h2>
                <p className="text-xs text-(--muted-fg)">Organize your bookmarks into groups</p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-(--muted-fg) mb-2 uppercase tracking-wider">Name</label>
                <input
                  type="text"
                  value={newCollectionName}
                  onChange={(e) => setNewCollectionName(e.target.value)}
                  placeholder="e.g. Exam Prep - Math"
                  className="w-full px-4 py-3 rounded-xl bg-(--muted)/50 border border-(--border-color) text-sm text-(--fg) placeholder:text-(--muted-fg) focus:outline-none focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/10 transition-all"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-(--muted-fg) mb-2 uppercase tracking-wider">Description (optional)</label>
                <input
                  type="text"
                  value={newCollectionDesc}
                  onChange={(e) => setNewCollectionDesc(e.target.value)}
                  placeholder="Study materials for..."
                  className="w-full px-4 py-3 rounded-xl bg-(--muted)/50 border border-(--border-color) text-sm text-(--fg) placeholder:text-(--muted-fg) focus:outline-none focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/10 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-(--muted-fg) mb-2 uppercase tracking-wider">Color</label>
                <div className="flex gap-2 flex-wrap">
                  {COLLECTION_COLORS.map((color) => (
                    <button
                      key={color}
                      onClick={() => setNewCollectionColor(color)}
                      className={`w-9 h-9 rounded-xl transition-all ${
                        newCollectionColor === color
                          ? 'ring-2 ring-offset-2 ring-(--primary) scale-110 shadow-lg'
                          : 'hover:scale-110 hover:shadow-md'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              {/* Live preview */}
              {newCollectionName.trim() && (
                <div className="pt-2">
                  <label className="block text-xs font-semibold text-(--muted-fg) mb-2 uppercase tracking-wider">Preview</label>
                  <div
                    className="flex items-center gap-3 px-4 py-3 rounded-xl border"
                    style={{
                      backgroundColor: newCollectionColor + '08',
                      borderColor: newCollectionColor + '30',
                    }}
                  >
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: newCollectionColor }}>
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-(--fg)">{newCollectionName}</p>
                      {newCollectionDesc && <p className="text-xs text-(--muted-fg)">{newCollectionDesc}</p>}
                    </div>
                  </div>
                </div>
              )}

              <button
                onClick={handleCreateCollection}
                disabled={!newCollectionName.trim() || creating}
                className="w-full py-3.5 rounded-xl font-semibold shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-white"
                style={{
                  backgroundColor: newCollectionColor,
                  boxShadow: `0 4px 14px ${newCollectionColor}30`,
                }}
              >
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Create Collection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
