'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { User, MessageCircle, ThumbsUp, ThumbsDown, Send, CheckCircle2, XCircle, ShieldAlert, Award, Tag, Clock, Calendar, AlertTriangle, Link as LinkIcon, BookOpen, BrainCircuit, X, Flag, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import BookmarkButton from '@/components/ui/BookmarkButton';
import ReportModal from '@/components/ui/ReportModal';

interface Answer {
  id: number;
  answer: string;
  created_at: string;
  teacher_status: 'NONE' | 'CORRECT' | 'INCORRECT';
  is_ai_generated: boolean;
  upvotes: number;
  author_id: number;
  author_name: string;
  author_avatar: string;
  author_role: string;
  reputation_points: number;
  is_verified: boolean;
}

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
  is_owner?: boolean;
}

interface DoubtCardProps {
  doubt: Doubt;
  currentUserRole: string;
  currentUserId?: number | null;
  onRefresh: () => void;
}

export default function DoubtCard({ doubt, currentUserRole, currentUserId, onRefresh }: DoubtCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [reportModal, setReportModal] = useState<{isOpen: boolean, type: 'DOUBT' | 'ANSWER', id: number}>({ isOpen: false, type: 'DOUBT', id: 0 });

  useEffect(() => {
    setMounted(true);
  }, []);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loadingAnswers, setLoadingAnswers] = useState(false);
  
  const [newAnswer, setNewAnswer] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);

  useEffect(() => {
    if (expanded) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [expanded]);

  // Parse tags if they come back as a string from JSON column
  let parsedTags: string[] = [];
  try {
    if (Array.isArray(doubt.tags)) parsedTags = doubt.tags;
    else if (typeof doubt.tags === 'string') parsedTags = JSON.parse(doubt.tags);
  } catch(e) { /* ignore */ }

  const fetchAnswers = async () => {
    setLoadingAnswers(true);
    try {
      const res = await fetch(`/api/space/doubts?doubtId=${doubt.id}`);
      if (res.ok) {
        const data = await res.json();
        setAnswers(data.answers || []);
      }
    } catch (error) {
      console.error('Failed to fetch answers', error);
    } finally {
      setLoadingAnswers(false);
    }
  };

  const handleDeleteDoubt = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this doubt?')) return;
    try {
      const res = await fetch(`/api/space/doubts/${doubt.id}`, { method: 'DELETE' });
      if (res.ok) {
        if (expanded) setExpanded(false);
        onRefresh();
      }
    } catch (error) {
      console.error('Failed to delete doubt', error);
    }
  };

  const handleToggleExpand = () => {
    if (!expanded && answers.length === 0) {
      fetchAnswers();
    }
    setExpanded(!expanded);
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnswer.trim()) return;

    setSubmittingAnswer(true);
    try {
      const res = await fetch('/api/space/answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doubtId: doubt.id, answer: newAnswer.trim() }),
      });

      if (res.ok) {
        setNewAnswer('');
        fetchAnswers();
        onRefresh();
      }
    } catch (error) {
      console.error('Failed to post answer', error);
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleVote = async (answerId: number, status: 'CORRECT' | 'INCORRECT') => {
    if (currentUserRole !== 'TEACHER' && currentUserRole !== 'ADMIN') return;

    try {
      const res = await fetch('/api/space/answers/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answerId, status }),
      });

      if (res.ok) {
        // Optimistically update the answer list and refresh after.
        setAnswers(prev => prev.map(a => a.id === answerId ? { ...a, teacher_status: status } : a));
        onRefresh();
      }
    } catch (error) {
      console.error('Failed to vote on answer', error);
    }
  };

  const handleVerify = async (answerId: number) => {
    try {
      const currentAnswer = answers.find(a => a.id === answerId);
      const isVerified = !currentAnswer?.is_verified;
      const res = await fetch(`/api/space/answers/${answerId}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_verified: isVerified }),
      });

      if (res.ok) {
        setAnswers(prev => prev.map(a => a.id === answerId ? { ...a, is_verified: isVerified } : a));
        onRefresh();
      }
    } catch (error) {
      console.error('Failed to verify answer', error);
    }
  };

  const isResolved = doubt.verified_answer_count > 0;

  return (
    <>
    <article className={`glass-card rounded-2xl p-4 sm:p-6 shadow-sm border transition-all duration-300 relative overflow-hidden group ${
      isResolved ? 'border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/10' : 'border-(--border-color) hover:shadow-md hover:border-(--primary)/30'
    }`}>
      {isResolved && (
        <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-emerald-400 to-teal-400 opacity-80" />
      )}
      
      {/* Target/Urgency Strip at the very top */}
      <div className="flex flex-wrap gap-2 mb-4 text-[10px] font-bold tracking-wide uppercase">
        <span className={`px-2 py-0.5 rounded-full border ${
          doubt.urgency === 'CRITICAL' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
          doubt.urgency === 'HIGH' ? 'bg-orange-500/10 text-orange-600 border-orange-500/20' :
          doubt.urgency === 'MEDIUM' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
          'bg-slate-500/10 text-slate-600 border-slate-500/20'
        } flex items-center gap-1`}>
          {doubt.urgency === 'CRITICAL' || doubt.urgency === 'HIGH' ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
          {doubt.urgency} Priority
        </span>

        {doubt.due_date && (
          <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 flex items-center gap-1">
            <Calendar className="w-3 h-3" /> Due: {new Date(doubt.due_date).toLocaleDateString()}
          </span>
        )}

        <span className="px-2 py-0.5 rounded-full bg-(--muted) text-(--fg) border border-(--border-color) flex items-center gap-1">
          <BookOpen className="w-3 h-3" /> {doubt.related_to}
        </span>
      </div>

      {/* Main Title & Subject */}
      <div className="mb-4">
        <h2 className="text-xl font-bold text-(--fg) leading-tight mb-2">{doubt.title || doubt.topic || 'Untitled Doubt'}</h2>
        
        <div className="flex flex-wrap items-center gap-2 text-xs text-(--muted-fg)">
          <span className="font-semibold text-(--primary) bg-(--primary)/10 px-2 py-0.5 rounded-md border border-(--primary)/20">
            {doubt.course_code}
          </span>
          {doubt.module && <><span>•</span><span>{doubt.module}</span></>}
          {doubt.topic && <><span>•</span><span>{doubt.topic}</span></>}
          <span>•</span>
          <span className={`${
            doubt.difficulty === 'ADVANCED' ? 'text-red-500' :
            doubt.difficulty === 'INTERMEDIATE' ? 'text-amber-500' : 'text-emerald-500'
          }`}>{doubt.difficulty}</span>
        </div>
      </div>

      {/* Author Info */}
      <div className="flex flex-col gap-3 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex gap-3 min-w-0 items-center bg-(--muted)/30 px-3 py-2 rounded-xl border border-(--border-color)">
            <div className="w-8 h-8 rounded-full bg-(--muted) border border-(--border-color) flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
               {doubt.author_avatar ? (
                  <img src={doubt.author_avatar} alt={doubt.author_name} className="w-full h-full object-cover" />
               ) : (
                  <User className="w-4 h-4 text-(--muted-fg)" />
               )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-medium text-sm text-(--fg) truncate max-w-full">{doubt.author_name}</h3>
                {(!doubt.is_anonymous || doubt.author_role !== 'STUDENT') && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold tracking-wide uppercase shrink-0 ${
                    doubt.author_role === 'TEACHER' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 
                    doubt.author_role === 'ADMIN' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                    'bg-(--primary)/10 text-(--primary) border border-(--primary)/20'
                  }`}>
                    {doubt.author_role}
                  </span>
                )}
                {(!doubt.is_anonymous && (doubt.author_reputation ?? 0) >= 50 && doubt.author_role === 'STUDENT') && (
                  <div className="flex items-center gap-1 px-1.5 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-600 rounded-full text-[9px] font-bold tracking-wide uppercase shadow-sm whitespace-nowrap shrink-0">
                    <Award className="w-3 h-3" />
                    <span>Top</span>
                  </div>
                )}
              </div>
              <p className="text-[10px] text-(--muted-fg) truncate">
                {new Date(doubt.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>
          {(doubt.is_owner || currentUserRole === 'ADMIN') && (
            <button
              onClick={handleDeleteDoubt}
              className="p-2 rounded-xl border border-red-500/20 text-red-500 bg-red-500/10 hover:bg-red-500/20 transition-all flex items-center justify-center shrink-0 z-10"
              title="Delete Doubt"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
        
        {doubt.verified_answer_count > 0 && (
          <div className="self-start flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 rounded-full text-xs font-bold shadow-sm whitespace-nowrap shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Verified Answer</span>
          </div>
        )}
      </div>

      {expanded && (
        <div className="slide-down">
          {/* Doubt Content */}
          <div className="mb-6 space-y-4">
            <div className="text-(--fg) text-sm whitespace-pre-wrap leading-relaxed markdown-content bg-(--card) border border-(--border-color) rounded-2xl p-4 shadow-sm">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {doubt.question}
              </ReactMarkdown>
            </div>

            {doubt.what_i_tried && (
              <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-4">
                <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wide mb-2 flex items-center gap-1">
                  <BrainCircuit className="w-3.5 h-3.5" /> What I've Tried
                </h4>
                <div className="text-sm text-(--fg) markdown-content">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {doubt.what_i_tried}
                  </ReactMarkdown>
                </div>
              </div>
            )}

            {doubt.image_url && (
              <div className="rounded-2xl overflow-hidden border border-(--border-color) max-h-80 bg-(--muted)/30 flex items-center justify-center">
                <img src={doubt.image_url} alt="Doubt attachment" className="max-w-full max-h-80 object-contain" />
              </div>
            )}
          </div>

          {/* Tags and Links */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex flex-wrap gap-2">
              {parsedTags.map((tag, i) => (
                <span key={i} className="flex items-center gap-1 px-2 py-1 bg-(--muted)/50 border border-(--border-color) rounded-md text-[10px] text-(--muted-fg) font-medium">
                  <Tag className="w-2.5 h-2.5" /> {tag}
                </span>
              ))}
            </div>

            {doubt.resource_link && (
              <a href={doubt.resource_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs text-(--primary) hover:underline font-medium px-3 py-1.5 bg-(--primary)/5 rounded-lg border border-(--primary)/10">
                <LinkIcon className="w-3.5 h-3.5" /> Reference Material
              </a>
            )}
          </div>
        </div>
      )}

      {/* Interaction Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-(--border-color)">
        <div className="flex items-center gap-3">
            <button
            onClick={handleToggleExpand}
            className={`flex items-center gap-2 text-sm font-medium transition-all duration-200 px-4 py-2 rounded-xl border shadow-sm ${
              expanded ? 'text-(--primary) bg-(--primary)/10 border-(--primary)/20' : 'text-white bg-blue-600 hover:bg-blue-700 border-transparent hover:shadow-md'
            }`}
          >
            <MessageCircle className="w-4 h-4" />
            {expanded ? 'Hide Details' : 'View / Answer Doubt'}
            {!expanded && <span className="ml-1 px-1.5 py-0.5 rounded-md bg-white/20 text-xs">{doubt.answer_count}</span>}
          </button>
          
          <BookmarkButton itemType="DOUBT" itemId={doubt.id} />
          
          {!doubt.is_owner && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setReportModal({ isOpen: true, type: 'DOUBT', id: doubt.id });
              }}
              className="p-2 text-(--muted-fg) hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-colors border border-transparent hover:border-red-500/20"
              title="Report Doubt"
              aria-label="Report Doubt"
            >
              <Flag className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="w-full sm:w-auto text-xs text-(--muted-fg) flex items-center gap-1.5 px-3 py-1.5 bg-(--muted)/30 rounded-lg border border-(--border-color)">
          <span className="font-semibold text-(--fg)">Hint:</span> Wants <span className="text-(--primary) font-medium">{doubt.expected_format.replace(/_/g, ' ')}</span> format
        </div>
      </div>
    </article>

      {/* Expanded Modal View */}
      {expanded && mounted && createPortal(
        <div className="fixed inset-0 z-100 flex items-center justify-center p-0 sm:p-4 md:p-6 bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-200" onClick={(e) => { if (e.target === e.currentTarget) handleToggleExpand(); }}>
          <div className="bg-(--bg) w-full max-w-6xl h-full sm:max-h-[90vh] md:max-h-[85vh] sm:rounded-2xl md:rounded-3xl overflow-y-auto md:overflow-hidden flex flex-col md:flex-row shadow-2xl relative animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200">
            
            {/* Left Column - Doubt Details */}
            <div className="flex-1 md:overflow-y-auto p-5 sm:p-6 md:p-8 border-b md:border-b-0 md:border-r border-(--border-color) bg-(--card)">
              {/* Mobile Close Header */}
              <div className="flex md:hidden justify-between items-center mb-6 pb-4 border-b border-(--border-color)">
                <h3 className="font-bold text-(--fg) flex items-center gap-2">Doubt Details</h3>
                <button onClick={handleToggleExpand} className="p-2 bg-(--muted)/50 hover:bg-(--muted) rounded-full text-(--muted-fg) hover:text-(--fg) transition-colors shadow-sm border border-(--border-color)">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Doubt Header info replicated for context */}
              <div className="mb-6">
                <div className="flex flex-wrap gap-2 mb-3 text-[10px] font-bold tracking-wide uppercase">
                  <span className={`px-2 py-0.5 rounded-full border ${
                    doubt.urgency === 'CRITICAL' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                    doubt.urgency === 'HIGH' ? 'bg-orange-500/10 text-orange-600 border-orange-500/20' :
                    doubt.urgency === 'MEDIUM' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                    'bg-slate-500/10 text-slate-600 border-slate-500/20'
                  } flex items-center gap-1`}>
                    {doubt.urgency === 'CRITICAL' || doubt.urgency === 'HIGH' ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                    {doubt.urgency} Priority
                  </span>
                  {doubt.due_date && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Due: {new Date(doubt.due_date).toLocaleDateString()}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-full bg-(--muted) text-(--fg) border border-(--border-color) flex items-center gap-1">
                    <BookOpen className="w-3 h-3" /> {doubt.related_to}
                  </span>
                </div>
                
                <h2 className="text-2xl sm:text-3xl font-bold text-(--fg) leading-tight mb-3">{doubt.title || doubt.topic || 'Untitled Doubt'}</h2>
                
                <div className="flex flex-wrap items-center gap-2 text-xs text-(--muted-fg) mb-6">
                  <span className="font-semibold text-(--primary) bg-(--primary)/10 px-2 py-0.5 rounded-md border border-(--primary)/20">
                    {doubt.course_code}
                  </span>
                  {doubt.module && <><span>•</span><span>{doubt.module}</span></>}
                  {doubt.topic && <><span>•</span><span>{doubt.topic}</span></>}
                  <span>•</span>
                  <span className={`${
                    doubt.difficulty === 'ADVANCED' ? 'text-red-500' :
                    doubt.difficulty === 'INTERMEDIATE' ? 'text-amber-500' : 'text-emerald-500'
                  }`}>{doubt.difficulty}</span>
                </div>
              </div>

              {/* Author Info */}
              <div className="flex items-start justify-between gap-4 mb-8 bg-(--muted)/20 p-4 rounded-2xl border border-(--border-color)">
                <div className="flex gap-3 min-w-0 items-center">
                  <div className="w-10 h-10 rounded-full bg-(--muted) border border-(--border-color) flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
                     {doubt.author_avatar ? (
                        <img src={doubt.author_avatar} alt={doubt.author_name} className="w-full h-full object-cover" />
                     ) : (
                        <User className="w-5 h-5 text-(--muted-fg)" />
                     )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-medium text-sm text-(--fg) truncate max-w-full">{doubt.author_name}</h3>
                      {(!doubt.is_anonymous || doubt.author_role !== 'STUDENT') && (
                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold tracking-wide uppercase shrink-0 ${
                          doubt.author_role === 'TEACHER' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 
                          doubt.author_role === 'ADMIN' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                          'bg-(--primary)/10 text-(--primary) border border-(--primary)/20'
                        }`}>
                          {doubt.author_role}
                        </span>
                      )}
                      {(!doubt.is_anonymous && (doubt.author_reputation ?? 0) >= 50 && doubt.author_role === 'STUDENT') && (
                        <div className="flex items-center gap-1 px-1.5 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-600 rounded-full text-[9px] font-bold tracking-wide uppercase shadow-sm whitespace-nowrap shrink-0">
                          <Award className="w-3 h-3" />
                          <span>Top</span>
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] text-(--muted-fg) truncate">
                      {new Date(doubt.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {doubt.verified_answer_count > 0 && (
                  <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 rounded-full text-xs font-bold shadow-sm whitespace-nowrap shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verified Answer</span>
                  </div>
                )}
                {(doubt.is_owner || currentUserRole === 'ADMIN') && (
                  <button
                    onClick={handleDeleteDoubt}
                    className="p-2 rounded-xl border border-red-500/20 text-red-500 bg-red-500/10 hover:bg-red-500/20 transition-all flex items-center justify-center shrink-0"
                    title="Delete Doubt"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Doubt Content */}
              <div className="space-y-6">
                <div className="text-(--fg) text-base whitespace-pre-wrap leading-relaxed markdown-content bg-(--bg) border border-(--border-color) rounded-2xl p-5 sm:p-6 shadow-sm">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {doubt.question}
                  </ReactMarkdown>
                </div>

                {doubt.what_i_tried && (
                  <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-5 sm:p-6">
                    <h4 className="text-sm font-bold text-amber-600 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                      <BrainCircuit className="w-4 h-4" /> What I've Tried
                    </h4>
                    <div className="text-base text-(--fg) markdown-content">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {doubt.what_i_tried}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}

                {doubt.image_url && (
                  <div className="rounded-2xl overflow-hidden border border-(--border-color) bg-(--muted)/30 flex items-center justify-center p-2">
                    <img src={doubt.image_url} alt="Doubt attachment" className="max-w-full rounded-xl object-contain" style={{ maxHeight: '500px' }} />
                  </div>
                )}
              </div>

              {/* Tags and Links */}
              <div className="flex flex-wrap items-center justify-between gap-4 mt-8 pt-6 border-t border-(--border-color)">
                <div className="flex flex-wrap gap-2">
                  {parsedTags.map((tag, i) => (
                    <span key={i} className="flex items-center gap-1.5 px-3 py-1.5 bg-(--muted)/50 border border-(--border-color) rounded-lg text-xs text-(--muted-fg) font-medium">
                      <Tag className="w-3 h-3" /> {tag}
                    </span>
                  ))}
                </div>

                {doubt.resource_link && (
                  <a href={doubt.resource_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-(--primary) hover:underline font-medium px-4 py-2 bg-(--primary)/5 rounded-xl border border-(--primary)/10 transition-colors hover:bg-(--primary)/10">
                    <LinkIcon className="w-4 h-4" /> Reference Material
                  </a>
                )}
              </div>
            </div>

            {/* Right Column - Answers Feed */}
            <div className="w-full md:w-[400px] lg:w-[480px] xl:w-[540px] flex flex-col bg-(--muted)/10 shrink-0 md:h-full relative">
              {/* Desktop Sticky Header */}
              <div className="p-4 sm:p-6 pb-3 sm:pb-4 border-b border-(--border-color) flex justify-between items-center bg-(--bg)/95 backdrop-blur-sm shrink-0 sticky top-0 z-20 shadow-sm">
                <h3 className="font-bold text-lg text-(--fg) flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-(--primary)" /> 
                  Answers ({doubt.answer_count})
                </h3>
                <button onClick={handleToggleExpand} className="hidden md:flex p-2 bg-(--muted)/50 hover:bg-(--muted) rounded-full text-(--muted-fg) hover:text-(--fg) transition-colors shadow-sm border border-(--border-color)" title="Close">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Answers List */}
              <div className="flex-1 md:overflow-y-auto p-4 sm:p-6 space-y-5">
                {loadingAnswers ? (
                  <div className="flex justify-center items-center h-32">
                    <div className="w-8 h-8 border-2 border-(--primary)/30 border-t-(--primary) rounded-full animate-spin" />
                  </div>
                ) : (
                  <>
                    {answers.map((answer) => (
                      <div 
                        key={answer.id} 
                        className={`p-4 sm:p-5 rounded-2xl border shadow-sm ${
                          answer.teacher_status === 'CORRECT' ? 'bg-emerald-500/5 border-emerald-500/20' :
                          answer.teacher_status === 'INCORRECT' ? 'bg-red-500/5 border-red-500/20' :
                          'bg-(--bg) border-(--border-color)'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3 mb-3">
                          {/* Answer Author */}
                          <div className="flex items-start gap-3 min-w-0">
                            <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 ${
                              answer.is_ai_generated ? 'bg-blue-600 shadow-sm text-white' : 'bg-(--card) border border-(--border-color) text-(--muted-fg)'
                            }`}>
                               {answer.is_ai_generated ? <ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5" /> : <User className="w-4 h-4 sm:w-5 sm:h-5" />}
                            </div>
                            <div className="min-w-0 flex flex-col justify-center h-9 sm:h-10">
                              <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                                <span className="font-medium text-sm sm:text-base text-(--fg) truncate max-w-full">
                                  {answer.is_ai_generated ? 'NoteFlow AI' : answer.author_name}
                                </span>
                                {answer.is_verified && (
                                    <span title="Verified by Author" className="shrink-0 flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-full border border-emerald-500/20 ml-1">
                                      <CheckCircle2 className="w-3 h-3" /> VERIFIED SOLUTION
                                    </span>
                                  )}
                                  {answer.teacher_status === 'CORRECT' && (
                                    <span title="Verified by Teacher" className="shrink-0 flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-full border border-emerald-500/20">
                                      <CheckCircle2 className="w-3 h-3" /> TEACHER VERIFIED
                                    </span>
                                  )}
                                {answer.teacher_status === 'INCORRECT' && (
                                  <span title="Marked incorrect by Teacher" className="shrink-0">
                                    <XCircle className="w-4 h-4 text-red-500" />
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-(--muted-fg) truncate">
                                {new Date(answer.created_at).toLocaleDateString()}
                              </div>
                            </div>
                          </div>

                          {/* Action Controls */}
                          <div className="flex flex-col sm:flex-row items-center gap-1.5 shrink-0">
                            {(currentUserRole === 'TEACHER' || currentUserRole === 'ADMIN') && (
                              <>
                                <button
                                  onClick={() => handleVote(answer.id, 'CORRECT')}
                                 className={`p-1.5 sm:p-2 rounded-lg border transition-all ${
                                   answer.teacher_status === 'CORRECT' 
                                     ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm' 
                                     : 'bg-(--card) border-(--border-color) text-(--muted-fg) hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200'
                                 }`}
                                 title="Mark as Correct"
                               >
                                 <ThumbsUp className="w-4 h-4" />
                               </button>
                               <button
                                 onClick={() => handleVote(answer.id, 'INCORRECT')}
                                 className={`p-1.5 sm:p-2 rounded-lg border transition-all ${
                                   answer.teacher_status === 'INCORRECT' 
                                     ? 'bg-red-500 text-white border-red-600 shadow-sm' 
                                     : 'bg-(--card) border-(--border-color) text-(--muted-fg) hover:bg-red-50 hover:text-red-600 hover:border-red-200'
                                 }`}
                                 title="Mark as Incorrect"
                               >
                                 <ThumbsDown className="w-4 h-4" />
                               </button>
                              </>
                            )}
                            {(doubt.is_owner || currentUserRole === 'ADMIN') && !answer.is_ai_generated && (
                               <button
                                 onClick={() => handleVerify(answer.id)}
                                 className={`p-1.5 sm:p-2 rounded-lg border transition-all ${
                                   answer.is_verified 
                                     ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm' 
                                     : 'bg-(--card) border-(--border-color) text-(--muted-fg) hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200'
                                 }`}
                                 title={answer.is_verified ? "Unmark as Verified" : "Mark as Verified Solution"}
                               >
                                 <CheckCircle2 className="w-4 h-4" />
                               </button>
                             )}
                            {answer.author_id !== currentUserId && (
                              <button
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setReportModal({ isOpen: true, type: 'ANSWER', id: answer.id });
                                }}
                                className="p-1.5 sm:p-2 rounded-lg border bg-(--card) border-(--border-color) text-(--muted-fg) hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-all"
                                title="Report Answer"
                              >
                                <Flag className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Answer Content */}
                        <div className="markdown-content text-sm sm:text-base mt-3 text-(--fg) leading-relaxed">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {answer.answer}
                          </ReactMarkdown>
                        </div>
                      </div>
                    ))}
                    
                    {answers.length === 0 && (
                      <div className="text-center p-8 text-sm text-(--muted-fg) bg-(--bg) rounded-2xl border-2 border-dashed border-(--border-color) flex flex-col items-center justify-center gap-3">
                        <MessageCircle className="w-8 h-8 text-(--muted-fg)/50" />
                        <p>No answers yet. Be the first to help out!</p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Sticky Add Answer Form */}
              <div className="p-4 sm:p-6 bg-(--bg) border-t border-(--border-color) shrink-0 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.05)] sticky bottom-0 z-20">
                <form onSubmit={handleSubmitAnswer} className="flex flex-col gap-3 relative">
                  <textarea
                    value={newAnswer}
                    onChange={(e) => setNewAnswer(e.target.value)}
                    placeholder="Write your answer... Markdown is supported!"
                    className="w-full bg-(--card) border border-(--border-color) rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-(--primary)/50 focus:ring-1 focus:ring-(--primary)/50 min-h-[100px] resize-y shadow-inner"
                    required
                  />
                  <button
                    type="submit"
                    disabled={submittingAnswer || !newAnswer.trim()}
                    className="w-full sm:w-auto self-end px-6 py-2.5 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50 disabled:grayscale transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    {submittingAnswer ? 'Posting...' : 'Post Answer'} <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {reportModal.isOpen && (
        <ReportModal 
          isOpen={reportModal.isOpen} 
          onClose={() => setReportModal({ ...reportModal, isOpen: false })}
          itemType={reportModal.type as 'DOUBT' | 'ANSWER'}
          itemId={reportModal.id}
        />
      )}
    </>
  );
}
