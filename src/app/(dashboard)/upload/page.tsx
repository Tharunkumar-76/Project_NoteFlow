'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Plus,
  BookOpen,
  X,
  Play,
  ListVideo,
  Link as LinkIcon,
  HelpCircle,
  Clock,
} from 'lucide-react';

interface Subject {
  id: number;
  course_code: string;
  section: string;
  name: string;
  department: string;
}

interface NoteOption {
  id: number;
  title: string;
}

type UploadTab = 'notes' | 'videos' | 'papers';
type VideoType = 'SINGLE' | 'PLAYLIST';

export default function UploadPage() {
  const [activeTab, setActiveTab] = useState<UploadTab>('notes');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('');

  // ─── Notes state ───
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState('');
  const [semester, setSemester] = useState('');
  const [topicsCovered, setTopicsCovered] = useState('');
  const [examWeightage, setExamWeightage] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{
    stage: string;
    detail: string;
  } | null>(null);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
    data?: { chunksCreated: number; embeddingsGenerated: number };
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ─── Video state ───
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDescription, setVideoDescription] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [videoType, setVideoType] = useState<VideoType>('SINGLE');
  const [linkedNoteId, setLinkedNoteId] = useState('');
  const [videoTimestamps, setVideoTimestamps] = useState<{time: string, label: string}[]>([]);
  const [subjectNotes, setSubjectNotes] = useState<NoteOption[]>([]);
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoResult, setVideoResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);

  // ─── Shared Options ───
  const [difficultyLevel, setDifficultyLevel] = useState('BEGINNER');
  const [importance, setImportance] = useState('MEDIUM');
  const [tags, setTags] = useState('');

  // ─── Papers state ───
  const [paperTitle, setPaperTitle] = useState('');
  const [paperExamType, setPaperExamType] = useState('MID_TERM');
  const [paperYear, setPaperYear] = useState(new Date().getFullYear().toString());
  const [paperHasSolution, setPaperHasSolution] = useState(false);
  const [paperFile, setPaperFile] = useState<File | null>(null);
  const [paperUploading, setPaperUploading] = useState(false);
  const [paperResult, setPaperResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  // ─── Create Subject state ───
  const [showCreateSubject, setShowCreateSubject] = useState(false);
  const [newSubject, setNewSubject] = useState({
    course_code: '',
    section: 'A',
    name: '',
    department: '',
    semester: '',
  });

  useEffect(() => {
    fetchSubjects();
  }, []);

  // Fetch notes for the selected subject (for linking videos)
  useEffect(() => {
    if (!selectedSubject) {
      setSubjectNotes([]);
      return;
    }
    (async () => {
      try {
        const res = await fetch(`/api/notes?subjectId=${selectedSubject}`);
        const data = await res.json();
        if (data.notes) setSubjectNotes(data.notes.map((n: { id: number; title: string }) => ({ id: n.id, title: n.title })));
      } catch { setSubjectNotes([]); }
    })();
  }, [selectedSubject]);

  // Auto-extract thumbnail from YouTube URL
  useEffect(() => {
    if (!youtubeUrl.trim()) {
      setThumbnailPreview(null);
      return;
    }
    const id = extractYouTubeVideoId(youtubeUrl, videoType);
    if (id && videoType === 'SINGLE') {
      setThumbnailPreview(`https://img.youtube.com/vi/${id}/hqdefault.jpg`);
    } else {
      setThumbnailPreview(null);
    }
  }, [youtubeUrl, videoType]);

  const extractYouTubeVideoId = (url: string, type: VideoType): string | null => {
    try {
      const trimmed = url.trim();
      const shortMatch = trimmed.match(/(?:https?:\/\/)?(?:www\.)?youtu\.be\/([a-zA-Z0-9_-]{11})/);
      if (shortMatch) return shortMatch[1];
      const parsed = new URL(trimmed);
      if (type === 'PLAYLIST') {
        return parsed.searchParams.get('list');
      }
      const embedMatch = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{11})/);
      if (embedMatch) return embedMatch[1];
      return parsed.searchParams.get('v');
    } catch {
      return null;
    }
  };

  const isValidYouTubeUrl = (): boolean => {
    return extractYouTubeVideoId(youtubeUrl, videoType) !== null;
  };

  const fetchSubjects = async () => {
    const res = await fetch('/api/subjects');
    const data = await res.json();
    if (data.subjects) setSubjects(data.subjects);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (!droppedFile) return;
    const name = droppedFile.name.toLowerCase();
    
    if (name.endsWith('.pdf')) {
      if (activeTab === 'papers') {
        setPaperFile(droppedFile);
      } else {
        setFile(droppedFile);
      }
    } else {
      const msg = "Only PDF files are supported. If you have a DOCX or PPTX file, please go to ilovepdf.com to convert it to PDF before uploading.";
      if (activeTab === 'papers') {
        setPaperResult({ success: false, message: msg });
      } else {
        setResult({ success: false, message: msg });
      }
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title || !selectedSubject) return;

    setUploading(true);
    setResult(null);

    setProgress({ stage: 'Uploading', detail: 'Sending PDF to server...' });

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title);
      formData.append('description', description);
      formData.append('subjectId', selectedSubject);
      formData.append('difficultyLevel', difficultyLevel);
      formData.append('importance', importance);
      formData.append('tags', tags);
      if (unit) formData.append('unit', unit);
      if (semester) formData.append('semester', semester);
      if (topicsCovered) formData.append('topicsCovered', topicsCovered);
      if (examWeightage) formData.append('examWeightage', examWeightage);

      setProgress({ stage: 'Processing', detail: 'Extracting text & generating embeddings...' });

      const res = await fetch('/api/notes/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (res.ok) {
        setResult({
          success: true,
          message: 'Notes uploaded successfully!',
          data: {
            chunksCreated: data.note.chunksCreated,
            embeddingsGenerated: data.note.embeddingsGenerated,
          },
        });
        setTitle('');
        setDescription('');
        setTags('');
        setDifficultyLevel('BEGINNER');
        setImportance('MEDIUM');
        setUnit('');
        setSemester('');
        setTopicsCovered('');
        setExamWeightage('');
        setFile(null);
        setSelectedSubject('');
      } else {
        setResult({ success: false, message: data.error || 'Upload failed' });
      }
    } catch {
      setResult({ success: false, message: 'Something went wrong. Please try again.' });
    } finally {
      setUploading(false);
      setProgress(null);
    }
  };

  const handleVideoUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoTitle || !youtubeUrl || !selectedSubject || !isValidYouTubeUrl()) return;

    setVideoUploading(true);
    setVideoResult(null);

    try {
      const res = await fetch('/api/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: videoTitle,
          description: videoDescription || undefined,
          youtubeUrl,
          videoType,
          subjectId: selectedSubject,
          noteId: linkedNoteId || undefined,
          difficultyLevel,
          importance,
          tags,
          timestamps: videoTimestamps.length > 0 ? videoTimestamps : undefined,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setVideoResult({ success: true, message: 'Video added successfully!' });
        setVideoTitle('');
        setVideoDescription('');
        setTags('');
        setDifficultyLevel('BEGINNER');
        setImportance('MEDIUM');
        setYoutubeUrl('');
        setVideoType('SINGLE');
        setLinkedNoteId('');
        setSelectedSubject('');
        setVideoTimestamps([]);
      } else {
        setVideoResult({ success: false, message: data.error || 'Failed to add video' });
      }
    } catch {
      setVideoResult({ success: false, message: 'Something went wrong. Please try again.' });
    } finally {
      setVideoUploading(false);
    }
  };

  const handlePaperUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paperFile || !paperTitle || !selectedSubject || !paperExamType || !paperYear) return;

    setPaperUploading(true);
    setPaperResult(null);

    try {
      const formData = new FormData();
      formData.append('file', paperFile);
      formData.append('title', paperTitle);
      formData.append('examType', paperExamType);
      formData.append('year', paperYear);
      formData.append('hasSolution', String(paperHasSolution));
      formData.append('subjectId', selectedSubject);

      const res = await fetch('/api/papers/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (res.ok) {
        setPaperResult({
          success: true,
          message: 'Question paper uploaded successfully!',
        });
        setPaperTitle('');
        setPaperFile(null);
        setPaperHasSolution(false);
      } else {
        setPaperResult({ success: false, message: data.error || 'Upload failed' });
      }
    } catch {
      setPaperResult({ success: false, message: 'Something went wrong. Please try again.' });
    } finally {
      setPaperUploading(false);
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSubject),
      });

      if (res.ok) {
        await fetchSubjects();
        setShowCreateSubject(false);
        setNewSubject({ course_code: '', section: 'A', name: '', department: '', semester: '' });
      }
    } catch {
      // Handle error
    }
  };

  const departments = [
    'Computer Science', 'Electronics & Communication', 'Mechanical Engineering',
    'Civil Engineering', 'Electrical Engineering', 'Information Technology',
    'Artificial Intelligence', 'Data Science', 'Biotechnology',
  ];

  const currentResult = activeTab === 'notes' ? result : activeTab === 'videos' ? videoResult : paperResult;

  return (
    <div className="fade-in max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-(--primary) text-white hover:opacity-90 transition-all shadow-sm flex items-center justify-center">
            <Upload className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Upload Content</h1>
            <p className="text-(--muted-fg) text-sm">Share study materials with your students</p>
          </div>
        </div>
      </div>

      {/* Tab Toggle */}
      <div className="glass-card p-1 mb-6 transform-none! flex gap-1">
        <button
          onClick={() => { setActiveTab('notes'); setResult(null); }}
          className={`flex-1 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'notes'
              ? 'bg-(--primary) text-white hover:opacity-90 shadow-lg'
              : 'text-(--muted-fg) hover:text-(--fg) hover:bg-(--muted)'
          }`}
        >
          <FileText className="w-4 h-4" />
          Notes
        </button>
        <button
          onClick={() => { setActiveTab('videos'); setVideoResult(null); }}
          className={`flex-1 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'videos'
              ? 'bg-(--primary) text-white hover:opacity-90 shadow-lg'
              : 'text-(--muted-fg) hover:text-(--fg) hover:bg-(--muted)'
          }`}
        >
          <Play className="w-4 h-4" />
          Videos
        </button>
        <button
          onClick={() => { setActiveTab('papers'); setPaperResult(null); }}
          className={`flex-1 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'papers'
              ? 'bg-(--primary) text-white hover:opacity-90 shadow-lg'
              : 'text-(--muted-fg) hover:text-(--fg) hover:bg-(--muted)'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          Past Papers
        </button>
      </div>

      {/* Result Banner */}
      {currentResult && (
        <div
          className={`mb-6 p-4 rounded-xl border flex items-start gap-3 slide-up ${
            currentResult.success
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-(--destructive)/10 border-(--destructive)/20 text-(--destructive)'
          }`}
        >
          {currentResult.success ? <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" /> : <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />}
          <div>
            <p className="font-semibold text-sm">
              {currentResult.message.includes('ilovepdf.com') ? (
                <>
                  Only PDF files are supported. If you have a DOCX or PPTX file, please go to{' '}
                  <a href="https://www.ilovepdf.com/" target="_blank" rel="noopener noreferrer" className="underline font-bold hover:opacity-80">
                    ilovepdf.com
                  </a>{' '}
                  to convert it to PDF before uploading.
                </>
              ) : (
                currentResult.message
              )}
            </p>
            {activeTab === 'notes' && result?.data && (
              <p className="text-xs mt-1 opacity-80">
                {result.data.chunksCreated} text chunks • {result.data.embeddingsGenerated} embeddings generated
              </p>
            )}
          </div>
        </div>
      )}


      {/* ═══════════════ NOTES FORM ═══════════════ */}
      {activeTab === 'notes' && (
        <form onSubmit={handleUpload} className="space-y-6">
          {/* Subject Selection */}
          <div className="glass-card p-6 transform-none!">
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-semibold flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-(--primary)" />
                Select Subject
              </label>
              <button
                type="button"
                onClick={() => setShowCreateSubject(!showCreateSubject)}
                className="text-xs text-(--primary) font-semibold hover:underline flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                New Subject
              </button>
            </div>

            {showCreateSubject && (
              <div className="mb-4 p-4 rounded-xl bg-(--muted) border border-(--border-color) slide-up">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium">Create New Subject</span>
                  <button type="button" onClick={() => setShowCreateSubject(false)}>
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newSubject.course_code}
                    onChange={(e) => setNewSubject({ ...newSubject, course_code: e.target.value })}
                    placeholder="Course Code (e.g. CS101)"
                    className="px-3 py-2 rounded-lg bg-(--card) border border-(--border-color) text-sm outline-none focus:border-(--primary)"
                  />

                  <input
                    type="text"
                    value={newSubject.name}
                    onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                    placeholder="Subject Name"
                    className="px-3 py-2 rounded-lg bg-(--card) border border-(--border-color) text-sm outline-none focus:border-(--primary)"
                  />
                  <select
                    value={newSubject.department}
                    onChange={(e) => setNewSubject({ ...newSubject, department: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-(--card) border border-(--border-color) text-sm outline-none focus:border-(--primary) appearance-none cursor-pointer"
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input
                    type="number"
                    value={newSubject.semester}
                    onChange={(e) => setNewSubject({ ...newSubject, semester: e.target.value })}
                    placeholder="Semester"
                    className="px-3 py-2 rounded-lg bg-(--card) border border-(--border-color) text-sm outline-none focus:border-(--primary)"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCreateSubject}
                  className="mt-3 px-4 py-2 rounded-lg bg-(--primary) text-white hover:opacity-90 transition-all shadow-sm text-sm font-medium btn-press"
                >
                  Create Subject
                </button>
              </div>
            )}

            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm appearance-none cursor-pointer"
            >
              <option value="">Choose a subject...</option>
              {Object.values(
                subjects.reduce((acc, s) => {
                  if (!acc[s.course_code]) acc[s.course_code] = s;
                  return acc;
                }, {} as Record<string, typeof subjects[0]>)
              ).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.course_code} — {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Note Details */}
          <div className="glass-card p-6 transform-none! space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Module 3 — Data Structures & Algorithms"
                required
                className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Description <span className="font-normal text-(--muted-fg)">(optional)</span></label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of the notes content..."
                rows={3}
                className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2">Unit <span className="font-normal text-(--muted-fg)">(optional)</span></label>
                <input
                  type="number"
                  min="1"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="e.g. 4"
                  className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">Semester <span className="font-normal text-(--muted-fg)">(optional)</span></label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  placeholder="e.g. 3"
                  className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">Topics Covered <span className="font-normal text-(--muted-fg)">(optional)</span></label>
                <input
                  type="text"
                  value={topicsCovered}
                  onChange={(e) => setTopicsCovered(e.target.value)}
                  placeholder="e.g. Semiconductors, Optoelectronic devices"
                  className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Exam Weightage <span className="font-normal text-(--muted-fg)">(optional)</span></label>
              <input
                type="text"
                value={examWeightage}
                onChange={(e) => setExamWeightage(e.target.value)}
                placeholder="e.g. ~20 marks typical"
                className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm"
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2">Difficulty Level</label>
                <select
                  value={difficultyLevel}
                  onChange={(e) => setDifficultyLevel(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm appearance-none cursor-pointer"
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </select>
                <p className="text-[10px] text-(--muted-fg) mt-1">Who is this material best suited for?</p>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Importance</label>
                <select
                  value={importance}
                  onChange={(e) => setImportance(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm appearance-none cursor-pointer"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="EXAM_CRITICAL">Exam Critical 🔥</option>
                </select>
                <p className="text-[10px] text-(--muted-fg) mt-1">How critical is this material for exams?</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Tags <span className="font-normal text-(--muted-fg)">(optional)</span>
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. loops, recursion, greedy"
                className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm"
              />
              <p className="text-[10px] text-(--muted-fg) mt-1">Comma-separated keywords to help students find this easily.</p>
            </div>
          </div>

          {/* File Drop Zone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
            className={`glass-card p-10 transform-none! border-2 border-dashed cursor-pointer transition-all text-center
              ${file
                ? 'border-emerald-500/30 bg-emerald-500/5'
                : 'border-(--border-color) hover:border-(--primary) hover:bg-(--primary)/5'
              }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (!f.name.toLowerCase().endsWith('.pdf')) {
                  setResult({ success: false, message: "Only PDF files are supported. If you have a DOCX or PPTX file, please go to ilovepdf.com to convert it to PDF before uploading." });
                } else {
                  setFile(f);
                }
              }}
              className="hidden"
            />
            {file ? (
              <div className="flex flex-col items-center gap-3">
                <FileText className="w-12 h-12 text-emerald-400" />
                <div>
                  <p className="font-semibold text-sm">{file.name}</p>
                  <p className="text-xs text-(--muted-fg)">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setFile(null); }}
                  className="text-xs text-(--destructive) hover:underline"
                >
                  Remove file
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <Upload className="w-12 h-12 text-(--muted-fg)" />
                <div>
                  <p className="font-semibold text-sm">Drop your PDF file here or click to browse</p>
                  <p className="text-xs text-(--muted-fg)">Supported: PDF</p>
                </div>
              </div>
            )}
          </div>

          <div className="text-center text-xs text-(--muted-fg) -mt-3">
            Have a DOCX or PPTX? Convert it to PDF using{' '}
            <a href="https://www.ilovepdf.com/" target="_blank" rel="noopener noreferrer" className="text-(--primary) hover:underline font-medium">
              ilovepdf.com
            </a>
          </div>

          {/* Processing Progress */}
          {progress && (
            <div className="glass-card p-5 transform-none! slide-up">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-(--primary) animate-spin" />
                <div>
                  <p className="text-sm font-semibold">{progress.stage}</p>
                  <p className="text-xs text-(--muted-fg)">{progress.detail}</p>
                </div>
              </div>
              <div className="mt-3 h-1.5 bg-(--muted) rounded-full overflow-hidden">
                <div className="h-full bg-(--primary) text-white hover:opacity-90 transition-all shadow-sm rounded-full animate-pulse w-2/3" />
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={uploading || !file || !title || !selectedSubject}
            className="w-full py-4 rounded-xl bg-(--primary) text-white font-semibold
              hover:opacity-90 disabled:opacity-40 transition-all btn-press
              shadow-lg shadow-(--primary)/20 flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                Upload & Process Notes
              </>
            )}
          </button>
        </form>
      )}

      {/* ═══════════════ VIDEO FORM ═══════════════ */}
      {activeTab === 'videos' && (
        <form onSubmit={handleVideoUpload} className="space-y-6">
          {/* Subject Selection */}
          <div className="glass-card p-6 transform-none!">
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-semibold flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-(--primary)" />
                Select Subject
              </label>
              <button
                type="button"
                onClick={() => setShowCreateSubject(!showCreateSubject)}
                className="text-xs text-(--primary) font-semibold hover:underline flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                New Subject
              </button>
            </div>

            {showCreateSubject && (
              <div className="mb-4 p-4 rounded-xl bg-(--muted) border border-(--border-color) slide-up">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium">Create New Subject</span>
                  <button type="button" onClick={() => setShowCreateSubject(false)}>
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newSubject.course_code}
                    onChange={(e) => setNewSubject({ ...newSubject, course_code: e.target.value })}
                    placeholder="Course Code (e.g. CS101)"
                    className="px-3 py-2 rounded-lg bg-(--card) border border-(--border-color) text-sm outline-none focus:border-(--primary)"
                  />

                  <input
                    type="text"
                    value={newSubject.name}
                    onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                    placeholder="Subject Name"
                    className="px-3 py-2 rounded-lg bg-(--card) border border-(--border-color) text-sm outline-none focus:border-(--primary)"
                  />
                  <select
                    value={newSubject.department}
                    onChange={(e) => setNewSubject({ ...newSubject, department: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-(--card) border border-(--border-color) text-sm outline-none focus:border-(--primary) appearance-none cursor-pointer"
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input
                    type="number"
                    value={newSubject.semester}
                    onChange={(e) => setNewSubject({ ...newSubject, semester: e.target.value })}
                    placeholder="Semester"
                    className="px-3 py-2 rounded-lg bg-(--card) border border-(--border-color) text-sm outline-none focus:border-(--primary)"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCreateSubject}
                  className="mt-3 px-4 py-2 rounded-lg bg-(--primary) text-white hover:opacity-90 transition-all shadow-sm text-sm font-medium btn-press"
                >
                  Create Subject
                </button>
              </div>
            )}

            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm appearance-none cursor-pointer"
            >
              <option value="">Choose a subject...</option>
              {Object.values(
                subjects.reduce((acc, s) => {
                  if (!acc[s.course_code]) acc[s.course_code] = s;
                  return acc;
                }, {} as Record<string, typeof subjects[0]>)
              ).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.course_code} — {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Video Type Toggle */}
          <div className="glass-card p-6 transform-none!">
            <label className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Play className="w-4 h-4 text-(--primary)" />
              Video Type
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setVideoType('SINGLE')}
                className={`flex-1 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all border ${
                  videoType === 'SINGLE'
                    ? 'border-(--primary) bg-(--primary)/10 text-(--primary)'
                    : 'border-(--border-color) text-(--muted-fg) hover:border-(--primary)/50'
                }`}
              >
                <Play className="w-4 h-4" />
                Single Video
              </button>
              <button
                type="button"
                onClick={() => setVideoType('PLAYLIST')}
                className={`flex-1 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all border ${
                  videoType === 'PLAYLIST'
                    ? 'border-purple-500 bg-purple-500/10 text-purple-500'
                    : 'border-(--border-color) text-(--muted-fg) hover:border-purple-500/50'
                }`}
              >
                <ListVideo className="w-4 h-4" />
                Playlist
              </button>
            </div>
          </div>

          {/* Video Details */}
          <div className="glass-card p-6 transform-none! space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">Title</label>
              <input
                type="text"
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                placeholder={videoType === 'PLAYLIST' ? 'e.g. DSA Complete Course Playlist' : 'e.g. Lecture 5 — Binary Trees'}
                required
                className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Description <span className="font-normal text-(--muted-fg)">(optional)</span></label>
              <textarea
                value={videoDescription}
                onChange={(e) => setVideoDescription(e.target.value)}
                placeholder="Brief description of the video content..."
                rows={3}
                className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2">Difficulty Level</label>
                <select
                  value={difficultyLevel}
                  onChange={(e) => setDifficultyLevel(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm appearance-none cursor-pointer"
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </select>
                <p className="text-[10px] text-(--muted-fg) mt-1">Who is this material best suited for?</p>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Importance</label>
                <select
                  value={importance}
                  onChange={(e) => setImportance(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm appearance-none cursor-pointer"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="EXAM_CRITICAL">Exam Critical 🔥</option>
                </select>
                <p className="text-[10px] text-(--muted-fg) mt-1">How critical is this material for exams?</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Tags <span className="font-normal text-(--muted-fg)">(optional)</span>
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. loops, recursion, greedy"
                className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm"
              />
              <p className="text-[10px] text-(--muted-fg) mt-1">Comma-separated keywords to help students find this easily.</p>
            </div>
          </div>

          {/* YouTube URL Input */}
          <div className="glass-card p-6 transform-none!">
            <label className="text-sm font-semibold mb-2 flex items-center gap-2">
              <LinkIcon className="w-4 h-4 text-(--primary)" />
              YouTube {videoType === 'PLAYLIST' ? 'Playlist' : 'Video'} URL
            </label>
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder={videoType === 'PLAYLIST'
                ? 'https://www.youtube.com/playlist?list=PLxxxxxx'
                : 'https://www.youtube.com/watch?v=xxxxxx'
              }
              required
              className={`w-full px-4 py-3 rounded-xl bg-(--muted) border focus:ring-2 outline-none text-sm transition-all ${
                youtubeUrl && !isValidYouTubeUrl()
                  ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/20'
                  : youtubeUrl && isValidYouTubeUrl()
                    ? 'border-emerald-500/50 focus:border-emerald-500 focus:ring-emerald-500/20'
                    : 'border-(--border-color) focus:border-(--primary) focus:ring-(--primary)/20'
              }`}
            />
            {youtubeUrl && !isValidYouTubeUrl() && (
              <p className="text-xs text-red-400 mt-2 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                Invalid YouTube URL. Please check the link.
              </p>
            )}
            {youtubeUrl && isValidYouTubeUrl() && (
              <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Valid YouTube {videoType === 'PLAYLIST' ? 'playlist' : 'video'} link detected
              </p>
            )}

            {/* Thumbnail Preview */}
            {thumbnailPreview && isValidYouTubeUrl() && (
              <div className="mt-4 rounded-xl overflow-hidden border border-(--border-color) relative aspect-video bg-black">
                <img
                  src={thumbnailPreview}
                  alt="Video thumbnail"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center shadow-xl">
                    <Play className="w-7 h-7 text-red-500 ml-1" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Smart Timestamps (optional) */}
          <div className="glass-card p-6 transform-none!">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-(--primary)" />
                Smart Timestamps <span className="font-normal text-(--muted-fg)">(optional)</span>
              </label>
              <button
                type="button"
                onClick={() => setVideoTimestamps([...videoTimestamps, { time: '', label: '' }])}
                className="text-xs text-(--primary) font-semibold hover:underline flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                Add Timestamp
              </button>
            </div>
            
            {videoTimestamps.length > 0 ? (
              <div className="space-y-3">
                {videoTimestamps.map((ts, idx) => (
                  <div key={idx} className="flex gap-2 items-start">
                    <input
                      type="text"
                      placeholder="e.g. 05:30"
                      value={ts.time}
                      onChange={(e) => {
                        const newTs = [...videoTimestamps];
                        newTs[idx].time = e.target.value;
                        setVideoTimestamps(newTs);
                      }}
                      className="w-24 px-3 py-2 rounded-lg bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm"
                    />
                    <input
                      type="text"
                      placeholder="e.g. Introduction to Trees"
                      value={ts.label}
                      onChange={(e) => {
                        const newTs = [...videoTimestamps];
                        newTs[idx].label = e.target.value;
                        setVideoTimestamps(newTs);
                      }}
                      className="flex-1 px-3 py-2 rounded-lg bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setVideoTimestamps(videoTimestamps.filter((_, i) => i !== idx))}
                      className="p-2 text-(--muted-fg) hover:text-(--destructive) transition-colors mt-0.5"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-(--muted-fg)">Add specific jump points for students to easily navigate the video.</p>
            )}
          </div>

          {/* Link to Note (optional) */}
          <div className="glass-card p-6 transform-none!">
            <label className="text-sm font-semibold mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4 text-(--primary)" />
              Link to Note <span className="font-normal text-(--muted-fg)">(optional)</span>
            </label>
            <p className="text-xs text-(--muted-fg) mb-3">Attach this video to an existing note so students can find it</p>
            <select
              value={linkedNoteId}
              onChange={(e) => setLinkedNoteId(e.target.value)}
              disabled={!selectedSubject}
              className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm appearance-none cursor-pointer disabled:opacity-50"
            >
              <option value="">No linked note</option>
              {subjectNotes.map((n) => (
                <option key={n.id} value={n.id}>{n.title}</option>
              ))}
            </select>
            {!selectedSubject && (
              <p className="text-xs text-(--muted-fg) mt-2">Select a subject first to see available notes</p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={videoUploading || !videoTitle || !youtubeUrl || !selectedSubject || !isValidYouTubeUrl()}
            className="w-full py-4 rounded-xl bg-(--primary) text-white font-semibold
              hover:opacity-90 disabled:opacity-40 transition-all btn-press
              shadow-lg shadow-(--primary)/20 flex items-center justify-center gap-2"
          >
            {videoUploading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Adding Video...
              </>
            ) : (
              <>
                <Play className="w-5 h-5" />
                Add {videoType === 'PLAYLIST' ? 'Playlist' : 'Video'}
              </>
            )}
          </button>
        </form>
      )}

      {/* ═══════════════ QUESTION PAPERS FORM ═══════════════ */}
      {activeTab === 'papers' && (
        <form onSubmit={handlePaperUpload} className="space-y-6">
          {/* Subject Selection */}
          <div className="glass-card p-6 transform-none!">
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-semibold flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-(--primary)" />
                Select Subject
              </label>
            </div>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm appearance-none cursor-pointer"
            >
              <option value="">Choose a subject...</option>
              {Object.values(
                subjects.reduce((acc, s) => {
                  if (!acc[s.course_code]) acc[s.course_code] = s;
                  return acc;
                }, {} as Record<string, typeof subjects[0]>)
              ).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.course_code} — {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Paper Details */}
          <div className="glass-card p-6 transform-none! space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">Paper Title</label>
              <input
                type="text"
                value={paperTitle}
                onChange={(e) => setPaperTitle(e.target.value)}
                placeholder="e.g. End Semester Exam Paper (CSE)"
                required
                className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2">Exam Type</label>
                <select
                  value={paperExamType}
                  onChange={(e) => setPaperExamType(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm appearance-none cursor-pointer"
                >
                  <option value="MID_TERM">Mid Term</option>
                  <option value="END_SEMESTER">End Semester</option>
                  <option value="UNIT_TEST">Unit Test</option>
                  <option value="ASSIGNMENT">Assignment</option>
                  <option value="PRACTICE">Practice/Mock</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Year</label>
                <input
                  type="number"
                  value={paperYear}
                  onChange={(e) => setPaperYear(e.target.value)}
                  min="2000"
                  max="2099"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) outline-none text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 mt-4">
              <input
                type="checkbox"
                id="hasSolution"
                checked={paperHasSolution}
                onChange={(e) => setPaperHasSolution(e.target.checked)}
                className="w-4 h-4 text-(--primary) border-(--border-color) rounded focus:ring-(--primary)"
              />
              <label htmlFor="hasSolution" className="text-sm font-medium">
                This paper includes solutions/answers
              </label>
            </div>
          </div>

          {/* File Drop Zone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
            className={`glass-card p-10 transform-none! border-2 border-dashed cursor-pointer transition-all text-center
              ${paperFile
                ? 'border-emerald-500/30 bg-emerald-500/5'
                : 'border-(--border-color) hover:border-(--primary) hover:bg-(--primary)/5'
              }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (!f.name.toLowerCase().endsWith('.pdf')) {
                  setPaperResult({ success: false, message: "Only PDF files are supported. If you have a DOCX or PPTX file, please go to ilovepdf.com to convert it to PDF before uploading." });
                } else {
                  setPaperFile(f);
                }
              }}
              className="hidden"
            />
            {paperFile ? (
              <div className="flex flex-col items-center gap-3">
                <FileText className="w-12 h-12 text-emerald-400" />
                <div>
                  <p className="font-semibold text-sm">{paperFile.name}</p>
                  <p className="text-xs text-(--muted-fg)">{(paperFile.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setPaperFile(null); }}
                  className="text-xs text-(--destructive) hover:underline"
                >
                  Remove file
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <Upload className="w-12 h-12 text-(--muted-fg)" />
                <div>
                  <p className="font-semibold text-sm">Drop your PDF file here or click to browse</p>
                  <p className="text-xs text-(--muted-fg)">Supported: PDF</p>
                </div>
              </div>
            )}
          </div>

          <div className="text-center text-xs text-(--muted-fg) -mt-3">
            Have a DOCX or PPTX? Convert it to PDF using{' '}
            <a href="https://www.ilovepdf.com/" target="_blank" rel="noopener noreferrer" className="text-(--primary) hover:underline font-medium">
              ilovepdf.com
            </a>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={paperUploading || !paperFile || !paperTitle || !selectedSubject || !paperExamType || !paperYear}
            className="w-full py-4 rounded-xl bg-(--primary) text-white font-semibold
              hover:opacity-90 disabled:opacity-40 transition-all btn-press
              shadow-lg shadow-(--primary)/20 flex items-center justify-center gap-2"
          >
            {paperUploading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Uploading Paper...
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                Upload Question Paper
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
