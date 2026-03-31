'use client';

import { useState, useEffect } from 'react';
import { Users, Plus, Filter, Search, BarChart3 } from 'lucide-react';
import DoubtCard from '@/components/space/DoubtCard';
import PostDoubtModal from '@/components/space/PostDoubtModal';
import PollCard from '@/components/space/PollCard';
import CreatePollModal from '@/components/space/CreatePollModal';
import SkeletonCard from '@/components/space/SkeletonCard';

interface Doubt {
  id: number;
  title: string;
  question: string;
  module: string;
  topic: string;
  difficulty: string;
  tags?: string[] | string | null;
  urgency: string;
  related_to: string;
  due_date?: string | null;
  what_i_tried?: string | null;
  expected_format: string;
  resource_link?: string | null;
  image_url?: string | null;
  is_anonymous: boolean;
  target_faculty_id?: number | null;
  created_at: string;
  author_name: string;
  author_avatar: string;
  author_role: string;
  subject_name: string;
  course_code: string;
  answer_count: number;
  verified_answer_count: number;
  author_reputation?: number;
}

interface Subject {
  id: number;
  course_code: string;
  name: string;
}

export default function SpacePage() {
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [polls, setPolls] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string>('STUDENT');
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  
  const [filterSubject, setFilterSubject] = useState<string>('');
  const [sort, setSort] = useState<string>('recent');
  const [feedType, setFeedType] = useState<'ALL' | 'DOUBTS' | 'POLLS'>('ALL');
  
  const [doubtModalOpen, setDoubtModalOpen] = useState(false);
  const [pollModalOpen, setPollModalOpen] = useState(false);

  const fetchDoubts = async () => {
    try {
      let url = `/api/space/doubts?sort=${sort}`;
      if (filterSubject) url += `&courseCode=${encodeURIComponent(filterSubject)}`;
      
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setDoubts(data.doubts || []);
      }
    } catch (error) {
      console.error('Failed to fetch public doubts', error);
    }
  };

  const fetchPolls = async () => {
    try {
      let url = '/api/polls?';
      if (filterSubject) url += `courseCode=${encodeURIComponent(filterSubject)}`;
      
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setPolls(data.polls || []);
      }
    } catch (error) {
      console.error('Failed to fetch polls', error);
    }
  };

  const fetchAll = async () => {
    setLoading(true);
    await Promise.all([fetchDoubts(), fetchPolls()]);
    setLoading(false);
  };

  const fetchSubjectsAndUser = async () => {
    try {
      const [subsRes, userRes] = await Promise.all([
        fetch('/api/subjects'),
        fetch('/api/auth/me') 
      ]);
      
      if (subsRes.ok) {
        const data = await subsRes.json();
        setSubjects(data.subjects || []);
      }
      
      if (userRes.ok) {
        const data = await userRes.json();
        if (data.user) {
          setUserRole(data.user.role);
          setCurrentUserId(data.user.id);
        }
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchSubjectsAndUser();
  }, []);

  useEffect(() => {
    fetchAll();
  }, [filterSubject, sort]);

  // Build a combined feed sorted by created_at
  const buildFeed = () => {
    const items: { type: 'doubt' | 'poll'; data: any; created_at: string }[] = [];
    
    if (feedType !== 'POLLS') {
      doubts.forEach(d => items.push({ type: 'doubt', data: d, created_at: d.created_at }));
    }
    if (feedType !== 'DOUBTS') {
      polls.forEach(p => items.push({ type: 'poll', data: p, created_at: p.created_at }));
    }
    
    items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return items;
  };

  const feed = buildFeed();

  return (
    <>
      <div className="space-y-8 fade-in pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 slide-up">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-(--primary)/10 text-(--primary) text-xs font-bold tracking-wide uppercase mb-2">
            <Users className="w-3.5 h-3.5" />
            Community Driven
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-(--fg)">
            Space <span className="text-(--muted-fg) font-light">| Community</span>
          </h1>
          <p className="text-(--muted-fg) max-w-xl text-sm md:text-base leading-relaxed">
            Post your questions, create polls, and engage with the community. Let's learn together.
          </p>
        </div>
        
        <div className="grid grid-cols-2 sm:flex lg:items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <button
            onClick={() => setPollModalOpen(true)}
            className="col-span-1 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-5 py-2.5 sm:py-3 rounded-2xl glass-card border border-(--border-color) text-(--fg) font-semibold hover:border-(--primary)/30 hover:text-(--primary) transition-all text-xs sm:text-sm whitespace-nowrap w-full sm:w-auto"
          >
            <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Create Poll</span>
          </button>
          <button
            onClick={() => setDoubtModalOpen(true)}
            className="col-span-1 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-6 py-2.5 sm:py-3 rounded-2xl bg-(--primary) text-white font-semibold shadow-lg shadow-(--primary)/20 hover:shadow-xl hover:shadow-(--primary)/30 hover:scale-[1.02] active:scale-95 transition-all text-xs sm:text-sm whitespace-nowrap w-full sm:w-auto"
          >
            <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="hidden sm:inline">Ask the Community</span>
            <span className="sm:hidden">Ask Question</span>
          </button>
        </div>
      </div>

      {/* Filters & Controls */}
      <div className="flex flex-col sm:flex-row gap-4 slide-up" style={{ animationDelay: '100ms' }}>
        <div className="glass-card px-4 py-2.5 rounded-2xl border border-(--border-color) flex-1 sm:max-w-md flex items-center gap-3 shadow-sm">
          <Search className="w-5 h-5 text-(--muted-fg)" />
          <input 
            type="text" 
            placeholder="Search doubts..." 
            className="bg-transparent border-none outline-none w-full text-sm text-(--fg) placeholder:text-(--muted-fg)"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full">
          {/* Feed type pills */}
          <div className="flex w-full sm:w-auto bg-(--muted)/50 rounded-xl p-0.5 border border-(--border-color)">
            {(['ALL', 'DOUBTS', 'POLLS'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFeedType(type)}
                className={`flex-1 sm:flex-none px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  feedType === type
                    ? 'bg-(--card) text-(--fg) shadow-sm'
                    : 'text-(--muted-fg) hover:text-(--fg)'
                }`}
              >
                {type === 'ALL' ? 'All' : type === 'DOUBTS' ? 'Doubts' : 'Polls'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:gap-3">
            <div className="col-span-1 glass-card w-full px-2 sm:px-3 py-2 sm:py-2.5 rounded-2xl border border-(--border-color) flex items-center justify-center sm:justify-start gap-1 sm:gap-2 shadow-sm shrink-0">
              <Filter className="hidden sm:block w-3.5 h-3.5 sm:w-4 sm:h-4 text-(--muted-fg)" />
              <select
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value)}
                className="bg-transparent border-none outline-none text-[11px] sm:text-sm font-medium text-(--fg) cursor-pointer truncate max-w-full text-center sm:text-left"
              >
                <option value="">All Subjects</option>
                {Array.from(new Map(subjects.map(s => [s.course_code, s])).values()).map(s => (
                  <option key={s.course_code} value={s.course_code}>{s.course_code}</option>
                ))}
              </select>
            </div>

            <div className="col-span-1 glass-card w-full px-2 sm:px-3 py-2 sm:py-2.5 rounded-2xl border border-(--border-color) flex items-center justify-center sm:justify-start gap-1 sm:gap-2 shadow-sm shrink-0">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="bg-transparent border-none outline-none text-[11px] sm:text-sm font-medium text-(--fg) cursor-pointer truncate max-w-full text-center sm:text-left"
              >
                <option value="recent">Newest First</option>
                <option value="most_answered">Most Answered</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Feed */}
      <div className="space-y-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-2 gap-6">
            {[...Array(6)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : feed.length === 0 ? (
          <div className="glass-card border border-dashed border-(--primary)/20 rounded-3xl p-12 text-center slide-up flex flex-col items-center max-w-2xl mx-auto shadow-sm">
            <div className="w-20 h-20 bg-(--primary)/5 rounded-full flex items-center justify-center mb-6">
              <Users className="w-10 h-10 text-(--primary)/60" />
            </div>
            <h3 className="text-xl font-bold text-(--fg) mb-2">No activity yet</h3>
            <p className="text-(--muted-fg) mb-8 max-w-md mx-auto leading-relaxed">
              Looks like the space is quiet. Be the first to start a discussion or create a poll!
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDoubtModalOpen(true)}
                className="px-6 py-2.5 rounded-xl bg-(--primary)/10 text-(--primary) font-semibold hover:bg-(--primary) hover:text-white transition-all shadow-sm"
              >
                Ask a Question
              </button>
              <button
                onClick={() => setPollModalOpen(true)}
                className="px-6 py-2.5 rounded-xl bg-violet-500/10 text-violet-500 font-semibold hover:bg-violet-500 hover:text-white transition-all shadow-sm"
              >
                Create a Poll
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-2 gap-6">
            {feed.map((item, i) => (
              <div key={`${item.type}-${item.data.id}`} className="slide-up" style={{ animationDelay: `${(i % 5) * 100}ms` }}>
                {item.type === 'doubt' ? (
                  <DoubtCard doubt={item.data} currentUserRole={userRole} currentUserId={currentUserId} onRefresh={fetchAll} />
                ) : (
                  <PollCard poll={item.data} onRefresh={fetchAll} currentUserRole={userRole} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      </div>

      <PostDoubtModal
        isOpen={doubtModalOpen}
        onClose={() => setDoubtModalOpen(false)}
        subjects={subjects}
        onSuccess={fetchAll}
      />

      <CreatePollModal
        isOpen={pollModalOpen}
        onClose={() => setPollModalOpen(false)}
        subjects={subjects}
        onSuccess={fetchAll}
      />
    </>
  );
}
