'use client';

import { useState, useEffect, useRef, use } from 'react';
import { useRouter, notFound } from 'next/navigation';
import {
  ArrowLeft,
  Bot,
  Send,
  User,
  Sparkles,
  FileText,
  Download,
  Bookmark,
  Share2,
  ThumbsUp,
  BrainCircuit,
  FileSearch,
  BookOpenCheck,
  BookOpen,
  Play,
  ListVideo,
  ExternalLink,
  Flag,
  Copy,
  Clock,
  Calendar,
  Star,
  AlertCircle,
  X
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { formatRelativeTime } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import { Panel, Group, Separator } from 'react-resizable-panels';
import BookmarkButton from '@/components/ui/BookmarkButton';
import CommentSection from '@/components/ui/CommentSection';
import MarkLearnedButton from '@/components/ui/MarkLearnedButton';
import AnnotationsPanel from '@/components/ui/AnnotationsPanel';
import ReportModal from '@/components/ui/ReportModal';
import PdfViewer from '@/components/ui/PdfViewer';

interface Note {
  id: number;
  title: string;
  description?: string;
  file_url: string;
  page_count: number;
  created_at: string;
  course_code: string;
  subject_name: string;
  uploader_name: string;
  uploaded_by: number;
  subject_id: number;
  unit?: number;
  topics_covered?: string;
  exam_weightage?: string;
  view_count: number;
  download_count: number;
  bookmark_count: number;
  average_rating: number;
  rating_count: number;
  user_rating?: number;
}

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  sources?: { content: string; similarity: number }[];
  loading?: boolean;
}

interface AttachedVideo {
  id: number;
  title: string;
  youtube_id: string;
  video_type: 'SINGLE' | 'PLAYLIST';
  thumbnail_url?: string;
}

export default function NoteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = use(params);
  const router = useRouter();
  const { showToast } = useToast();
  
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);

  // Doubt Solver State
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [asking, setAsking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [attachedVideos, setAttachedVideos] = useState<AttachedVideo[]>([]);
  const [isDesktop, setIsDesktop] = useState(true);
  const [ratingLoading, setRatingLoading] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // ─── Quick Notes State ───
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [quickNoteContent, setQuickNoteContent] = useState('');
  const [quickNotes, setQuickNotes] = useState<any[]>([]);
  const [savingNote, setSavingNote] = useState(false);

  const fetchQuickNotes = async () => {
    try {
      const res = await fetch('/api/quick-notes');
      if (res.ok) {
        const data = await res.json();
        setQuickNotes(data.notes || []);
      }
    } catch (e) {
      console.error('Failed to load quick notes', e);
    }
  };

  useEffect(() => {
    fetchQuickNotes();
  }, []);

  const handleSaveQuickNote = async () => {
    if (!quickNoteContent.trim() || savingNote) return;
    setSavingNote(true);
    
    try {
      const res = await fetch('/api/quick-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: `### Note on: ${note?.title || 'Unknown Document'}

${quickNoteContent}`,
          color: '#dbeafe',
          pinned: false,
        }),
      });
      if (res.ok) {
        await fetchQuickNotes();
        setShowNoteModal(false);
        setQuickNoteContent('');
        showToast('success', 'Note saved', 'Your quick note has been saved to your account.');
      } else {
        showToast('error', 'Save failed', 'Could not save note. Try again.');
      }
    } catch {
      showToast('error', 'Error', 'Something went wrong.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleOpenNoteModal = () => {
    setShowNoteModal(true);
  };

  const handleRate = async (star: number) => {
    if (!note) return;
    try {
      setRatingLoading(true);
      const res = await fetch(`/api/notes/${note.id}/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: star })
      });
      if (res.ok) {
        const data = await res.json();
        setNote({ ...note, average_rating: data.rating, rating_count: data.count, user_rating: star });
        showToast('success', 'Rating submitted', 'Thank you for your feedback!');
      } else {
        throw new Error('Failed to rate');
      }
    } catch (e) {
      showToast('error', 'Error', 'Failed to submit rating');
    } finally {
      setRatingLoading(false);
    }
  };

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchNote = async () => {
      try {
        const res = await fetch(`/api/notes/${unwrappedParams.id}`);
        const data = await res.json();
        if (!cancelled && data.note) {
          setNote(data.note);
          
          // PHASE 3: Log Analytics Activity
          fetch('/api/activity/log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ actionType: 'VIEW_NOTE', itemId: parseInt(unwrappedParams.id, 10), durationSeconds: 60 })
          }).catch(() => {}); // silent fail for analytics

          // Fetch chat history for this note
          fetch(`/api/doubts/history?subjectId=${data.note.subject_id}&noteId=${data.note.id}`)
            .then(histRes => histRes.json())
            .then(histData => {
              if (!cancelled && histData.messages) {
                setMessages(histData.messages);
              }
            }).catch(console.error);

          // Fetch attached videos for this note
          fetch(`/api/videos?noteId=${data.note.id}`)
            .then(vidRes => vidRes.json())
            .then(vidData => {
              if (!cancelled && vidData.videos) {
                setAttachedVideos(vidData.videos);
              }
            }).catch(console.error);
        }
      } catch (err) {
        console.error(err);
        showToast('error', 'Failed to load note', 'Could not load the requested note.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchNote();
    return () => { cancelled = true; };
  }, [unwrappedParams.id, showToast]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleComingSoon = (feature: string) => {
    showToast('info', 'Coming Soon', `${feature} will be available in a future update!`);
  };

  const handleShare = async () => {
    if (!note) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: note.title,
          text: `Check out this note on NoteFlow: ${note.title}`,
          url: url,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        showToast('success', 'Link Copied', 'Note link copied to clipboard!');
      } catch (err) {
        showToast('error', 'Failed to copy', 'Could not copy link to clipboard');
      }
    }
  };

  const handleSend = async () => {
    if (!input.trim() || !note || asking) return;

    const question = input.trim();
    setInput('');

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: question,
    };

    const aiMsg: Message = {
      id: (Date.now() + 1).toString(),
      role: 'ai',
      content: '',
      loading: true,
    };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setAsking(true);

    try {
      const res = await fetch('/api/doubts/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          subjectId: note.subject_id,
          courseCode: note.course_code,
          noteId: note.id,
        }),
      });

      const data = await res.json();

      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsg.id
            ? {
                ...m,
                content: data.answer || data.error || 'Failed to get answer',
                sources: data.sources,
                loading: false,
              }
            : m
        )
      );
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsg.id
            ? { ...m, content: 'Something went wrong. Please try again.', loading: false }
            : m
        )
      );
    } finally {
      setAsking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="w-12 h-12 border-4 border-(--primary) border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!note) {
    notFound();
    return null;
  }

  return (
    <div className="fade-in flex flex-col min-h-[calc(100vh-120px)] md:min-h-[calc(100vh-80px)] -mx-4 sm:mx-0 overflow-x-hidden">
      
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-6 px-4 sm:px-0 shrink-0">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <button 
              onClick={() => router.push('/notes')}
              className="p-1.5 hover:bg-(--muted) rounded-lg transition-colors mr-1"
            >
              <ArrowLeft className="w-5 h-5 text-(--muted-fg)" />
            </button>
            <span className="text-xs font-bold text-white bg-(--primary) px-2 py-0.5 rounded-md shadow-sm uppercase tracking-wider">
              {note.course_code}
            </span>
            <span className="text-xs font-medium text-(--primary) bg-(--primary)/10 px-2 py-0.5 rounded-md">
              {note.subject_name}
            </span>
            {note.unit && (
              <span className="text-xs font-medium text-(--muted-fg) border border-(--border-color) px-2 py-0.5 rounded-md">
                Unit {note.unit}
              </span>
            )}
          </div>
          
          <h1 className="text-3xl font-bold tracking-tight mb-3 pl-10 sm:pl-0 leading-tight">
            {note.title === note.title.toUpperCase() ? note.title.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : note.title}
          </h1>
          
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-(--muted-fg) pl-10 sm:pl-0">
            <span className="flex items-center gap-1.5">
              <User className="w-4 h-4" /> Uploaded by <span className="font-medium text-(--fg)">{note.uploader_name}</span>
            </span>
            <span className="hidden sm:inline text-(--border-color)">•</span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" /> {formatRelativeTime(note.created_at)}
            </span>
            <span className="hidden sm:inline text-(--border-color)">•</span>
            <span className="flex items-center gap-1.5" title="Views">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>
              {note.view_count || 0}
            </span>
            <span className="hidden sm:inline text-(--border-color)">•</span>
            <span className="flex items-center gap-1.5" title="Bookmarks">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>
              {note.bookmark_count || 0}
            </span>
            {note.average_rating > 0 && (
              <>
                <span className="hidden sm:inline text-(--border-color)">•</span>
                <span className="flex items-center gap-1 text-amber-500 font-medium">
                  <Star className="w-4 h-4 fill-amber-500" /> {note.average_rating.toFixed(1)} <span className="text-(--muted-fg) font-normal">({note.rating_count})</span>
                </span>
              </>
            )}
            {!note.average_rating && (
              <>
                <span className="hidden sm:inline text-(--border-color)">•</span>
                <span className="text-xs font-semibold text-amber-600 bg-amber-500/10 px-1.5 py-0.5 rounded">New</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2 pl-10 sm:pl-0 pt-2 sm:pt-0">
          {note.subject_id && (
            <MarkLearnedButton 
              subjectId={note.subject_id} 
              topicName={note.title} 
              className="py-2.5 px-4" 
            />
          )}
          <a
            href={note.file_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={async () => {
               try { await fetch(`/api/notes/${note.id}/track`, { method: 'POST', body: JSON.stringify({ action: 'view' }) }); } catch(e) {}
            }}
            className="px-4 py-2.5 rounded-xl bg-(--primary) text-white text-sm font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity shadow-sm"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Open PDF</span>
          </a>
          
          <button 
            onClick={async () => {
               try { await fetch(`/api/notes/${note.id}/track`, { method: 'POST', body: JSON.stringify({ action: 'download' }) }); } catch(e) {}
               window.open(note.file_url, '_blank', 'noopener,noreferrer');
            }}
            className="p-2.5 rounded-xl bg-(--card) hover:bg-(--muted) transition-colors border border-(--border-color) shadow-sm"
            title="Download PDF"
          >
            <Download className="w-4 h-4 text-(--fg)" />
          </button>
          
          <div className="p-1 rounded-xl bg-(--card) border border-(--border-color) shadow-sm flex items-center">
            <div className="px-2" title="Save to Bookmarks">
              <BookmarkButton itemType="NOTE" itemId={note.id} size="md" />
            </div>
          </div>
          
          <button 
            onClick={() => handleShare()}
            className="p-2.5 rounded-xl bg-(--card) hover:bg-(--muted) transition-colors border border-(--border-color) shadow-sm"
            title="Share"
          >
            <Share2 className="w-4 h-4 text-(--fg)" />
          </button>
          
          <button 
            onClick={() => setIsReportModalOpen(true)}
            className="p-2.5 rounded-xl bg-(--card) hover:bg-red-500/10 transition-colors border border-(--border-color) shadow-sm group"
            title="Report Issue"
          >
            <Flag className="w-4 h-4 text-(--muted-fg) group-hover:text-red-500 transition-colors" />
          </button>
        </div>
      </div>

      {/* Main Content Area: Split View */}
      <Group 
        orientation={isDesktop ? 'horizontal' : 'vertical'}
        id="note-detail-panels"
        className="flex-1 min-h-[1200px] lg:min-h-0 px-4 sm:px-0 mb-4 items-stretch w-full"
      >
        <Panel defaultSize={65} minSize={30}>
          <div className="h-full flex flex-col gap-6 overflow-y-auto lg:pr-2 pb-2 custom-scrollbar">
            {/* Syllabus Mapping Block */}
            {(note.unit || note.topics_covered || note.exam_weightage) && (
              <div className="w-full shrink-0">
                <div className="relative overflow-hidden bg-white p-6 rounded-2xl shadow-sm border border-blue-100/80 group hover:shadow-md transition-all duration-300">
                  {/* Subtle Background Accent */}
                  <div className="absolute top-0 right-0 -mt-16 -mr-16 w-64 h-64 bg-blue-50 rounded-full blur-3xl opacity-60 pointer-events-none group-hover:scale-110 transition-transform duration-700"></div>
                  
                  <div className="relative z-10 flex items-center gap-3 mb-6 pb-4 border-b border-blue-50/80">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-sm">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-gray-900 leading-tight">Syllabus Mapping</h3>
                      <p className="text-[11px] font-medium text-blue-500/80 mt-0.5 uppercase tracking-wider">Course Curriculum</p>
                    </div>
                  </div>

                  <div className="relative z-10 flex flex-col gap-6">
                    <div className="flex flex-col sm:flex-row gap-8 sm:gap-12">
                      {note.unit && (
                        <div className="flex flex-col gap-1.5 min-w-16">
                          <span className="text-[10px] font-bold text-blue-500/80 tracking-widest uppercase flex items-center gap-1.5">
                            <span className="w-1 h-1 rounded-full bg-blue-500/60"></span>
                            Unit
                          </span>
                          <span className="text-2xl font-black text-blue-600 drop-shadow-sm">{note.unit}</span>
                        </div>
                      )}
                      
                      {note.exam_weightage && (
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-blue-500/80 tracking-widest uppercase flex items-center gap-1.5">
                            <span className="w-1 h-1 rounded-full bg-blue-500/60"></span>
                            Exam Weightage
                          </span>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/50 text-sm font-bold shadow-sm inline-flex items-center">
                              {note.exam_weightage}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {note.topics_covered && (
                      <div className="flex flex-col gap-3 mt-2">
                        <span className="text-[10px] font-bold text-blue-500/80 tracking-widest uppercase flex items-center gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-blue-500/60"></span>
                          Key Topics Covered
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {note.topics_covered.split(',').map((topic, index) => (
                            <span 
                              key={index} 
                              className="inline-flex items-center px-3.5 py-1.5 rounded-full text-[13px] font-semibold bg-white text-gray-700 border border-gray-200 shadow-xs hover:border-blue-300 hover:text-blue-700 hover:bg-blue-50/50 transition-all duration-300 hover:shadow-sm hover:-translate-y-0.5 cursor-default group/bubble"
                            >
                              <div className="w-1.5 h-1.5 rounded-full bg-gray-300 mr-2 group-hover/bubble:bg-blue-500 transition-colors"></div>
                              {topic.trim()}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}        

            {/* Left: Document Viewer */}
            <div className="w-full flex-1 min-h-[500px] lg:min-h-[400px] glass-card transform-none! rounded-2xl shadow-xl border border-(--border-color) flex flex-col relative shrink-0">
          <div className="px-4 py-3 border-b border-(--border-color) bg-(--card)/50 backdrop-blur-md flex items-center justify-between shrink-0 rounded-t-2xl">
             <div className="flex items-center gap-2">
                <FileSearch className="w-4 h-4 text-(--muted-fg)" />
                <span className="text-sm font-medium text-(--fg)">Document Viewer</span>
             </div>
             <span className="text-xs text-(--muted-fg)">{note.page_count} Pages</span>
          </div>
          <div className="flex-1 w-full bg-[#f8f9fa] rounded-b-2xl overflow-hidden relative">
            {note.file_url.toLowerCase().endsWith('.pdf') ? (
              <PdfViewer fileUrl={note.file_url} pageCount={note.page_count} />
            ) : note.file_url.toLowerCase().match(/\.(jpeg|jpg|gif|png|webp|avif|svg)$/) ? (
              <div className="w-full h-full overflow-auto flex items-center justify-center p-4 bg-gray-50/50">
                <img 
                  src={note.file_url} 
                  alt={note.title} 
                  className="max-w-full max-h-full object-contain rounded-lg shadow-sm"
                />
              </div>
            ) : note.file_url.toLowerCase().match(/\.(docx|doc|pptx|ppt|xlsx|xls|csv|rtf|txt|odt|odp|ods)$/) ? (
              <iframe
                src={`https://docs.google.com/gview?url=${encodeURIComponent(note.file_url)}&embedded=true`}
                className="w-full h-full border-0"
                title="Document Viewer"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 bg-[#f8f9fa]">
                <div className="w-20 h-20 bg-(--primary)/10 text-(--primary) rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                  <FileText className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-bold mb-3 text-(--fg)">Preview Not Available</h3>
                <p className="text-(--muted-fg) max-w-md mb-8 leading-relaxed">
                  This file type (<span className="font-semibold text-(--primary) uppercase">{note.file_url.split('.').pop()}</span>) cannot be previewed natively in the browser.
                </p>
                <button 
                  onClick={() => window.open(note.file_url, '_blank')} 
                  className="px-8 py-3.5 rounded-xl bg-(--primary) text-white font-bold flex items-center gap-3 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all btn-press"
                >
                  <Download className="w-5 h-5" /> Download File to View
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Attached Videos */}
        {attachedVideos.length > 0 && (
          <div className="w-full shrink-0 -mt-2">
            <div className="glass-card p-5 transform-none! rounded-2xl shadow-lg border border-(--border-color)">
              <div className="flex items-center gap-2 mb-4">
                <Play className="w-4 h-4 text-(--primary)" />
                <h3 className="text-sm font-bold">Attached Videos</h3>
                <span className="text-[10px] font-bold text-(--muted-fg) bg-(--muted) px-2 py-0.5 rounded-full">{attachedVideos.length}</span>
              </div>
              <div className="flex flex-col gap-2">
                {attachedVideos.map((vid) => (
                  <a
                    key={vid.id}
                    href={`/videos/${vid.id}`}
                    className="group flex gap-3 p-2 rounded-xl hover:bg-(--muted) transition-colors border border-transparent hover:border-(--border-color)"
                  >
                    <div className="relative w-24 h-16 rounded-lg overflow-hidden bg-(--muted) shrink-0">
                      {vid.thumbnail_url ? (
                        <img src={vid.thumbnail_url} alt={vid.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Play className="w-5 h-5 text-(--muted-fg) opacity-50" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 flex items-center justify-center transition-all">
                        <Play className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      {vid.video_type === 'PLAYLIST' && (
                        <div className="absolute bottom-1 right-1">
                          <ListVideo className="w-3 h-3 text-white drop-shadow-md" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold line-clamp-2 group-hover:text-(--primary) transition-colors">{vid.title}</p>
                      <span className={`text-[9px] font-bold uppercase tracking-wider mt-1 inline-block ${
                        vid.video_type === 'PLAYLIST' ? 'text-purple-500' : 'text-(--muted-fg)'
                      }`}>
                        {vid.video_type === 'PLAYLIST' ? 'Playlist' : 'Video'}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Discussion Thread */}
        <div className="w-full shrink-0 -mt-2">
          <div className="glass-card p-5 transform-none! rounded-2xl shadow-lg border border-(--border-color)">
            <CommentSection itemType="NOTE" itemId={note.id} />
          </div>
        </div>

          {/* Feedback & Ratings */}
          <div className="w-full shrink-0 -mt-2">
            <div className="glass-card p-5 transform-none! rounded-2xl shadow-sm border border-(--border-color)">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <h3 className="text-sm font-bold">Feedback</h3>
                </div>
                <span className="text-[10px] font-bold text-(--muted-fg) bg-(--muted) px-2 py-0.5 rounded-full">{note.rating_count} Reviews</span>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-xs font-semibold text-(--muted-fg)">How helpful was this note?</p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button 
                      key={star} 
                      onClick={() => handleRate(star)}
                      disabled={ratingLoading}
                      className="p-1 hover:scale-110 transition-transform disabled:opacity-50"
                    >
                      <Star className={`w-6 h-6 ${(note.user_rating || 0) >= star ? 'text-amber-500 fill-amber-500' : 'text-(--muted-fg)'}`} />
                    </button>
                  ))}
                  {note.user_rating && (
                    <span className="text-xs text-amber-600 font-semibold ml-2">You rated {note.user_rating} stars</span>
                  )}
                </div>
              </div>
            </div>
          </div>
          </div>
        </Panel>

        <Separator className="w-full h-4 lg:w-4 lg:h-full flex items-center justify-center relative cursor-row-resize lg:cursor-col-resize group shrink-0 outline-none my-2 lg:my-0 lg:mx-2">
          <div className="w-12 h-1 lg:w-1 lg:h-12 rounded-full bg-(--border-color) group-hover:bg-(--primary) transition-colors" />
        </Separator>

        <Panel defaultSize={35} minSize={20}>
          <div className="h-full flex flex-col gap-4 overflow-y-auto lg:pl-2 pb-2 custom-scrollbar">
            {/* Right: AI Study Assistant */}
            <div className="w-full flex flex-col gap-4 shrink-0">
          
          {/* Header */}
          <div className="glass-card p-5 transform-none! rounded-2xl shadow-lg border border-(--border-color) shrink-0">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-lg bg-(--primary) flex items-center justify-center shadow-lg shadow-(--primary)/20">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <h2 className="text-lg font-bold tracking-tight">AI Study Assistant</h2>
            </div>
            <p className="text-xs text-(--muted-fg) leading-relaxed">
              Get quick insights, summaries, and ask questions directly from these notes.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <button 
              onClick={() => handleComingSoon('Summarize Page')}
              className="glass-card p-4 transform-none! rounded-2xl hover:bg-(--primary)/5 border border-(--border-color) transition-all group flex flex-col items-center justify-center gap-2"
            >
              <FileText className="w-5 h-5 text-(--muted-fg) group-hover:text-(--primary) transition-colors" />
              <span className="text-xs font-semibold text-(--fg) group-hover:text-(--primary) transition-colors">Summarize</span>
            </button>
            <button 
              onClick={() => handleComingSoon('Generate Quiz')}
              className="glass-card p-4 transform-none! rounded-2xl hover:bg-(--primary)/5 border border-(--border-color) transition-all group flex flex-col items-center justify-center gap-2"
            >
              <BookOpenCheck className="w-5 h-5 text-(--muted-fg) group-hover:text-(--primary) transition-colors" />
              <span className="text-xs font-semibold text-(--fg) group-hover:text-(--primary) transition-colors">Generate Quiz</span>
            </button>
            <button 
              onClick={handleOpenNoteModal}
              className="glass-card p-4 transform-none! rounded-2xl hover:bg-(--primary)/5 border border-(--border-color) transition-all group flex flex-col items-center justify-center gap-2 shadow-sm"
            >
              <BookOpen className="w-5 h-5 text-(--muted-fg) group-hover:text-(--primary) transition-colors" />
              <span className="text-xs font-semibold text-(--fg) group-hover:text-(--primary) transition-colors">Create Notes</span>
            </button>
          </div>

          {/* Key Concepts (Placeholder) */}
          <div className="glass-card p-5 transform-none! rounded-2xl shadow-lg border border-(--border-color) shrink-0">
            <div className="flex items-center gap-2 mb-3">
              <BrainCircuit className="w-4 h-4 text-(--primary)" />
              <h3 className="text-sm font-bold">Key Concepts</h3>
            </div>
            <ul className="space-y-3">
               <li className="text-xs">
                 <span className="font-semibold text-(--fg) block mb-0.5">• Note Topic Overview</span>
                 <span className="text-(--muted-fg) line-clamp-2">This feature is coming soon. The AI will automatically extract main topics from this PDF.</span>
               </li>
               <li className="text-xs">
                 <span className="font-semibold text-(--fg) block mb-0.5">• Important Definitions</span>
                 <span className="text-(--muted-fg) line-clamp-2">The AI will highlight critical terms defined within the text.</span>
               </li>
            </ul>
          </div>


          {/* Document Quick Notes */}
          {quickNotes.filter(n => note && n.content?.includes(note.title)).length > 0 && (
            <div className="glass-card p-5 transform-none! rounded-2xl shadow-lg border border-(--border-color) shrink-0">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-amber-500" />
                  Saved Notes
                </h3>
                <a href="/quick-notes" className="text-[10px] font-bold text-[--primary] hover:underline flex items-center gap-1">
                  View All <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="space-y-3">
                {quickNotes.filter(n => note && n.content?.includes(note.title)).map(qNote => (
                  <div 
                    key={qNote.id}
                    className="p-3 rounded-xl border border-(--border-color) bg-(--muted)/30 text-sm relative overflow-hidden group"
                  >
                     <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: qNote.color || '#fcd34d' }} />
                     
                     <div className="flex justify-between items-start mb-1 pl-2">
                       <span className="text-[10px] font-bold text-(--primary) bg-(--primary)/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
                         Note
                       </span>
                       <div className="text-[9px] font-bold text-(--muted-fg) uppercase opacity-60">
                         {formatRelativeTime(qNote.updated_at || qNote.created_at || new Date().toISOString())}
                       </div>
                     </div>

                     <p className="text-xs text-(--fg) line-clamp-3 leading-relaxed pl-2 whitespace-pre-wrap">
                       {qNote.content?.replace(/^### Note on: .*\n\n/, '')}
                     </p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* Q&A Chat */}
          <div className="glass-card transform-none! rounded-2xl flex flex-col border border-(--border-color) shadow-lg overflow-hidden h-[450px]">
            <div className="px-4 py-3 border-b border-(--border-color) bg-(--card)/50 backdrop-blur-md flex items-center justify-between shrink-0">
               <h3 className="text-sm font-bold flex items-center gap-2">
                 <Bot className="w-4 h-4 text-(--primary)"/>
                 Q&A Chat
               </h3>
               <span className="text-[10px] uppercase font-bold tracking-wider text-(--primary) bg-(--primary)/10 px-2 py-0.5 rounded-full">Beta</span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-(--bg)/50">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center px-2">
                  <div className="w-12 h-12 rounded-xl bg-(--primary) flex items-center justify-center mb-3 opacity-80 shadow-md">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <p className="text-xs text-(--muted-fg) max-w-[200px]">
                    Ask any question about this document. The AI will find the answer.
                  </p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-2 slide-up ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'ai' && (
                      <div className="w-6 h-6 rounded-md bg-(--primary) flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                        <Bot className="w-3 h-3 text-white" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl p-3 ${
                        msg.role === 'user'
                          ? 'bg-(--primary) text-white rounded-tr-md shadow-md'
                          : 'bg-(--card) border border-(--border-color) rounded-tl-md shadow-sm'
                      }`}
                    >
                      {msg.loading ? (
                        <div className="flex items-center gap-2">
                          <div className="ai-thinking-dots small">
                            <span />
                            <span />
                            <span />
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className={`markdown-content text-xs ${msg.role === 'user' ? 'text-white' : 'text-(--fg)'}`}>
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {msg.content}
                            </ReactMarkdown>
                          </div>
                          {msg.role === 'ai' && msg.sources && msg.sources.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-(--border-color)/50">
                              <p className="text-[10px] font-semibold text-(--muted-fg) mb-1 flex items-center gap-1">
                                <FileText className="w-2.5 h-2.5" />
                                Sources
                              </p>
                              <div className="space-y-1">
                                {msg.sources.slice(0, 2).map((src, i) => (
                                  <p key={i} className="text-[10px] text-(--muted-fg) line-clamp-1 pl-2 border-l-2 border-(--primary)/30">
                                    {src.content}
                                  </p>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-3 border-t border-(--border-color) bg-(--card)/50 backdrop-blur-md shrink-0">
              <div className="relative flex items-end">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask a question about this page..."
                  rows={1}
                  className="w-full pl-4 pr-12 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/15 outline-none text-xs resize-none max-h-24 transition-all"
                  style={{ minHeight: '42px' }}
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || asking}
                  className="absolute right-1.5 bottom-1.5 p-2 rounded-lg bg-(--primary) text-white disabled:opacity-40 transition-all btn-press shadow-md hover:shadow-lg"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[9px] text-center text-(--muted-fg) mt-2 opacity-80">
                AI can make mistakes. Verify important info.
              </p>
            </div>
          </div>
        </div>
          </div>
        </Panel>
      </Group>

      {/* Modals */}
      {isReportModalOpen && note && (
        <ReportModal 
          isOpen={isReportModalOpen} 
          onClose={() => setIsReportModalOpen(false)} 
          itemType="NOTE" 
          itemId={note.id} 
        />
      )}
      {/* ─── Quick Note Modal ─── */}
      {showNoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm fade-in">
          <div className="bg-(--card) rounded-2xl border border-(--border-color) shadow-2xl w-full max-w-md overflow-hidden slide-up">
            <div className="flex items-center justify-between p-4 border-b border-(--border-color) bg-(--muted)/50">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-(--primary)" />
                <h3 className="font-semibold text-sm">Create Quick Note</h3>
              </div>
              <button 
                onClick={() => setShowNoteModal(false)}
                className="p-1 hover:bg-(--muted) rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-(--muted-fg)" />
              </button>
            </div>
            
            <div className="p-4 bg-blue-500/10 border-b border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs px-5 py-3 flex gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>This note will be saved <strong>to your account</strong>. You can access it anytime from the Quick Notes page.</p>
            </div>

            <div className="p-5">
              <label className="block text-xs font-semibold text-(--muted-fg) mb-2">Note Content</label>
              <textarea
                value={quickNoteContent}
                onChange={(e) => setQuickNoteContent(e.target.value)}
                placeholder="Jot down quick thoughts or summaries..."
                className="w-full h-32 px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm resize-none custom-scrollbar"
                autoFocus
              />
            </div>

            <div className="p-4 border-t border-(--border-color) bg-(--muted)/50 flex justify-end gap-2">
              <button
                onClick={() => setShowNoteModal(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold hover:bg-(--muted) transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveQuickNote}
                disabled={!quickNoteContent.trim() || savingNote}
                className="px-4 py-2 rounded-xl bg-(--primary) text-white font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition-colors shadow-lg shadow-(--primary)/20 flex items-center gap-2"
              >
                {savingNote && <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
