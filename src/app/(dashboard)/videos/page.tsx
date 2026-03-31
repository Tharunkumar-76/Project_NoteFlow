'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Play, Search, Filter, Calendar, User, BookOpen, Trash2, Loader2, Sparkles, Route, Bookmark, Compass, List,
  Film, Video
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatRelativeTime } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import BookmarkButton from '@/components/ui/BookmarkButton';
import FeatureDisabledState from '@/components/ui/FeatureDisabledState';

interface Video {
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

export default function VideosPage() {
  const router = useRouter();
  const [videos, setVideos] = useState<Video[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [featureEnabled, setFeatureEnabled] = useState(true);

  const [deleteVideo, setDeleteVideo] = useState<Video | null>(null);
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
           // Defaulting to true, as videos didn't have a specific setting previously, 
           // but keeping the pattern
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

  const fetchVideos = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterDept) params.set('department', filterDept);
    if (filterSubject) params.set('courseCode', filterSubject);

    // Assuming a similar API structure for fetching videos
    const res = await fetch(`/api/videos?${params}`);
    
    if (res.ok) {
        const data = await res.json();
        if (data.videos) setVideos(data.videos);
    } else {
        // Fallback for empty state testing
        setVideos([]);
    }
    setLoading(false);
  }, [filterDept, filterSubject]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  const departments = [...new Set(subjects.map((s) => s.department))];

  const filteredVideos = videos.filter((v) =>
    v.title.toLowerCase().includes(search.toLowerCase()) ||
    v.course_code.toLowerCase().includes(search.toLowerCase()) ||
    v.subject_name.toLowerCase().includes(search.toLowerCase())
  );

  const canManage = (video: Video) =>
    currentUser && (video.uploaded_by === currentUser.id || currentUser.role === 'ADMIN');

  const handleDelete = async () => {
    if (!deleteVideo) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/videos/${deleteVideo.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        showToast('success', 'Video deleted', `"${deleteVideo.title}" has been permanently removed.`);
        setVideos((prev) => prev.filter((v) => v.id !== deleteVideo.id));
        setDeleteVideo(null);
      } else {
        showToast('error', 'Delete failed', data.error || 'Something went wrong.');
      }
    } catch {
      showToast('error', 'Delete failed', 'Network error. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  if (!featureEnabled) return <FeatureDisabledState featureName="Video Library" />;

  return (
    <div className="fade-in max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
      {/* Hero Header */}
      <div className="mb-6 sm:mb-10 relative overflow-hidden rounded-2xl sm:rounded-4xl bg-indigo-600 p-5 sm:p-8 md:p-12 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-white/10 blur-3xl rounded-full" />
        <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-48 h-48 bg-purple-500/20 blur-3xl rounded-full" />
        
        <div className="relative z-10 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
          <div className="flex items-center gap-5">
            <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shadow-lg shrink-0">
              <Film className="w-6 h-6 sm:w-8 sm:h-8" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-white mb-1 sm:mb-2">Video Library</h1>
              <p className="text-indigo-100 text-sm sm:text-[16px] font-medium max-w-lg">
                Explore recorded lectures, tutorials, and educational content curated for your courses.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-(--card) p-2.5 sm:p-3 rounded-2xl mb-6 sm:mb-10 shadow-sm border border-(--border-color) flex flex-col md:flex-row gap-2 sm:gap-3 items-center">
        <div className="relative flex-1 w-full group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-(--muted-fg) group-focus-within:text-[--primary] transition-colors" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, course code..."
            style={{ paddingLeft: '3rem' }}
            className="w-full py-2.5 sm:py-3.5 rounded-xl bg-(--muted)/30 border border-transparent focus:bg-(--card) focus:border-[--primary] focus:ring-4 focus:ring-[--primary]/15 outline-none transition-all text-sm sm:text-[15px] text-(--fg) placeholder:text-(--muted-fg) font-medium"
          />
        </div>
        <div className="w-px h-10 bg-(--border-color) hidden md:block mx-1" />
        <div className="grid grid-cols-2 sm:flex w-full md:w-auto gap-2 sm:gap-3 lg:flex-nowrap">
          <div className="relative group col-span-1 w-full sm:w-[220px]">
            <Filter className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-(--muted-fg) group-focus-within:text-[--primary] transition-colors" />
            <select
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              className="w-full py-2.5 sm:py-3.5 pl-8 sm:pl-10 pr-2 sm:pr-4 rounded-xl bg-(--muted)/30 border border-transparent focus:bg-(--card) focus:border-[--primary] focus:ring-4 focus:ring-[--primary]/15 outline-none transition-all text-xs sm:text-[15px] appearance-none cursor-pointer text-(--fg) font-medium truncate"
            >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
          </div>
          <div className="relative group col-span-1 w-full sm:w-[220px]">
            <BookOpen className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-(--muted-fg) group-focus-within:text-[--primary] transition-colors" />
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="w-full py-2.5 sm:py-3.5 pl-8 sm:pl-10 pr-2 sm:pr-4 rounded-xl bg-(--muted)/30 border border-transparent focus:bg-(--card) focus:border-[--primary] focus:ring-4 focus:ring-[--primary]/15 outline-none transition-all text-xs sm:text-[15px] appearance-none cursor-pointer text-(--fg) font-medium truncate"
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

      {/* Videos Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="glass-card flex flex-col h-full transform-none! border border-(--border-color) shadow-sm overflow-hidden">
              <div className="h-40 bg-(--muted)/30 animate-pulse relative" />
              <div className="p-5 flex flex-col flex-1">
                <div className="skeleton-pulse h-5 w-3/4 mb-4" />
                <div className="skeleton-pulse h-3 w-1/2 mb-6" />
                <div className="mt-auto pt-4 border-t border-(--border-color) flex justify-between">
                   <div className="skeleton-pulse h-3 w-1/3" />
                   <div className="skeleton-pulse h-3 w-1/4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="text-center py-20 glass-card mx-auto max-w-2xl border border-(--border-color) shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-(--muted)/50 border border-(--border-color) flex items-center justify-center mx-auto mb-6">
              <Play className="w-8 h-8 text-(--muted-fg) opacity-50 ml-1" />
          </div>
          <h3 className="text-xl font-bold tracking-tight text-(--fg) mb-2">No videos found</h3>
          <p className="text-(--muted-fg) text-[15px] font-medium max-w-md mx-auto">
            {videos.length === 0
              ? 'No videos have been uploaded to the library yet. Check back later!'
              : 'Try adjusting your search or filters to find what you are looking for.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredVideos.map((video, i) => (
            <div
              key={video.id}
              onClick={() => router.push(`/videos/${video.id}`)}
              className={`group cursor-pointer slide-up stagger-${(i % 4) + 1} flex flex-col overflow-hidden rounded-2xl border border-(--border-color) bg-(--card) transition-all duration-500 hover:shadow-[0_20px_60px_-15px_rgba(var(--primary-rgb,99,102,241),0.15)] hover:-translate-y-2 hover:border-[--primary]/30 relative h-full`}
            >
              {/* Left accent bar */}
              <div className="absolute top-0 left-0 w-1 h-full bg-linear-to-b from-[--primary] via-[--primary]/60 to-transparent z-10 rounded-l-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

              {/* Thumbnail */}
              <div className="relative aspect-video bg-zinc-950 overflow-hidden shrink-0">
                {video.thumbnail_url ? (
                  <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover transition-all duration-700 group-hover:scale-105 group-hover:brightness-110" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-zinc-900 to-zinc-800">
                    <div className="w-20 h-20 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10">
                      <Video className="w-10 h-10 text-white/15" />
                    </div>
                  </div>
                )}
                
                {/* Overlay Gradient — richer multi-stop */}
                <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-black/5" />

                {/* Hover shimmer effect */}
                <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/5 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000 ease-in-out" />

                {/* Play Button — glassmorphism */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-14 h-14 rounded-full bg-white/15 backdrop-blur-xl border border-white/25 flex items-center justify-center shadow-[0_8px_32px_rgba(0,0,0,0.3)] transform scale-75 group-hover:scale-100 opacity-0 group-hover:opacity-100 transition-all duration-500 ease-out">
                    <Play className="w-5 h-5 text-white ml-0.5 fill-white drop-shadow-lg" />
                  </div>
                </div>

                {/* Bottom info — title preview on thumbnail */}
                <div className="absolute bottom-0 inset-x-0 px-4 pb-3 pt-8 bg-linear-to-t from-black/80 to-transparent">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-white/15 backdrop-blur-sm flex items-center justify-center border border-white/10">
                      <Play className="w-3 h-3 text-white fill-white" />
                    </div>
                    <span className="text-white/80 text-[11px] font-semibold tracking-wide">{video.video_type === 'PLAYLIST' ? 'Playlist' : 'Video'}</span>
                  </div>
                </div>

                {/* Top labels */}
                <div className="absolute top-3 inset-x-3 flex justify-between items-start">
                  <div className="flex gap-1.5">
                    {video.video_type === 'PLAYLIST' && (
                      <span className="bg-black/60 backdrop-blur-xl text-white text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg border border-white/15 flex items-center gap-1.5 shadow-lg">
                        <List className="w-3 h-3" /> Playlist
                      </span>
                    )}
                    <span className="bg-(--primary) text-white text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg shadow-lg">
                      {video.course_code}
                    </span>
                  </div>

                  <div onClick={(e) => { e.stopPropagation(); }} className="bg-black/70 backdrop-blur-md rounded-lg shadow-lg">
                    <BookmarkButton itemType="VIDEO" itemId={video.id} size="sm" />
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="p-5 pl-5 flex flex-col flex-1">
                <h3 className="font-bold text-[15px] leading-snug text-(--fg) group-hover:text-[--primary] transition-colors duration-300 line-clamp-2 mb-1.5" title={video.title}>
                  {video.title}
                </h3>
                
                <p className="text-[12px] font-medium text-(--muted-fg) line-clamp-1 mb-3">
                  {video.subject_name}
                </p>

                {/* Metadata pills */}
                <div className="flex flex-wrap gap-1.5 mb-4 mt-auto">
                  {video.difficulty_level && (
                    <span className="inline-flex items-center gap-1 bg-(--muted)/40 px-2.5 py-1 rounded-lg text-[10px] font-bold text-(--fg) uppercase tracking-wider border border-(--border-color)/50">
                      <Compass className="w-3 h-3 text-(--muted-fg)" /> {video.difficulty_level.replace('_', ' ')}
                    </span>
                  )}
                  {video.importance && video.importance !== 'LOW' && (
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${
                      video.importance === 'EXAM_CRITICAL' ? 'bg-red-500/8 text-red-600 dark:text-red-400 border-red-500/15' : 
                      video.importance === 'HIGH' ? 'bg-amber-500/8 text-amber-600 dark:text-amber-400 border-amber-500/15' : 
                      'bg-blue-500/8 text-blue-600 dark:text-blue-400 border-blue-500/15'
                    }`}>
                      <Sparkles className="w-3 h-3" /> {video.importance.replace('_', ' ')}
                    </span>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between text-[11px] font-semibold text-(--muted-fg) pt-3 border-t border-(--border-color)/40">
                  <div className="flex items-center gap-1.5 text-[--primary]/80">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span className="uppercase tracking-widest">COURSE {video.course_code}</span>
                  </div>
                  <div className="flex items-center gap-1.5 opacity-70">
                    <Calendar className="w-3 h-3" />
                    <span>{formatRelativeTime(video.created_at)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
