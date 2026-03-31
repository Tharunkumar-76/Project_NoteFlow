'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Lightbulb,
  ArrowBigUp,
  ArrowBigDown,
  Plus,
  X,
  TrendingUp,
  Clock,
  Loader2,
  Sparkles,
  Search,
  Grid3X3,
  List,
  Hash,
  Flame,
  Zap,
  MessageSquarePlus,
  ChevronRight,
  Tag,
  Eye,
  Flag,
  Trash2,
  Share,
  Upload,
  Copy,
  Check,
  BookOpen,
  Link,
  Code,
  Image as ImageIcon,
  Table,
  Shield,
  Quote,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';
import { formatRelativeTime } from '@/lib/utils';
import ReportModal from '@/components/ui/ReportModal';

interface Idea {
  id: number;
  title: string;
  content: string;
  author_id: number;
  tags: string[] | string | null;
  tech_stack?: string | null;
  use_cases?: string | null;
  upvotes: number;
  created_at: string;
  author_name: string;
  author_avatar?: string;
  user_vote: 'UP' | 'DOWN' | null;
}

// Color palette for tag pills
const TAG_COLORS = [
  { bg: 'rgba(59,130,246,0.08)', color: '#3b82f6', border: 'rgba(59,130,246,0.15)' },
  { bg: 'rgba(139,92,246,0.08)', color: '#8b5cf6', border: 'rgba(139,92,246,0.15)' },
  { bg: 'rgba(236,72,153,0.08)', color: '#ec4899', border: 'rgba(236,72,153,0.15)' },
  { bg: 'rgba(245,158,11,0.08)', color: '#f59e0b', border: 'rgba(245,158,11,0.15)' },
  { bg: 'rgba(16,185,129,0.08)', color: '#10b981', border: 'rgba(16,185,129,0.15)' },
  { bg: 'rgba(6,182,212,0.08)', color: '#06b6d4', border: 'rgba(6,182,212,0.15)' },
  { bg: 'rgba(249,115,22,0.08)', color: '#f97316', border: 'rgba(249,115,22,0.15)' },
  { bg: 'rgba(99,102,241,0.08)', color: '#6366f1', border: 'rgba(99,102,241,0.15)' },
];

function getTagColor(tag: string) {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

// Custom Markdown Pre element with Copy button
function PreBlock({ children, ...props }: any) {
  const [copied, setCopied] = useState(false);
  
  const extractText = (node: any): string => {
    if (typeof node === 'string') return node;
    if (Array.isArray(node)) return node.map(extractText).join('');
    if (node && node.props && node.props.children) return extractText(node.props.children);
    return '';
  };

  const handleCopy = (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    const text = extractText(children);
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group/code rounded-xl overflow-hidden my-6 border border-slate-700/50 bg-[#0d1117] shadow-xl">
      <div className="absolute right-3 top-3 z-10">
        <button
          onClick={handleCopy}
          className="flex items-center justify-center w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 transition-all opacity-0 group-hover/code:opacity-100 backdrop-blur-sm shadow-sm"
          title="Copy code"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
      <pre className="bg-transparent! m-0! p-5 overflow-x-auto text-[13px] font-mono leading-relaxed text-slate-50 custom-scrollbar" {...props}>
        {children}
      </pre>
    </div>
  );
}

export default function HubPage() {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState<'recent' | 'top'>('recent');
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newIdea, setNewIdea] = useState({ title: '', content: '', tags: '', tech_stack: '', use_cases: '' });
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [reportModal, setReportModal] = useState<{isOpen: boolean, id: number}>({ isOpen: false, id: 0 });
  const [currentUser, setCurrentUser] = useState<{id: number, role: string} | null>(null);
  const [mounted, setMounted] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [showHelp, setShowHelp] = useState(false);

  const handleFileUpload = (file?: File) => {
    if (!file) return;
    const isMarkdownOrText = file.name.endsWith('.md') || file.name.endsWith('.txt') || file.type.includes('markdown') || file.type.includes('text');
    if (!isMarkdownOrText) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setNewIdea(prev => {
        let newTitle = prev.title;
        let newContent = text;
        
        // Auto-extract title from first H1 heading if title is currently empty
        if (!newTitle) {
          const match = text.match(/^#\s+(.+)$/m);
          if (match && match[1]) {
            newTitle = match[1].trim();
            // Optionally remove the matched H1 from the content so it's not duplicated
            newContent = text.replace(/^#\s+.+$/m, '').trim();
          }
        }
        return { ...prev, title: newTitle, content: newContent };
      });
    };
    reader.readAsText(file);
  };

  useEffect(() => {
    setMounted(true);
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        if (data.user) setCurrentUser(data.user);
      })
      .catch(() => {});
  }, []);

  const fetchIdeas = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/ideas?sort=${sort}`);
    const data = await res.json();
    if (data.ideas) {
      setIdeas(
        (data.ideas as Idea[]).map((idea) => ({
          ...idea,
          tags: typeof idea.tags === 'string' ? JSON.parse(idea.tags) : idea.tags,
        }))
      );
    }
    setLoading(false);
  }, [sort]);

  useEffect(() => {
    fetchIdeas();
  }, [fetchIdeas]);

  // Handle body scrollbar when modal is open
  useEffect(() => {
    const scrollContainer = document.querySelector('main .overflow-y-auto') as HTMLElement;
    if (showCreate || selectedIdea || showHelp) {
      if (scrollContainer) scrollContainer.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      if (scrollContainer) scrollContainer.style.overflow = '';
      document.body.style.overflow = '';
    }
    return () => {
      if (scrollContainer) scrollContainer.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, [showCreate, selectedIdea, showHelp]);

  // Extract all unique tags
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    ideas.forEach((idea) => {
      if (Array.isArray(idea.tags)) idea.tags.forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet).sort();
  }, [ideas]);

  // Filter ideas by search + active tag
  const filteredIdeas = useMemo(() => {
    return ideas.filter((idea) => {
      // Tag filter
      if (activeTag) {
        if (!Array.isArray(idea.tags) || !idea.tags.includes(activeTag)) return false;
      }
      // Search filter
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const title = idea.title?.toLowerCase() || '';
        const content = idea.content?.toLowerCase() || '';
        const tags = Array.isArray(idea.tags) ? idea.tags.join(' ').toLowerCase() : '';
        return title.includes(q) || content.includes(q) || tags.includes(q);
      }
      return true;
    });
  }, [ideas, searchQuery, activeTag]);

  // Stats
  const topVotedCount = useMemo(() => ideas.filter((i) => i.upvotes > 0).length, [ideas]);
  const recentCount = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return ideas.filter((i) => new Date(i.created_at).getTime() > weekAgo).length;
  }, [ideas]);

  const handleVote = async (ideaId: number, voteType: 'UP' | 'DOWN') => {
    try {
      await fetch(`/api/ideas/${ideaId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voteType }),
      });

      setIdeas((prev) =>
        prev.map((idea) => {
          if (idea.id !== ideaId) return idea;

          let newUpvotes = idea.upvotes;
          let newVote: 'UP' | 'DOWN' | null = voteType;

          if (idea.user_vote === voteType) {
            newVote = null;
            newUpvotes += voteType === 'UP' ? -1 : 1;
          } else if (idea.user_vote) {
            newUpvotes += voteType === 'UP' ? 2 : -2;
          } else {
            newUpvotes += voteType === 'UP' ? 1 : -1;
          }

          return { ...idea, upvotes: newUpvotes, user_vote: newVote };
        })
      );

      // Also update selectedIdea if open
      setSelectedIdea((prev) => {
        if (!prev || prev.id !== ideaId) return prev;
        let newUpvotes = prev.upvotes;
        let newVote: 'UP' | 'DOWN' | null = voteType;
        if (prev.user_vote === voteType) {
          newVote = null;
          newUpvotes += voteType === 'UP' ? -1 : 1;
        } else if (prev.user_vote) {
          newUpvotes += voteType === 'UP' ? 2 : -2;
        } else {
          newUpvotes += voteType === 'UP' ? 1 : -1;
        }
        return { ...prev, upvotes: newUpvotes, user_vote: newVote };
      });
    } catch {
      fetchIdeas();
    }
  };

  const handleDeleteIdea = async (ideaId: number) => {
    if (!confirm('Are you sure you want to delete this idea? This cannot be undone.')) return;
    try {
      const res = await fetch(`/api/ideas/${ideaId}`, { method: 'DELETE' });
      if (res.ok) {
        if (selectedIdea?.id === ideaId) setSelectedIdea(null);
        fetchIdeas();
      }
    } catch (error) {
      console.error('Failed to delete idea', error);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIdea.title || !newIdea.content) return;

    setCreating(true);
    try {
      const tags = newIdea.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newIdea, tags }),
      });

      if (res.ok) {
        setShowCreate(false);
        setNewIdea({ title: '', content: '', tags: '', tech_stack: '', use_cases: '' });
        fetchIdeas();
      } else {
        const errorData = await res.json().catch(() => null);
        alert(errorData?.error || 'Failed to publish idea. Please check your inputs and try again.');
      }
    } catch (error) {
      alert('A network error occurred while publishing the idea.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6 fade-in pb-10">
      {/* ====== HERO HEADER ====== */}
      <div className="relative overflow-hidden rounded-[2.5rem] border border-(--primary)/10 bg-linear-to-br from-white via-indigo-50/30 to-violet-50/50 shadow-2xl shadow-indigo-500/5 group" style={{ minHeight: 280 }}>
        {/* Dynamic mesh gradients */}
        <div className="absolute top-0 right-0 -mt-20 -mr-20 w-[600px] h-[600px] bg-linear-to-br from-(--primary)/10 via-violet-500/10 to-emerald-400/10 blur-[80px] rounded-full mix-blend-multiply transition-transform duration-1000 group-hover:scale-105" />
        <div className="absolute -bottom-40 -left-20 w-[500px] h-[500px] bg-linear-to-tr from-amber-400/10 via-rose-400/10 to-(--primary)/10 blur-[80px] rounded-full mix-blend-multiply transition-transform duration-1000 group-hover:scale-110" />

        <div className="relative z-10 p-10 md:p-20 flex flex-col items-center text-center justify-center gap-10 h-full">
          <div className="space-y-6 flex flex-col items-center max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/60 backdrop-blur-md border border-white/80 shadow-sm text-(--primary) text-xs font-bold tracking-widest uppercase hover:bg-white transition-colors">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Community Innovation
            </div>
            <h1 className="text-5xl md:text-7xl font-black tracking-tight text-slate-900 drop-shadow-sm">
              The <span className="text-transparent bg-clip-text bg-linear-to-r from-(--primary) via-violet-600 to-indigo-600">Ideas</span> Hub
            </h1>
            <p className="text-slate-600 text-lg md:text-xl font-medium leading-relaxed max-w-2xl px-4">
              Discover brilliant projects, share innovative architectures, and build your reputation within the developer community.
            </p>

            {/* Premium Stat pills */}
            <div className="flex items-center justify-center gap-4 flex-wrap pt-4">
              <div className="hub-stat-pill group/stat cursor-default relative overflow-hidden flex items-center gap-2.5 px-5 py-2.5 rounded-2xl bg-white/70 backdrop-blur-sm border border-white hover:border-blue-200 transition-all shadow-sm">
                <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center group-hover/stat:bg-blue-100 transition-colors">
                  <Hash className="w-4 h-4 text-blue-600" />
                </div>
                <div className="flex flex-col items-start leading-none">
                  <span className="text-lg font-bold text-slate-900">{ideas.length}</span>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Ideas</span>
                </div>
              </div>
              <div className="hub-stat-pill group/stat cursor-default relative overflow-hidden flex items-center gap-2.5 px-5 py-2.5 rounded-2xl bg-white/70 backdrop-blur-sm border border-white hover:border-amber-200 transition-all shadow-sm">
                <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center group-hover/stat:bg-amber-100 transition-colors">
                  <Flame className="w-4 h-4 text-amber-600" />
                </div>
                <div className="flex flex-col items-start leading-none">
                  <span className="text-lg font-bold text-slate-900">{topVotedCount}</span>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Top Voted</span>
                </div>
              </div>
              <div className="hub-stat-pill group/stat cursor-default relative overflow-hidden flex items-center gap-2.5 px-5 py-2.5 rounded-2xl bg-white/70 backdrop-blur-sm border border-white hover:border-emerald-200 transition-all shadow-sm">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center group-hover/stat:bg-emerald-100 transition-colors">
                  <Zap className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="flex flex-col items-start leading-none">
                  <span className="text-lg font-bold text-slate-900">{recentCount}</span>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">This Week</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4 w-full max-w-4xl justify-center z-20">
            <div className="relative group/search w-full md:flex-1">
              <div className="absolute inset-0 bg-linear-to-r from-(--primary) to-violet-500 rounded-3xl blur-md opacity-0 group-focus-within/search:opacity-30 transition-opacity duration-500" />
              <div className="relative flex items-center gap-3 px-6 py-4.5 rounded-3xl bg-white/90 backdrop-blur-xl border border-white shadow-lg shadow-black/5 hover:bg-white transition-all">
                <Search className="w-5 h-5 text-slate-400 group-focus-within/search:text-(--primary) transition-colors" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects, tech stacks..."
                  className="bg-transparent border-none outline-none w-full text-base text-slate-900 placeholder:text-slate-400 font-medium"
                />
                {searchQuery && (
                   <button onClick={() => setSearchQuery('')} className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
            
            <div className="flex gap-3 w-full md:w-auto shrink-0 justify-stretch md:justify-start">
              <button
                onClick={() => setShowHelp(true)}
                className="group relative overflow-hidden px-6 py-4.5 rounded-3xl bg-white/60 hover:bg-white/90 backdrop-blur-md border border-white/80 text-indigo-900 font-bold text-base
                  shadow-lg shadow-indigo-900/5 flex items-center justify-center gap-2 transition-all hover:-translate-y-1 flex-1 md:flex-none"
              >
                <BookOpen className="w-5 h-5 text-(--primary) group-hover:scale-110 transition-transform" />
                <span>Guide</span>
              </button>
              
              <button
                 onClick={() => setShowCreate(true)}
                 className="group relative overflow-hidden px-8 py-4.5 rounded-3xl bg-slate-900 hover:bg-black text-white font-bold text-base
                   shadow-xl shadow-slate-900/20 flex items-center justify-center gap-3 transition-all hover:-translate-y-1 flex-2 md:flex-none"
               >
                 <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                 <MessageSquarePlus className="w-5 h-5 group-hover:scale-110 transition-transform" />
                 <span>Share Your Idea</span>
               </button>
             </div>
          </div>
        </div>
      </div>

      {/* ====== TAG FILTER BAR ====== */}
      {allTags.length > 0 && (
        <div className="slide-up" style={{ animationDelay: '100ms' }}>
          <div className="flex items-center gap-2 px-1 mb-2">
            <Tag className="w-4 h-4 text-(--muted-fg)" />
            <h3 className="text-sm font-semibold text-(--muted-fg) uppercase tracking-wider">Topics</h3>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
            <button
              onClick={() => setActiveTag(null)}
              className={`hub-filter-btn shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTag === null
                  ? 'bg-white text-(--fg) shadow-sm border border-(--border-color)'
                  : 'text-(--muted-fg) hover:text-(--fg) border border-transparent'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              All
            </button>
            {allTags.map((tag) => {
              const tagColor = getTagColor(tag);
              const isActive = activeTag === tag;
              return (
                <button
                  key={tag}
                  onClick={() => setActiveTag(isActive ? null : tag)}
                  className={`hub-filter-btn shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${
                    isActive
                      ? 'shadow-sm'
                      : 'border-transparent hover:border-current/10'
                  }`}
                  style={
                    isActive
                      ? { backgroundColor: tagColor.bg, color: tagColor.color, borderColor: tagColor.border }
                      : { color: tagColor.color }
                  }
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ====== SORT + VIEW CONTROLS ====== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 slide-up" style={{ animationDelay: '200ms' }}>
        <div className="grid grid-cols-2 sm:inline-flex gap-1.5 p-1 bg-(--muted)/50 rounded-2xl border border-(--border-color)">
          <button
            onClick={() => setSort('recent')}
            className={`col-span-1 justify-center px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-all ${
              sort === 'recent'
                ? 'bg-white text-(--fg) shadow-sm border border-(--border-color)'
                : 'text-(--muted-fg) hover:text-(--fg)'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Recent
          </button>
          <button
            onClick={() => setSort('top')}
            className={`col-span-1 justify-center px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-all ${
              sort === 'top'
                ? 'bg-white text-(--fg) shadow-sm border border-(--border-color)'
                : 'text-(--muted-fg) hover:text-(--fg)'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Top Rated
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-(--muted)/50 border border-(--border-color)">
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

      {/* Active tag banner */}
      {activeTag && (
        <div
          className="flex items-center gap-3 px-5 py-3 rounded-2xl border slide-up"
          style={{
            backgroundColor: getTagColor(activeTag).bg,
            borderColor: getTagColor(activeTag).border,
          }}
        >
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
            style={{ backgroundColor: getTagColor(activeTag).color }}
          >
            <Tag className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-(--fg)">Filtering by: {activeTag}</h4>
            <p className="text-xs text-(--muted-fg)">{filteredIdeas.length} idea{filteredIdeas.length !== 1 ? 's' : ''} found</p>
          </div>
          <button
            onClick={() => setActiveTag(null)}
            className="p-1.5 rounded-lg hover:bg-black/5 text-(--muted-fg) transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ====== GUIDE MODAL ====== */}
      {mounted && showHelp && document.body && createPortal(
        <div className="fixed inset-0 flex items-center justify-center p-4 sm:p-6" style={{ zIndex: 110 }}>
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl transition-opacity" onClick={() => setShowHelp(false)} />
          <div className="relative bg-white rounded-4xl border border-white/20 w-full max-w-2xl shadow-2xl slide-up flex flex-col max-h-[90vh] overflow-hidden">
            
            {/* Glossy Header Highlight */}
            <div className="absolute top-0 inset-x-0 h-40 bg-linear-to-b from-indigo-50/80 to-transparent pointer-events-none" />
            
            {/* Header */}
            <div className="relative flex items-center justify-between px-8 pt-8 pb-6 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-4">
                <div className="relative flex items-center justify-center w-12 h-12 rounded-2xl bg-indigo-50 text-(--primary) border border-indigo-100/50">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">How to Share Your Idea</h2>
                  <p className="text-sm font-medium text-slate-500 mt-1">Make your project stand out with incredible formatting.</p>
                </div>
              </div>
              <button onClick={() => setShowHelp(false)} className="p-2.5 rounded-full hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-900 border border-slate-200 shadow-sm z-10 bg-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="relative p-8 overflow-y-auto custom-scrollbar flex-1 bg-slate-50/50 space-y-8">
              
              {/* Feature Highlights */}
              <section>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <Sparkles className="w-5 h-5 text-amber-500" /> Pro Features Available
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <Upload className="w-5 h-5 text-(--primary) mb-2" />
                    <h4 className="font-bold text-slate-900 text-sm mb-1">Drag & Drop .md Files</h4>
                    <p className="text-xs text-slate-500 leading-relaxed font-medium">Already wrote your PRD or architecture? Just drag your `.md` file into the description box!</p>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <Eye className="w-5 h-5 text-violet-500 mb-2" />
                    <h4 className="font-bold text-slate-900 text-sm mb-1">Live Preview Tabs</h4>
                    <p className="text-xs text-slate-500 leading-relaxed font-medium">Use the "Write" and "Preview" toggle tags to perfectly line up your formatting before publishing.</p>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <Code className="w-5 h-5 text-emerald-500 mb-2" />
                    <h4 className="font-bold text-slate-900 text-sm mb-1">Syntax Highlighting</h4>
                    <p className="text-xs text-slate-500 leading-relaxed font-medium">Share your code snippets! We automatically apply beautiful dark-mode syntax highlighting.</p>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <Lightbulb className="w-5 h-5 text-amber-500 mb-2" />
                    <h4 className="font-bold text-slate-900 text-sm mb-1">Smart Title Extraction</h4>
                    <p className="text-xs text-slate-500 leading-relaxed font-medium">If you leave the Title empty, we'll auto-extract your first `# Heading` from your markdown!</p>
                  </div>
                </div>
              </section>

              {/* Markdown Guide */}
              <section>
                <h3 className="text-lg font-bold text-slate-900 mb-4 border-b border-slate-200 pb-2">Markdown Cheat-Sheet</h3>
                
                <div className="space-y-4">
                  <div className="flex gap-4 items-start bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="bg-indigo-50 p-2 rounded-lg text-(--primary)"><BookOpen className="w-4 h-4" /></div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 mb-1">Headings & Structure</h4>
                      <code className="text-xs text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded"># Heading 1</code><br />
                      <code className="text-xs text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded mt-1 inline-block">## Heading 2</code>
                    </div>
                  </div>

                  <div className="flex gap-4 items-start bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="bg-indigo-50 p-2 rounded-lg text-(--primary)"><Link className="w-4 h-4" /></div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 mb-1">Adding Links & Images</h4>
                      <p className="text-xs font-medium text-slate-500 mb-2">Showcase your GitHub repo, Figma files, or Live Demos.</p>
                      <code className="text-xs text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">[Visit my GitHub](https://github.com)</code><br />
                      <code className="text-xs text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded mt-1 inline-block">![App Screenshot](https://image.url)</code>
                    </div>
                  </div>

                  <div className="flex gap-4 items-start bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="bg-indigo-50 p-2 rounded-lg text-(--primary)"><Code className="w-4 h-4" /></div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 mb-1">Code Blocks</h4>
                      <p className="text-xs font-medium text-slate-500 mb-2">Wrap code in triple backticks and specify the language for syntax colors.</p>
                      <pre className="text-xs text-slate-600 bg-slate-100 p-2 rounded-lg overflow-x-auto m-0 border border-slate-200 font-mono">
{`\`\`\`typescript
function shareIdea(): void {
  alert("Hello World");
}
\`\`\``}</pre>
                    </div>
                  </div>
                  
                  <div className="flex gap-4 items-start bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="bg-indigo-50 p-2 rounded-lg text-(--primary)"><List className="w-4 h-4" /></div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 mb-1">Lists & Emphasis</h4>
                      <code className="text-xs text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">- Feature A</code><br />
                      <code className="text-xs text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded mt-1 inline-block">**Bold Text** or *Italics*</code>
                    </div>
                  </div>

                  <div className="flex gap-4 items-start bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="bg-indigo-50 p-2 rounded-lg text-(--primary)"><Table className="w-4 h-4" /></div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 mb-1">Tables & Comparisons</h4>
                      <p className="text-xs font-medium text-slate-500 mb-2">Create elegant tables to compare features or list APIs.</p>
                      <pre className="text-xs text-slate-600 bg-slate-100 p-2 rounded-lg overflow-x-auto m-0 border border-slate-200 font-mono">
{`| Feature | Status |
|---------|--------|
| Auth    | Done   |
| API     | WIP    |`}</pre>
                    </div>
                  </div>

                  <div className="flex gap-4 items-start bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="bg-indigo-50 p-2 rounded-lg text-(--primary)"><Shield className="w-4 h-4" /></div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 mb-1">Tech Stack Badges</h4>
                      <p className="text-xs font-medium text-slate-500 mb-2">Embed aesthetic Shields.io badges for your repository or stack.</p>
                      <code className="text-xs text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded break-all whitespace-pre-wrap">![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react)</code>
                    </div>
                  </div>
                  
                  <div className="flex gap-4 items-start bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="bg-indigo-50 p-2 rounded-lg text-(--primary)"><Quote className="w-4 h-4" /></div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 mb-1">Callouts & Blockquotes</h4>
                      <p className="text-xs font-medium text-slate-500 mb-2">Highlight important notes, warnings, or tips.</p>
                      <code className="text-xs text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">&gt; **Note:** This project is currently in early alpha.</code>
                    </div>
                  </div>
                </div>
              </section>

              <div className="bg-linear-to-br from-indigo-50 to-violet-50 p-5 rounded-2xl border border-indigo-100/50 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-indigo-900 text-sm">Ready to blow everyone's mind?</h4>
                  <p className="text-xs text-indigo-700/80 font-medium">Head back to the editor and paste your brilliant idea.</p>
                </div>
                <button
                  onClick={() => setShowHelp(false)}
                  className="px-5 py-2.5 rounded-xl bg-(--primary) text-white font-bold text-sm shadow-md shadow-(--primary)/20 hover:-translate-y-0.5 transition-transform"
                >
                  Got it!
                </button>
              </div>

            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ====== CREATE IDEA MODAL ====== */}
      {mounted && showCreate && document.body && createPortal(
        <div className="fixed inset-0 flex items-center justify-center p-4 sm:p-6" style={{ zIndex: 100 }}>
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl transition-opacity" onClick={() => setShowCreate(false)} />
          <div className="relative bg-white rounded-4xl border border-white/20 w-full max-w-3xl shadow-2xl slide-up flex flex-col max-h-[95vh] overflow-hidden" style={{ animationDuration: '0.4s' }}>
            
            {/* Glossy Header Highlight */}
            <div className="absolute top-0 inset-x-0 h-40 bg-linear-to-b from-indigo-50/80 to-transparent pointer-events-none" />
            
            {/* Header */}
            <div className="relative flex items-center justify-between px-8 pt-8 pb-6 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-4">
                <div className="relative flex items-center justify-center w-14 h-14 rounded-2xl bg-linear-to-br from-(--primary) to-violet-600 text-white shadow-lg shadow-indigo-500/30">
                  <div className="absolute inset-0 bg-white/20 rounded-2xl mix-blend-overlay" />
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">Share Your Project</h2>
                  <p className="text-sm font-medium text-slate-500 mt-1">Inspire developers by sharing your next big idea.</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowCreate(false)} className="p-2.5 rounded-full hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-900 bg-white shadow-sm border border-slate-200 z-10">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="relative p-8 overflow-y-auto custom-scrollbar flex-1 bg-slate-50/50">
              <form onSubmit={handleCreate} className="space-y-8">
                {/* Two-column layout for top fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="col-span-1 md:col-span-2 group">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-2.5 uppercase tracking-wider">
                      Project Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newIdea.title}
                      onChange={(e) => setNewIdea({ ...newIdea, title: e.target.value })}
                      placeholder="e.g. An AI-powered knowledge base for students"
                      required
                      className="w-full px-5 py-4 rounded-2xl bg-white border border-slate-200 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-(--primary) focus:ring-4 focus:ring-(--primary)/10 transition-all font-semibold shadow-sm"
                    />
                  </div>

                  <div className="group">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-2.5 uppercase tracking-wider">
                      Tech Stack <span className="text-slate-400 font-medium normal-case">(Optional)</span>
                    </label>
                    <div className="relative">
                      <Zap className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-500" />
                      <input
                        type="text"
                        value={newIdea.tech_stack}
                        onChange={(e) => setNewIdea({ ...newIdea, tech_stack: e.target.value })}
                        placeholder="e.g. React, Node.js, PostgreSQL"
                        className="w-full pl-11 pr-5 py-3.5 rounded-2xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-(--primary) focus:ring-4 focus:ring-(--primary)/10 transition-all font-medium shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="group">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-2.5 uppercase tracking-wider">
                      Categories / Tags <span className="text-slate-400 font-medium normal-case">(Comma separated)</span>
                    </label>
                    <div className="relative">
                      <Tag className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500" />
                      <input
                        type="text"
                        value={newIdea.tags}
                        onChange={(e) => setNewIdea({ ...newIdea, tags: e.target.value })}
                        placeholder="e.g. AI, Open Source, Education"
                        className="w-full pl-11 pr-5 py-3.5 rounded-2xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-(--primary) focus:ring-4 focus:ring-(--primary)/10 transition-all font-medium shadow-sm"
                      />
                    </div>
                  </div>
                </div>

                <div
                  className={`group relative rounded-2xl transition-all border-2 border-dashed ${
                    isDragging 
                      ? 'border-(--primary) bg-indigo-50/50 shadow-inner' 
                      : 'border-transparent'
                  }`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    handleFileUpload(file);
                  }}
                >
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-4 uppercase tracking-wider relative z-10 p-1 border-b border-slate-200/60 pb-3">
                    <span className="flex items-center gap-2">
                       Detailed Description <span className="text-rose-500">*</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center bg-slate-100 p-1 rounded-lg">
                        <button
                          type="button"
                          onClick={() => setActiveTab('write')}
                          className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${activeTab === 'write' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                          Write
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('preview')}
                          className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${activeTab === 'preview' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                          Preview
                        </button>
                      </div>
                      <div className="w-px h-6 bg-slate-200 mx-1"></div>
                      <label className="cursor-pointer group/upload text-slate-500 hover:text-(--primary) transition-colors flex items-center gap-1.5 bg-white hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-200 text-xs font-bold normal-case shadow-sm hover:shadow-md">
                        <Upload className="w-3.5 h-3.5 group-hover/upload:-translate-y-0.5 transition-transform" />
                        <span>Upload .md</span>
                        <input
                          type="file"
                          accept=".md,.txt,text/markdown,text/plain"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleFileUpload(file);
                            // reset input so the same file could be uploaded again if needed
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <span className="text-slate-400 font-medium normal-case flex items-center gap-1 bg-slate-100 px-2 py-1.5 rounded-lg border border-slate-200">
                        M↓ Markdown
                      </span>
                    </div>
                  </label>
                  
                  {isDragging && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/60 backdrop-blur-[2px] rounded-2xl border-2 border-(--primary) border-dashed text-(--primary) font-bold text-lg animate-pulse">
                      <Upload className="w-10 h-10 mb-2 opacity-80" />
                      Drop your Markdown file here
                    </div>
                  )}

                  {activeTab === 'write' ? (
                    <textarea
                      value={newIdea.content}
                      onChange={(e) => {
                        setNewIdea({ ...newIdea, content: e.target.value });
                        e.target.style.height = 'auto'; // Reset height to recalculate
                        e.target.style.height = `${e.target.scrollHeight}px`; // Auto-expand
                      }}
                      placeholder="Describe your project idea in detail. What problems does it solve? How does it work? Feel free to use Markdown for formatting (or drag and drop a .md file here!)"
                      required
                      style={{ minHeight: '160px', maxHeight: '500px' }}
                      className="w-full px-5 py-4 rounded-2xl bg-white border border-slate-200 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-(--primary) focus:ring-4 focus:ring-(--primary)/10 resize-y transition-shadow shadow-sm leading-relaxed relative z-10 overflow-y-auto"
                    />
                  ) : (
                    <div className="w-full px-5 py-6 rounded-2xl bg-slate-50 border border-slate-200 text-base shadow-inner relative z-10 overflow-y-auto markdown-content" style={{ minHeight: '160px', maxHeight: '500px' }}>
                      {newIdea.content ? (
                        <ReactMarkdown 
                          remarkPlugins={[remarkGfm]}
                          rehypePlugins={[rehypeHighlight]}
                          components={{ pre: PreBlock }}
                        >
                          {newIdea.content}
                        </ReactMarkdown>
                      ) : (
                        <p className="text-slate-400 italic text-center py-10">Nothing to preview yet. Start writing or upload a Markdown file!</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="group relative">
                  <div className="absolute inset-0 bg-linear-to-r from-violet-500/5 to-fuchsia-500/5 rounded-2xl pointer-events-none" />
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-2.5 uppercase tracking-wider relative z-10">
                    <Sparkles className="w-4 h-4 text-violet-500" />
                    Key Features / Use Cases <span className="text-slate-400 font-medium normal-case">(Optional)</span>
                  </label>
                  <textarea
                    value={newIdea.use_cases}
                    onChange={(e) => setNewIdea({ ...newIdea, use_cases: e.target.value })}
                    placeholder="List the main features or target audience for this project..."
                    rows={3}
                    className="relative z-10 w-full px-5 py-4 rounded-2xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 resize-none transition-all shadow-sm"
                  />
                </div>

                {/* Footer fixed at bottom */}
                <div className="pt-6 border-t border-slate-200 mt-8 flex flex-col md:flex-row items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="w-full md:w-auto px-6 py-3.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 hover:text-slate-900 transition-all btn-press shadow-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="w-full md:w-auto px-8 py-3.5 rounded-xl bg-slate-900 text-white font-bold text-sm
                      disabled:opacity-50 btn-press shadow-xl shadow-slate-900/20 hover:bg-black hover:-translate-y-0.5
                      flex items-center justify-center gap-2 transition-all relative overflow-hidden group/submit"
                  >
                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover/submit:translate-y-0 transition-transform duration-300 pointer-events-none" />
                    {creating ? (
                      <>
                        <Loader2 className="w-4.5 h-4.5 animate-spin relative z-10" />
                        <span className="relative z-10">Publishing...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4.5 h-4.5 stroke-[3px] relative z-10" />
                        <span className="relative z-10">Publish Project Idea</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ====== IDEAS CONTENT ====== */}
      {loading ? (
        /* Skeleton loading */
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-2xl border border-(--border-color) bg-white p-5 animate-pulse">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-full bg-(--muted)" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 bg-(--muted) rounded-lg w-24" />
                    <div className="h-2.5 bg-(--muted) rounded-lg w-16" />
                  </div>
                </div>
                <div className="h-5 bg-(--muted) rounded-lg w-3/4 mb-3" />
                <div className="space-y-2 mb-4">
                  <div className="h-3 bg-(--muted) rounded-lg w-full" />
                  <div className="h-3 bg-(--muted) rounded-lg w-full" />
                  <div className="h-3 bg-(--muted) rounded-lg w-2/3" />
                </div>
                <div className="flex gap-2 mb-4">
                  <div className="h-5 bg-(--muted) rounded-md w-12" />
                  <div className="h-5 bg-(--muted) rounded-md w-14" />
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-(--border-color)">
                  <div className="h-8 w-24 bg-(--muted) rounded-xl" />
                  <div className="h-6 w-16 bg-(--muted) rounded-lg" />
                </div>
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
      ) : filteredIdeas.length === 0 ? (
        /* Empty state */
        <div className="rounded-3xl border border-dashed border-(--primary)/15 p-16 text-center flex flex-col items-center max-w-2xl mx-auto bg-linear-to-br from-white to-indigo-50/30">
          <div className="relative mb-6">
            <div className="w-24 h-24 bg-(--primary)/5 rounded-full flex items-center justify-center hub-float">
              <Lightbulb className="w-12 h-12 text-(--primary)/40" />
            </div>
            <div className="absolute -top-2 -right-2 w-8 h-8 bg-amber-500/10 rounded-full flex items-center justify-center hub-float" style={{ animationDelay: '1s' }}>
              <Sparkles className="w-4 h-4 text-amber-500/60" />
            </div>
            <div className="absolute -bottom-1 -left-3 w-6 h-6 bg-violet-500/10 rounded-full hub-float" style={{ animationDelay: '2s' }} />
          </div>
          <h3 className="text-xl font-bold text-(--fg) mb-2">
            {searchQuery || activeTag ? 'No matching ideas' : 'No ideas yet'}
          </h3>
          <p className="text-(--muted-fg) mb-6 max-w-md leading-relaxed text-sm">
            {searchQuery || activeTag
              ? 'Try adjusting your search or filters to find what you\'re looking for.'
              : 'The canvas is blank. Be the first to share a brilliant project idea with the community!'}
          </p>
          {!searchQuery && !activeTag && (
            <button
              onClick={() => setShowCreate(true)}
              className="px-5 py-3 rounded-xl bg-(--primary) text-white hover:opacity-90 transition-all font-bold text-sm inline-flex items-center gap-2 shadow-lg shadow-(--primary)/20 btn-press"
            >
              <Plus className="w-4 h-4 text-white" />
              Post the first Idea
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        /* ====== GRID VIEW ====== */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredIdeas.map((idea, i) => (
            <div
              key={idea.id}
              className="hub-card group relative rounded-4xl border border-slate-200/60 bg-white/70 backdrop-blur-md overflow-hidden transition-all duration-500 hover:shadow-2xl hover:shadow-indigo-500/10 hover:-translate-y-1.5 slide-up"
              style={{ animationDelay: `${(i % 9) * 60}ms` }}
            >
              {/* Top ambient glow based on upvotes */}
              <div 
                className="absolute top-0 left-0 w-full h-32 opacity-20 transition-opacity duration-500 group-hover:opacity-40 pointer-events-none mix-blend-multiply"
                style={{ 
                  background: `radial-gradient(ellipse at top, ${idea.upvotes > 0 ? '#10b981' : idea.upvotes < 0 ? '#ef4444' : 'var(--primary)'} 0%, transparent 70%)` 
                }}
              />

              <div className="relative p-6 px-7 flex flex-col h-full z-10">
                {/* Author & Actions */}
                <div className="flex items-center gap-3.5 mb-5">
                  <div className="relative w-11 h-11 rounded-2xl bg-linear-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center text-sm font-bold shadow-md shadow-indigo-500/20 shrink-0 overflow-hidden ring-2 ring-white group-hover:ring-indigo-50 transition-all">
                    {idea.author_avatar ? (
                      <img src={idea.author_avatar} alt={idea.author_name} className="w-full h-full object-cover" />
                    ) : (
                      idea.author_name?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-bold text-slate-900 leading-none block truncate">{idea.author_name}</span>
                    <span className="text-xs text-slate-500 mt-1 font-medium block">{formatRelativeTime(idea.created_at)}</span>
                  </div>
                  
                  {/* Action buttons (Delete) */}
                  {(currentUser?.id === idea.author_id || currentUser?.role === 'ADMIN') ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteIdea(idea.id); }}
                      className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                      title="Delete Idea"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : idea.tech_stack && (
                     <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 border border-indigo-100/50">
                       <Zap className="w-3.5 h-3.5 text-amber-500" />
                       <span className="text-[10px] font-bold text-indigo-700 capitalize truncate max-w-[80px]">
                         {idea.tech_stack.split(',')[0]}
                       </span>
                     </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1">
                  <h3 className="text-[1.1rem] font-bold tracking-tight mb-2.5 text-slate-900 group-hover:text-(--primary) transition-colors leading-snug line-clamp-2">
                    {idea.title}
                  </h3>
                  <div className="text-sm mb-4 text-slate-600 line-clamp-3 leading-relaxed font-medium **;m-0!:inline! **:text-sm! [&_h1]:font-bold! [&_h2]:font-bold! [&_h3]:font-bold! [&_p]:mr-1">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {idea.content}
                    </ReactMarkdown>
                  </div>
                  <button
                    onClick={() => setSelectedIdea(idea)}
                    className="group/btn text-(--primary) text-xs font-bold uppercase tracking-widest inline-flex items-center gap-1.5 mb-5 hover:text-indigo-700 transition-colors"
                  >
                    View Project Details
                    <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                  </button>
                </div>

                {/* Tags */}
                {idea.tags && Array.isArray(idea.tags) && idea.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-5">
                    {idea.tags.slice(0, 3).map((tag: string) => {
                      const tc = getTagColor(tag);
                      return (
                        <span
                          key={tag}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wider cursor-pointer hover:opacity-80 transition-all shadow-sm"
                          style={{ backgroundColor: tc.bg, color: tc.color, border: `1px solid ${tc.border}` }}
                          onClick={() => setActiveTag(tag)}
                        >
                          #{tag}
                        </span>
                      );
                    })}
                    {idea.tags.length > 3 && (
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-slate-500 bg-slate-100 border border-slate-200 shadow-sm">
                        +{idea.tags.length - 3}
                      </span>
                    )}
                  </div>
                )}

                {/* Vote bar */}
                <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-1 bg-slate-50/80 p-1 rounded-2xl border border-slate-200/50 shadow-sm">
                    <button
                      onClick={() => handleVote(idea.id, 'UP')}
                      className={`p-1.5 rounded-xl transition-all btn-press flex items-center justify-center ${
                        idea.user_vote === 'UP'
                          ? 'text-(--primary) bg-white shadow-sm border border-slate-200/50'
                          : 'text-slate-400 hover:text-(--primary) hover:bg-white/60'
                      }`}
                    >
                      <ArrowBigUp className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    </button>
                    <span className={`text-sm font-black min-w-[3ch] text-center tracking-tight ${
                      idea.upvotes > 0 ? 'text-(--primary)' : idea.upvotes < 0 ? 'text-rose-500' : 'text-slate-700'
                    }`}>
                      {idea.upvotes}
                    </span>
                    <button
                      onClick={() => handleVote(idea.id, 'DOWN')}
                      className={`p-1.5 rounded-xl transition-all btn-press flex items-center justify-center ${
                        idea.user_vote === 'DOWN'
                          ? 'text-rose-500 bg-white shadow-sm border border-slate-200/50'
                          : 'text-slate-400 hover:text-rose-500 hover:bg-white/60'
                      }`}
                    >
                      <ArrowBigDown className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    </button>
                  </div>

                  {idea.tech_stack && (
                    <div className="sm:hidden flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200/50 truncate max-w-[100px]">
                        {idea.tech_stack.split(',')[0]}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* ====== LIST VIEW ====== */
        <div className="space-y-3">
          {filteredIdeas.map((idea, i) => (
            <div
              key={idea.id}
              className="hub-list-item group flex items-center gap-5 px-6 py-4 rounded-[1.5rem] border border-slate-200/60 bg-white/70 backdrop-blur-sm hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/5 transition-all slide-up cursor-pointer hover:-translate-y-0.5"
              style={{ animationDelay: `${(i % 12) * 40}ms` }}
              onClick={() => setSelectedIdea(idea)}
            >
              {/* Avatar */}
              <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-(--primary) to-violet-600 text-white flex items-center justify-center text-sm font-bold shrink-0 shadow-md ring-2 ring-white overflow-hidden group-hover:ring-indigo-100 transition-all">
                {idea.author_avatar ? (
                  <img src={idea.author_avatar} alt={idea.author_name} className="w-full h-full object-cover" />
                ) : (
                  idea.author_name?.charAt(0).toUpperCase()
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 py-1">
                <h4 className="font-bold text-base text-slate-900 truncate group-hover:text-(--primary) transition-colors mb-1">{idea.title}</h4>
                <div className="flex items-center gap-3 text-xs text-slate-500 font-medium truncate">
                  <span className="text-slate-700 font-bold">{idea.author_name}</span>
                  <span className="w-1 h-1 rounded-full bg-slate-300" />
                  <span>{formatRelativeTime(idea.created_at)}</span>
                  {idea.tech_stack && (
                    <>
                      <span className="w-1 h-1 rounded-full bg-slate-300" />
                      <span className="flex items-center gap-1 text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100/50">
                        <Zap className="w-3 h-3 text-amber-500" />
                        {idea.tech_stack.split(',')[0]}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Tags */}
              <div className="hidden lg:flex items-center gap-2 shrink-0 w-48 justify-end">
                {idea.tags && Array.isArray(idea.tags) && idea.tags.slice(0, 2).map((tag: string) => {
                  const tc = getTagColor(tag);
                  return (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wider shadow-sm"
                      style={{ backgroundColor: tc.bg, color: tc.color, border: `1px solid ${tc.border}` }}
                    >
                      #{tag}
                    </span>
                  );
                })}
              </div>

              {/* Vote count */}
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black shrink-0 shadow-sm border ${
                idea.upvotes > 0
                  ? 'bg-emerald-50 text-emerald-600 border-emerald-100/50'
                  : idea.upvotes < 0
                  ? 'bg-rose-50 text-rose-600 border-rose-100/50'
                  : 'bg-slate-50 text-slate-500 border-slate-200/50'
              }`}>
                <ArrowBigUp className="w-4 h-4" />
                {idea.upvotes}
              </div>

              {(currentUser?.id === idea.author_id || currentUser?.role === 'ADMIN') && (
                <button
                  onClick={(e) => { e.stopPropagation(); handleDeleteIdea(idea.id); }}
                  className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100 shrink-0"
                  title="Delete Idea"
                >
                  <Trash2 className="w-4.5 h-4.5" />
                </button>
              )}

              {/* Open button */}
              <div className="w-8 h-8 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center group-hover:bg-(--primary) group-hover:text-white transition-all shadow-sm shrink-0">
                <ChevronRight className="w-4 h-4 translate-x-px" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ====== IDEA DETAIL MODAL ====== */}
      {mounted && selectedIdea && document.body && createPortal(
        <div className="fixed inset-0 flex items-center justify-center p-4 sm:p-6" style={{ zIndex: 100 }}>
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl transition-opacity" onClick={() => setSelectedIdea(null)} />
          <div className="relative bg-white rounded-4xl w-full max-w-4xl shadow-2xl slide-up flex flex-col max-h-[95vh] overflow-hidden border border-white/20" style={{ animationDuration: '0.4s' }}>
            
            {/* ── Top accent gradient bar ── */}
            <div className="h-2 w-full bg-linear-to-r from-(--primary) via-violet-500 to-amber-400 shrink-0" />

            {/* ── Header ── */}
            <div className="px-8 pt-8 pb-6 shrink-0 relative overflow-hidden bg-slate-50/50">
              <div className="absolute top-0 right-0 w-64 h-64 bg-linear-to-bl from-indigo-500/10 to-transparent blur-3xl rounded-full" />
              <div className="relative flex items-start justify-between gap-6">
                <div className="flex-1 min-w-0">
                  <h1 className="text-3xl font-black tracking-tight text-slate-900 leading-snug mb-5 drop-shadow-sm">{selectedIdea.title}</h1>

                  {/* Author row */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-(--primary) to-violet-600 text-white flex items-center justify-center text-sm font-bold shadow-lg shadow-indigo-500/20 ring-2 ring-white shrink-0 overflow-hidden">
                        {selectedIdea.author_avatar ? (
                          <img src={selectedIdea.author_avatar} alt={selectedIdea.author_name} className="w-full h-full object-cover" />
                        ) : (
                          selectedIdea.author_name?.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-base font-bold text-slate-900 leading-none">{selectedIdea.author_name}</span>
                        <span className="text-sm text-slate-500 mt-1.5 flex items-center gap-1.5 font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          {formatRelativeTime(selectedIdea.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-3 shrink-0">
                  <button onClick={() => setSelectedIdea(null)} className="p-2.5 rounded-full hover:bg-slate-200 transition-colors text-slate-500 hover:text-slate-900 bg-white shadow-sm border border-slate-200">
                    <X className="w-5 h-5" />
                  </button>

                  <div className="flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
                    <button
                      onClick={() => handleVote(selectedIdea.id, 'UP')}
                      className={`p-2 rounded-xl transition-all btn-press ${
                        selectedIdea.user_vote === 'UP'
                          ? 'text-(--primary) bg-slate-50 border border-slate-100 shadow-inner'
                          : 'text-slate-400 hover:text-(--primary) hover:bg-slate-50'
                      }`}
                    >
                      <ArrowBigUp className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    </button>
                    <span className={`text-base font-black min-w-[3ch] text-center tabular-nums tracking-tight ${
                      selectedIdea.upvotes > 0 ? 'text-(--primary)' : selectedIdea.upvotes < 0 ? 'text-rose-500' : 'text-slate-700'
                    }`}>
                      {selectedIdea.upvotes}
                    </span>
                    <button
                      onClick={() => handleVote(selectedIdea.id, 'DOWN')}
                      className={`p-2 rounded-xl transition-all btn-press ${
                        selectedIdea.user_vote === 'DOWN'
                          ? 'text-rose-500 bg-slate-50 border border-slate-100 shadow-inner'
                          : 'text-slate-400 hover:text-rose-500 hover:bg-slate-50'
                      }`}
                    >
                      <ArrowBigDown className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Tags */}
              {selectedIdea.tags && Array.isArray(selectedIdea.tags) && selectedIdea.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-6">
                  {selectedIdea.tags.map((tag: string) => {
                    const tc = getTagColor(tag);
                    return (
                      <span
                        key={tag}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold tracking-wider cursor-pointer hover:-translate-y-0.5 transition-all shadow-sm"
                        style={{ backgroundColor: tc.bg, color: tc.color, border: `1px solid ${tc.border}` }}
                        onClick={() => { setActiveTag(tag); setSelectedIdea(null); }}
                      >
                        #{tag}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── Divider ── */}
            <div className="h-px w-full bg-slate-200 shrink-0" />

            {/* ── Body ── */}
            <div className="flex gap-8 px-8 py-8 overflow-y-auto custom-scrollbar flex-1 flex-col md:flex-row bg-white">
              {/* Main Content (Left) */}
              <div className="flex-1 space-y-8 min-w-0">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-500" />
                    Project Description
                  </h3>
                  <div className="markdown-content text-base leading-relaxed text-slate-700 pb-10">
                    <ReactMarkdown 
                      remarkPlugins={[remarkGfm]}
                      rehypePlugins={[rehypeHighlight]}
                      components={{ pre: PreBlock }}
                    >
                      {selectedIdea.content}
                    </ReactMarkdown>
                  </div>
                </div>
                
                {selectedIdea.use_cases && (
                  <div className="bg-linear-to-br from-indigo-50/50 via-violet-50/50 to-white p-6 rounded-[1.5rem] border border-indigo-100 shadow-inner">
                    <h3 className="text-xs font-black uppercase tracking-widest text-indigo-500 mb-4 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-violet-500" />
                      Features &amp; Use Cases
                    </h3>
                    <div className="text-[15px] text-slate-700 leading-relaxed font-medium whitespace-pre-wrap">
                      {selectedIdea.use_cases}
                    </div>
                  </div>
                )}
              </div>

              {/* Sidebar Properties (Right) */}
              <div className="w-full md:w-64 shrink-0 flex flex-col gap-6">
                {(currentUser?.id === selectedIdea.author_id || currentUser?.role === 'ADMIN') && (
                  <button
                    onClick={() => handleDeleteIdea(selectedIdea.id)}
                    className="w-full p-4 rounded-2xl border-2 border-dashed border-rose-200 text-rose-600 bg-rose-50/50 hover:bg-rose-50 transition-all flex items-center justify-center gap-2 text-sm font-bold"
                    title="Delete Idea"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Project Idea
                  </button>
                )}

                {selectedIdea.tech_stack && (
                  <div className="bg-slate-50 p-6 rounded-[1.5rem] border border-slate-200">
                    <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2">
                      <Zap className="w-4 h-4 text-amber-500" />
                      Tech Stack
                    </h3>
                    <div className="flex flex-col gap-2.5">
                      {selectedIdea.tech_stack.split(',').map((tech: string) => (
                        <span
                          key={tech.trim()}
                          className="px-4 py-2.5 rounded-xl text-sm font-bold bg-white text-slate-700 border border-slate-200 shadow-sm flex items-center gap-2"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-(--primary)" />
                          {tech.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ── Footer ── */}
            <div className="px-8 py-5 bg-slate-50 border-t border-slate-200 shrink-0 flex items-center justify-between">
              <button
                onClick={() => setReportModal({ isOpen: true, id: selectedIdea.id })}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
              >
                <Flag className="w-4 h-4" />
                Report
              </button>
              
              <div className="flex items-center gap-3">
                 <button
                    onClick={() => {
                        try {
                            // Dummy implementation - assuming a full app might have routing mapped to this ID
                            navigator.clipboard.writeText(window.location.href);
                            alert('Link copied to clipboard!');
                        } catch {}
                    }}
                    className="px-6 py-3 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-100 transition-all shadow-sm flex items-center gap-2"
                  >
                    <Share className="w-4 h-4" /> Share
                  </button>
                <button
                  onClick={() => setSelectedIdea(null)}
                  className="px-8 py-3 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-sm shadow-xl shadow-slate-900/20 hover:-translate-y-0.5 transition-all btn-press"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Report Modal */}
      {reportModal.isOpen && (
        <ReportModal 
          isOpen={reportModal.isOpen} 
          onClose={() => setReportModal({ ...reportModal, isOpen: false })}
          itemType="IDEA"
          itemId={reportModal.id}
        />
      )}
    </div>
  );
}
