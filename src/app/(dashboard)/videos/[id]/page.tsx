'use client';

import { useState, useEffect, use, useRef } from 'react';
import { useRouter, notFound } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Bot,
  Sparkles,
  Play,
  Share2,
  ThumbsUp,
  BrainCircuit,
  MessageSquare,
  BookOpen,
  Calendar,
  Compass,
  Video,
  X,
  AlertCircle,
  ExternalLink
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { Panel, Group, Separator } from 'react-resizable-panels';
import BookmarkButton from '@/components/ui/BookmarkButton';
import CommentSection from '@/components/ui/CommentSection';
import MarkLearnedButton from '@/components/ui/MarkLearnedButton';
import { formatRelativeTime } from '@/lib/utils';

interface VideoData {
  id: number;
  title: string;
  description?: string;
  youtube_url: string;
  youtube_id: string;
  video_type: 'SINGLE' | 'PLAYLIST';
  thumbnail_url?: string;
  course_code: string;
  subject_name: string;
  uploader_name: string;
  uploaded_by: number;
  created_at: string;
  difficulty_level?: string;
  importance?: string;
  tags?: string;
  subject_id: number;
  timestamps?: {time: string, label: string}[] | null;
}

interface YouTubePlayer {
  getCurrentTime: () => number;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
}

interface YouTubeWindow extends Window {
  YT?: {
    Player?: new (
      target: HTMLIFrameElement | null,
      options: { events: Record<string, unknown> }
    ) => YouTubePlayer;
  };
  onYouTubeIframeAPIReady?: () => void;
}

export default function VideoDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = use(params);
  const router = useRouter();
  const { showToast } = useToast();
  
  const [video, setVideo] = useState<VideoData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDesktop, setIsDesktop] = useState(true);
  const [startSeconds, setStartSeconds] = useState<number>(0);
  
  const playerRef = useRef<YouTubePlayer | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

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
    } catch (e) { console.error('Failed to load quick notes', e); }
  };

  useEffect(() => {
    fetchQuickNotes();
  }, []);

  useEffect(() => {
    if (!video) return;
    const ytWindow = window as YouTubeWindow;
    
    const initPlayer = () => {
      if (playerRef.current || !ytWindow.YT?.Player) return;
      playerRef.current = new ytWindow.YT.Player(iframeRef.current, {
        events: {}
      });
    };

    if (ytWindow.YT?.Player) {
      initPlayer();
    } else {
      const tag = document.createElement('script');
      tag.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(tag);
      ytWindow.onYouTubeIframeAPIReady = initPlayer;
    }
  }, [video]);

  const formatVideoTime = (seconds: number) => {
    if (!seconds) return '00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSaveQuickNote = async () => {
    if (!quickNoteContent.trim() || savingNote) return;
    setSavingNote(true);
    
    let currentVideoTime = 0;
    if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
      currentVideoTime = Math.floor(playerRef.current.getCurrentTime());
    }
    const timeStr = formatVideoTime(currentVideoTime);
    
    try {
      const res = await fetch('/api/quick-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: `### Note on: ${video?.title || 'Unknown Video'} @ ${timeStr}\n\n${quickNoteContent}`,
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
    if (playerRef.current && typeof playerRef.current.pauseVideo === 'function') {
      playerRef.current.pauseVideo();
    }
    setShowNoteModal(true);
  };

  const parseTimeToSeconds = (timeStr: string) => {
    const parts = timeStr.split(':').map(Number);
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
  };

  const handleSeek = (timeStr: string) => {
    const seconds = parseTimeToSeconds(timeStr);
    if (playerRef.current && typeof playerRef.current.seekTo === 'function') {
      playerRef.current.seekTo(seconds, true);
    } else {
      setStartSeconds(seconds);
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
    const fetchVideo = async () => {
      try {
        const res = await fetch(`/api/videos/${unwrappedParams.id}`);
        const data = await res.json();
        if (!cancelled && data.video) {
          setVideo(data.video);
          
          // PHASE 3: Log Analytics Activity
          fetch('/api/activity/log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ actionType: 'VIEW_VIDEO', itemId: parseInt(unwrappedParams.id, 10), durationSeconds: 60 })
          }).catch(() => {}); // silent fail for analytics
        }
      } catch (err) {
        console.error(err);
        showToast('error', 'Failed to load video', 'Could not load the requested video.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchVideo();
    return () => { cancelled = true; };
  }, [unwrappedParams.id, showToast]);

  const handleComingSoon = (feature: string) => {
    showToast('info', 'Coming Soon', `${feature} will be available in a future update!`);
  };

  if (loading) {
    return (
      <div className="flex min-h-[500px] items-center justify-center">
        <div className="w-12 h-12 border-4 border-(--primary) border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!video) {
    notFound();
    return null;
  }

  return (
    <div className="fade-in flex flex-col min-h-[calc(100vh-120px)] md:min-h-[calc(100vh-80px)] -mx-4 sm:mx-0 overflow-x-hidden">
      
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 px-4 sm:px-0 shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <button 
              onClick={() => router.push('/videos')}
              className="p-1 hover:bg-(--muted) rounded-lg transition-colors mr-1"
            >
              <ArrowLeft className="w-5 h-5 text-(--muted-fg)" />
            </button>
            <span className="text-xs font-semibold text-(--primary) bg-(--primary)/10 px-2 py-0.5 rounded-full uppercase tracking-wider">
              {video.course_code}
            </span>
            <span className="text-xs text-(--muted-fg) hidden sm:inline-block">•</span>
            <span className="text-xs text-(--muted-fg) hidden sm:inline-block">{video.subject_name}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight line-clamp-1 pl-9 sm:pl-0 sm:mt-2">{video.title}</h1>
          <div className="flex items-center gap-3 text-xs text-(--muted-fg) mt-2 pl-9 sm:pl-0">
            <span className="flex items-center gap-1 font-bold text-(--primary)"><BookOpen className="w-3.5 h-3.5"/> {video.course_code}</span>
            <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5"/> {formatRelativeTime(video.created_at)}</span>
            <span className="flex items-center gap-1"><Video className="w-3.5 h-3.5"/> {video.video_type}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 pl-9 sm:pl-0">
          <div className="flex gap-2">
            <button 
              onClick={() => handleComingSoon('Share Video')}
              className="p-2.5 rounded-xl bg-(--muted) hover:bg-(--border-color) transition-colors border border-(--border-color)"
            >
              <Share2 className="w-4 h-4 text-(--muted-fg)" />
            </button>
            <MarkLearnedButton subjectId={video.subject_id} topicName={video.title} />
            <div className="px-4 py-2 rounded-xl bg-(--muted) text-(--fg) text-sm font-semibold flex items-center gap-2 hover:bg-(--border-color) transition-colors border border-(--border-color)">
              <BookmarkButton itemType="VIDEO" itemId={video.id} size="sm" />
              <span className="hidden sm:inline">Save</span>
            </div>
            <button 
              onClick={() => handleComingSoon('Like Video')}
              className="p-2.5 rounded-xl bg-(--muted) hover:bg-(--border-color) transition-colors border border-(--border-color)"
            >
              <ThumbsUp className="w-4 h-4 text-(--muted-fg)" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area: Split View */}
      <Group 
        orientation={isDesktop ? 'horizontal' : 'vertical'}
        id="video-detail-panels"
        className="flex-1 min-h-[1200px] lg:min-h-0 px-4 sm:px-0 mb-4 items-stretch w-full"
      >
        <Panel defaultSize={65} minSize={30}>
          <div className="h-full flex flex-col gap-6 overflow-y-auto lg:pr-2 pb-2 custom-scrollbar">
            {/* Left: Video Player */}
            <div className="w-full flex-1 min-h-[300px] sm:min-h-[400px] lg:min-h-[500px] bg-black rounded-2xl shadow-xl border border-(--border-color) overflow-hidden flex flex-col relative shrink-0">
              <iframe
                ref={iframeRef}
                id="youtube-player"
                src={`https://www.youtube.com/embed/${video.youtube_id}?autoplay=1&rel=0&start=${startSeconds}&enablejsapi=1`}
                title={video.title}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="w-full h-full absolute inset-0"
              />
            </div>

            {/* Video Description/Metadata block */}
            <div className="w-full shrink-0 -mt-2">
              <div className="bg-(--card) p-6 transform-none! rounded-2xl shadow-sm border border-(--border-color)">
                <h2 className="text-xl font-bold text-(--fg) mb-2">{video.title}</h2>
                <div className="flex items-center gap-4 text-sm text-(--muted-fg) mb-6">
                  <div className="flex items-center gap-1.5">
                    <div className="w-6 h-6 rounded-full bg-(--primary)/10 text-(--primary) flex items-center justify-center font-bold text-xs">
                      {video.uploader_name.charAt(0)}
                    </div>
                    <span className="font-semibold text-(--fg)">{video.uploader_name}</span>
                  </div>
                  <span>•</span>
                  <span>{formatRelativeTime(video.created_at)}</span>
                </div>
                
                <div className="prose prose-sm max-w-none text-(--fg) mb-6">
                  {video.description ? (
                    <p className="whitespace-pre-wrap">{video.description}</p>
                  ) : (
                    <p className="text-(--muted-fg) italic">No description provided for this video.</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-4 border-t border-(--border-color)/60">
                    {video.difficulty_level && (
                        <span className="inline-flex items-center gap-1.5 bg-(--muted)/50 px-3 py-1.5 rounded-full text-[11px] font-bold text-(--fg) uppercase tracking-wider">
                            <Compass className="w-4 h-4 text-(--muted-fg)"/> {video.difficulty_level.replace('_', ' ')}
                        </span>
                    )}
                    {video.importance && video.importance !== 'LOW' && (
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                            video.importance === 'EXAM_CRITICAL' ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 
                            video.importance === 'HIGH' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 
                            'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                        }`}>
                            <Sparkles className="w-4 h-4"/> {video.importance.replace('_', ' ')}
                        </span>
                    )}
                </div>
              </div>
            </div>

            {/* Discussion Thread */}
            <div className="w-full shrink-0">
              <div className="bg-(--card) p-5 transform-none! rounded-2xl shadow-sm border border-(--border-color)">
                <CommentSection itemType="VIDEO" itemId={video.id} />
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
              <div className="bg-(--card) p-5 transform-none! rounded-2xl shadow-sm border border-(--border-color) shrink-0">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-xl bg-(--primary) flex items-center justify-center shadow-lg shadow-(--primary)/20">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <h2 className="text-lg font-bold tracking-tight">AI Video Assistant</h2>
                </div>
                <p className="text-[13px] text-(--muted-fg) leading-relaxed">
                  Get quick insights, timestamp summaries, and ask questions directly from this video context.
                </p>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-3 shrink-0">
                <button 
                  onClick={() => handleComingSoon('Video Summary')}
                  className="bg-(--card) p-4 transform-none! rounded-2xl hover:bg-(--primary)/5 border border-(--border-color) transition-all group flex flex-col items-center justify-center gap-2 shadow-sm"
                >
                  <MessageSquare className="w-5 h-5 text-(--muted-fg) group-hover:text-(--primary) transition-colors" />
                  <span className="text-xs font-semibold text-(--fg) group-hover:text-(--primary) transition-colors">Summarize</span>
                </button>
                <button 
                  onClick={handleOpenNoteModal}
                  className="bg-(--card) p-4 transform-none! rounded-2xl hover:bg-(--primary)/5 border border-(--border-color) transition-all group flex flex-col items-center justify-center gap-2 shadow-sm"
                >
                  <BookOpen className="w-5 h-5 text-(--muted-fg) group-hover:text-(--primary) transition-colors" />
                  <span className="text-xs font-semibold text-(--fg) group-hover:text-(--primary) transition-colors">Create Notes</span>
                </button>
              </div>

              {/* Key Concepts (Placeholder) */}
              <div className="bg-(--card) p-5 transform-none! rounded-2xl shadow-sm border border-(--border-color) shrink-0">
                <div className="flex items-center gap-2 mb-4">
                  <BrainCircuit className="w-4 h-4 text-(--primary)" />
                  <h3 className="text-sm font-bold">Smart Timestamps</h3>
                </div>
                <ul className="space-y-4">
                   {video.timestamps && video.timestamps.length > 0 ? (
                     video.timestamps.map((ts, idx) => (
                       <li 
                         key={idx} 
                         onClick={() => handleSeek(ts.time)}
                         className="text-xs flex gap-3 group cursor-pointer hover:bg-(--muted) p-2 -mx-2 rounded-lg transition-colors"
                       >
                         <span className="text-xs font-bold text-(--primary) bg-(--primary)/10 px-2 py-1 rounded self-start shrink-0">{ts.time}</span>
                         <div>
                           <span className="font-semibold text-(--fg) block mb-0.5 group-hover:text-(--primary) transition-colors">{ts.label}</span>
                         </div>
                       </li>
                     ))
                   ) : (
                     <li className="text-xs text-(--muted-fg) italic p-2 -mx-2">
                       No smart timestamps available for this video.
                     </li>
                   )}
                 </ul>
              </div>

              {/* Video Quick Notes */}
              {quickNotes.filter(n => video && n.content?.includes(video.title)).length > 0 && (
                <div className="bg-(--card) rounded-2xl border border-(--border-color) p-5 mt-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-amber-500" />
                      Saved Notes
                    </h3>
                    <Link href="/quick-notes" className="text-[10px] font-bold text-[--primary] hover:underline flex items-center gap-1">
                      View All <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                  <div className="space-y-3">
                    {quickNotes.filter(n => video && n.content?.includes(video.title)).map(note => {
                      const timeMatch = note.content?.match(/^### Note on: .* @ ([\d:]+)\n\n/);
                      const videoTs = timeMatch ? timeMatch[1] : null;
                      return (
                      <div 
                        key={note.id}
                        onClick={() => videoTs && handleSeek(videoTs)}
                        className={`p-3 rounded-xl border border-(--border-color) bg-(--muted)/30 text-sm relative overflow-hidden group ${videoTs ? 'cursor-pointer hover:border-[--primary]/50 hover:bg-(--muted)/50 transition-all' : ''}`}
                      >
                         <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: note.color || '#fcd34d' }} />
                         
                         <div className="flex justify-between items-start mb-1 pl-2">
                           <span className="text-[10px] font-bold text-(--primary) bg-(--primary)/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
                             {videoTs ? `TS: ${videoTs}` : 'Note'}
                           </span>
                           <div className="text-[9px] font-bold text-(--muted-fg) uppercase opacity-60">
                             {formatRelativeTime(note.updated_at || note.created_at || new Date().toISOString())}
                           </div>
                         </div>

                         <p className="text-xs text-(--fg) line-clamp-3 leading-relaxed pl-2 whitespace-pre-wrap">
                           {/* Strip out the markdown title for display here since we explicitly know it's for this video */}
                           {note.content?.replace(/^### Note on: .*\n\n/, '')}
                         </p>
                      </div>
                    )})}
                  </div>
                </div>
              )}
            </div>
          </div>
        </Panel>
      </Group>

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
