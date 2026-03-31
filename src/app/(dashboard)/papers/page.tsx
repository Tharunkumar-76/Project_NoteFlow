'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search, Filter, Calendar, User, BookOpen, Trash2, Download, HelpCircle, CheckCircle2, Bookmark, Check
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import BookmarkButton from '@/components/ui/BookmarkButton';
import FeatureDisabledState from '@/components/ui/FeatureDisabledState';

interface QuestionPaper {
  id: number;
  title: string;
  exam_type: string;
  year: number;
  file_url: string;
  has_solution: boolean;
  course_code: string;
  subject_name: string;
  uploader_name: string;
  uploaded_by: number;
  created_at: string;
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

export default function QuestionPapersPage() {
  const [papers, setPapers] = useState<QuestionPaper[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [featureEnabled, setFeatureEnabled] = useState(true);
  const router = useRouter();

  // Delete confirmation state
  const [deletePaper, setDeletePaper] = useState<QuestionPaper | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { showToast } = useToast();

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
           // Defaulting to true for papers for now
           if (settings.enable_hub === false) { 
              // setFeatureEnabled(false);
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

  const fetchPapers = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterDept) params.set('department', filterDept);
    if (filterSubject) params.set('courseCode', filterSubject);

    const res = await fetch(`/api/papers?${params}`);
    
    if (res.ok) {
        const data = await res.json();
        if (data.papers) setPapers(data.papers);
    } else {
        setPapers([]);
    }
    setLoading(false);
  }, [filterDept, filterSubject]);

  useEffect(() => {
    fetchPapers();
  }, [fetchPapers]);

  const departments = [...new Set(subjects.map((s) => s.department))];

  const filteredPapers = papers.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.course_code.toLowerCase().includes(search.toLowerCase()) ||
    p.subject_name.toLowerCase().includes(search.toLowerCase()) ||
    p.year.toString().includes(search)
  );

  const canManage = (paper: QuestionPaper) =>
    currentUser && (paper.uploaded_by === currentUser.id || currentUser.role === 'ADMIN');

  const handleDelete = async () => {
    if (!deletePaper) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/papers/${deletePaper.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        showToast('success', 'Paper deleted', `"${deletePaper.title}" has been removed.`);
        setPapers((prev) => prev.filter((p) => p.id !== deletePaper.id));
        setDeletePaper(null);
      } else {
        showToast('error', 'Delete failed', data.error || 'Something went wrong.');
      }
    } catch {
      showToast('error', 'Delete failed', 'Network error. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const getExamTypeLabel = (type: string) => {
    switch(type) {
      case 'MID_TERM': return 'Mid Term';
      case 'END_SEMESTER': return 'End Semester';
      case 'UNIT_TEST': return 'Unit Test';
      case 'ASSIGNMENT': return 'Assignment';
      case 'PRACTICE': return 'Practice/Mock';
      default: return type;
    }
  };

  if (!featureEnabled) return <FeatureDisabledState featureName="Question Papers" />;

  return (
    <div className="fade-in max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
      {/* Header */}
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row gap-3 sm:gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-(--primary)/10 border border-(--primary)/20 text-(--primary) flex items-center justify-center shadow-sm shrink-0">
            <HelpCircle className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-(--fg)">Question Papers</h1>
            <p className="text-(--muted-fg) text-[15px] font-medium mt-1">Access past exams, mid-terms, and practice materials</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-2.5 sm:p-3 md:p-4 mb-6 sm:mb-8 transform-none! shadow-sm border border-(--border-color)">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-(--muted-fg) group-focus-within:text-(--primary) transition-colors" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, course code, year..."
              style={{ paddingLeft: '2.75rem', paddingRight: '1rem' }}
              className="w-full py-2.5 sm:py-3.5 rounded-xl bg-(--muted)/50 border border-(--border-color) focus:border-(--primary) focus:ring-4 focus:ring-(--primary)/15 outline-none transition-all text-sm sm:text-[15px] shadow-inner text-(--fg) placeholder:text-(--muted-fg) font-medium"
            />
          </div>
          <div className="grid grid-cols-2 sm:flex gap-2 sm:gap-3 w-full lg:w-auto">
            <div className="relative group col-span-1 w-full sm:w-[200px]">
              <Filter className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-(--muted-fg) group-focus-within:text-(--primary) transition-colors" />
              <select
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
                className="w-full py-2.5 sm:py-3.5 pl-8 sm:pl-10 pr-2 sm:pr-4 rounded-xl bg-(--muted)/50 border border-(--border-color) focus:border-(--primary) focus:ring-4 focus:ring-(--primary)/15 outline-none transition-all text-xs sm:text-[15px] appearance-none cursor-pointer shadow-inner text-(--fg) font-medium truncate"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="relative group col-span-1 w-full sm:w-[200px]">
              <BookOpen className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-(--muted-fg) group-focus-within:text-(--primary) transition-colors" />
              <select
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value)}
                className="w-full py-2.5 sm:py-3.5 pl-8 sm:pl-10 pr-2 sm:pr-4 rounded-xl bg-(--muted)/50 border border-(--border-color) focus:border-(--primary) focus:ring-4 focus:ring-(--primary)/15 outline-none transition-all text-xs sm:text-[15px] appearance-none cursor-pointer shadow-inner text-(--fg) font-medium truncate"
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

      {/* Papers Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
           {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="glass-card p-5 transform-none! border border-(--border-color) shadow-sm">
              <div className="skeleton-pulse h-5 w-3/4 mb-3" />
              <div className="skeleton-pulse h-4 w-1/2 mb-4" />
              <div className="skeleton-pulse h-8 w-full mb-4 rounded-lg" />
              <div className="skeleton-pulse h-3 w-2/3 mt-4" />
            </div>
          ))}
        </div>
      ) : filteredPapers.length === 0 ? (
        <div className="text-center py-20 glass-card mx-auto max-w-2xl border border-(--border-color) shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-(--muted)/50 border border-(--border-color) flex items-center justify-center mx-auto mb-6">
              <HelpCircle className="w-8 h-8 text-(--muted-fg) opacity-50" />
          </div>
          <h3 className="text-xl font-bold tracking-tight text-(--fg) mb-2">No question papers found</h3>
          <p className="text-(--muted-fg) text-[15px] font-medium max-w-md mx-auto">
            {papers.length === 0
              ? 'No past papers have been uploaded yet. Check back later!'
              : 'Try adjusting your search or filters to find what you are looking for.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredPapers.map((paper, i) => (
            <div
              key={paper.id}
              onClick={() => router.push(`/papers/${paper.id}`)}
              className={`glass-card p-4 sm:p-6 group cursor-pointer slide-up flex flex-col h-full stagger-${(i % 4) + 1} border border-(--border-color) hover:border-(--primary)/50 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 relative bg-linear-to-b from-transparent to-(--muted)/10`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-(--primary)/10 flex items-center justify-center border border-(--primary)/20 shadow-sm">
                    <HelpCircle className="w-5 h-5 text-(--primary)" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-black uppercase tracking-widest text-(--primary)">
                      {paper.course_code}
                    </span>
                    <span className="text-[10px] font-bold text-(--muted-fg) uppercase mt-0.5">
                        {paper.year}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    {/* Delete button — only for owner/admin */}
                    {canManage(paper) && (
                        <button
                            onClick={(e) => { e.stopPropagation(); setDeletePaper(paper); }}
                            title="Delete paper"
                            className="p-2 rounded-lg hover:bg-red-500/10 transition-colors opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                        >
                            <Trash2 className="w-4 h-4 text-red-500" />
                        </button>
                    )}
                    <button
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            window.open(paper.file_url, '_blank', 'noopener,noreferrer');
                        }}
                        title="Download"
                        className="p-2.5 rounded-xl bg-(--muted)/50 hover:bg-(--muted) transition-colors text-(--fg) shadow-sm"
                    >
                        <Download className="w-4 h-4" />
                    </button>
                </div>
              </div>

              <h3 className="font-bold text-[16px] leading-tight text-(--fg) group-hover:text-(--primary) transition-colors line-clamp-2 mb-1" title={paper.title}>
                  {paper.title}
              </h3>
              <p className="text-[13px] font-medium text-(--muted-fg) line-clamp-1 mb-4 flex-1">
                  {paper.subject_name}
              </p>

              <div className="flex flex-wrap gap-2 mb-5">
                  <span className="inline-flex items-center px-2.5 py-1 rounded bg-(--muted)/50 border border-(--border-color) text-[11px] font-bold text-(--fg) shadow-sm">
                      {getExamTypeLabel(paper.exam_type)}
                  </span>
                  {paper.has_solution && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold shadow-sm">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Solutions
                      </span>
                  )}
              </div>

              <div className="flex items-center justify-between text-[12px] font-medium text-(--muted-fg) pt-4 border-t border-(--border-color)">
                  <div className="flex items-center gap-1.5 text-(--primary) font-bold">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span className="uppercase tracking-wider">COURSE {paper.course_code}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatRelativeTime(paper.created_at)}</span>
                  </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
