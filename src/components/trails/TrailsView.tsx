'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

import { 
  Route, Loader2, Plus, X, ChevronRight, ChevronDown,
  Users, BookOpen, Sparkles, ArrowRight, MessageCircle,
  Bookmark, Check, Play, FileText, ChevronLeft, Lightbulb,
  HelpCircle, Search, PenLine, Compass, List,
  Trash2, Copy, Eye, Download, GripVertical, BarChart2, MessageSquare, Edit3, Volume2, VolumeX
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';

// Dnd Kit
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Recharts & jsPDF
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

import { formatRelativeTime } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import TrailFlow from './TrailFlow';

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
    e.preventDefault(); e.stopPropagation();
    navigator.clipboard.writeText(extractText(children));
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="relative group/code rounded-xl overflow-hidden my-6 border border-slate-700/50 bg-[#0d1117] shadow-xl">
      <div className="absolute right-3 top-3 z-10">
        <button onClick={handleCopy} className="flex items-center justify-center w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 transition-all opacity-0 group-hover/code:opacity-100 backdrop-blur-sm shadow-sm" title="Copy code">
          {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
      <pre className="bg-transparent! m-0! p-5 overflow-x-auto text-[13px] font-mono leading-relaxed text-slate-50 custom-scrollbar" {...props}>{children}</pre>
    </div>
  );
}

// Sortable Node Item for Create Trail
function SortableNodeItem({ id, node, index, removeNode }: any) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
  
  return (
    <div ref={setNodeRef} style={style} className={`flex items-center gap-4 p-5 rounded-2xl border ${isDragging ? 'border-(--primary) bg-(--primary)/5 shadow-lg scale-[1.02]' : 'border-(--border-color) bg-(--bg)'} group hover:border-(--primary)/50 transition-all shadow-sm z-10 relative`}>
      <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing p-2 -ml-2 text-(--muted-fg) hover:text-(--fg) transition-colors">
        <GripVertical className="w-5 h-5" />
      </div>
      <div className="w-8 h-8 rounded-full bg-(--muted) text-(--fg) font-black flex items-center justify-center shrink-0 text-sm shadow-inner">{index + 1}</div>
      <div className="flex-1 min-w-0">
          <span className="text-[15px] font-bold text-(--fg) block truncate">{node.title}</span>
      </div>
      <button type="button" onClick={() => removeNode(index)} className="p-2.5 rounded-xl text-(--muted-fg) hover:bg-red-500/10 hover:text-red-500 transition-colors z-20">
          <X className="w-5 h-5" />
      </button>
    </div>
  );
}

interface Trail {
  id: number;
  title: string;
  description: string;
  subject_name: string | null;
  subject_color: string | null;
  difficulty: string;
  estimated_time: string;
  author_name: string;
  author_avatar?: string | null;
  node_count: number;
  created_at: string;
  created_by: number;
}

interface TrailNode {
  id: number;
  doubt_id: number;
  doubt_title: string;
  doubt_content: string;
  doubt_author: string;
  verified_answer?: string | null;
  note: string;
  sort_order: number;
}

interface TrailDetail {
  id: number;
  title: string;
  description: string;
  difficulty: string;
  estimated_time: string;
  author_name: string;
  author_avatar?: string | null;
  subject_name: string | null;
  subject_color: string | null;
  nodes: TrailNode[];
  created_by: number;
}

// Local Storage Hooks for Persistence
function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.warn('Error reading localStorage', error);
      return initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.warn('Error setting localStorage', error);
    }
  };

  return [storedValue, setValue] as const;
}

export default function TrailsView() {
  const [trails, setTrails] = useState<Trail[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Navigation State
  const [activeTab, setActiveTab] = useState<'discover' | 'my-trails'>('discover');
  
  // Modal States
  const [selectedTrail, setSelectedTrail] = useState<TrailDetail | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  
  // Current User
  const [currentUser, setCurrentUser] = useState<{id: number, role: string} | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        if (data.user) setCurrentUser(data.user);
      })
      .catch(() => {});
  }, []);

  // Persistent States
  const [savedTrails, setSavedTrails] = useLocalStorage<number[]>('noteflow_saved_trails', []);
  const [trailProgress, setTrailProgress] = useLocalStorage<Record<number, number>>('noteflow_trail_progress', {});
  const [stepNotes, setStepNotes] = useLocalStorage<Record<string, string>>('noteflow_step_notes', {});
  const [completedTrails, setCompletedTrails] = useLocalStorage<number[]>('noteflow_completed_trails', []);

  // Trail Creation Form State
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [searchDoubts, setSearchDoubts] = useState('');
  const [doubtResults, setDoubtResults] = useState<any[]>([]);
  const [selectedNodes, setSelectedNodes] = useState<{doubt_id: number; title: string; note: string}[]>([]);
  const [subjectName, setSubjectName] = useState('');
  const [subjectColor, setSubjectColor] = useState('#3b82f6'); // default blue
  const [difficulty, setDifficulty] = useState('Beginner');
  const [estimatedTime, setEstimatedTime] = useState('');
  
  // Active Trail Execution State
  const [activeStep, setActiveStep] = useState(0);
  const [isOverview, setIsOverview] = useState(true); // Step 0: The AI Overview
  const [isCompletedView, setIsCompletedView] = useState(false); // Step N: The Completion Screen
  const [currentNote, setCurrentNote] = useState('');
  const [showVerifiedAnswer, setShowVerifiedAnswer] = useState(false);
  const [noteTab, setNoteTab] = useState<'write'|'preview'>('write');
  const [descTab, setDescTab] = useState<'write'|'preview'>('write');
  const [isPlayingSpeech, setIsPlayingSpeech] = useState(false);

  // Real Data: Analytics
  const [analyticsData, setAnalyticsData] = useState<{totalViews: number; completionRate: number; totalBookmarks: number; chartData: {name: string; views: number}[]} | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Real Data: Comments
  const [nodeComments, setNodeComments] = useState<any[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  // Clear speech if unmounted or step changes
  useEffect(() => {
    return () => {
        window.speechSynthesis.cancel();
    };
  }, [activeStep]);

  const toggleSpeech = (text: string) => {
    if (isPlayingSpeech) {
        window.speechSynthesis.cancel();
        setIsPlayingSpeech(false);
    } else {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.onend = () => setIsPlayingSpeech(false);
        window.speechSynthesis.speak(utterance);
        setIsPlayingSpeech(true);
    }
  };

  // Dnd Kit Sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Fetch analytics when curator opens their own trail
  useEffect(() => {
    if (selectedTrail && currentUser && currentUser.id === selectedTrail.created_by) {
      setAnalyticsLoading(true);
      fetch(`/api/trails/${selectedTrail.id}/analytics`)
        .then(res => res.ok ? res.json() : null)
        .then(data => { if (data) setAnalyticsData(data); })
        .catch(() => {})
        .finally(() => setAnalyticsLoading(false));
    } else {
      setAnalyticsData(null);
    }
  }, [selectedTrail?.id, currentUser?.id]);

  // Fetch comments when step changes
  const fetchNodeComments = useCallback(async (trailId: number, nodeId: number) => {
    setCommentsLoading(true);
    try {
      const res = await fetch(`/api/trails/${trailId}/comments?nodeId=${nodeId}`);
      if (res.ok) {
        const data = await res.json();
        setNodeComments(data.comments || []);
      }
    } catch { setNodeComments([]); }
    finally { setCommentsLoading(false); }
  }, []);

  useEffect(() => {
    if (selectedTrail && !isOverview && !isCompletedView) {
      const node = selectedTrail.nodes[activeStep];
      if (node) fetchNodeComments(selectedTrail.id, node.id);
    }
  }, [selectedTrail?.id, activeStep, isOverview, isCompletedView, fetchNodeComments]);

  const postComment = async () => {
    if (!selectedTrail || !commentInput.trim() || postingComment) return;
    const node = selectedTrail.nodes[activeStep];
    if (!node) return;
    setPostingComment(true);
    try {
      const res = await fetch(`/api/trails/${selectedTrail.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeId: node.id, content: commentInput.trim() }),
      });
      if (res.ok) {
        setCommentInput('');
        fetchNodeComments(selectedTrail.id, node.id);
        showToast('success', 'Posted!', 'Your comment has been added.');
      }
    } catch { showToast('error', 'Failed', 'Could not post comment.'); }
    finally { setPostingComment(false); }
  };

  const { showToast } = useToast();
  const readingPaneRef = useRef<HTMLDivElement>(null);

  const fetchTrails = useCallback(async () => {
    try {
      const res = await fetch('/api/trails');
      if (res.ok) {
        const data = await res.json();
        setTrails(data.trails || []);
      }
    } catch { /* empty */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTrails(); }, [fetchTrails]);

  // Trail Interaction Methods
  const handleDeleteTrail = async (trailId: number) => {
    if (!confirm('Are you sure you want to delete this trail? This will also remove all its modules.')) return;
    try {
      const res = await fetch(`/api/trails/${trailId}`, { method: 'DELETE' });
      if (res.ok) {
        if (selectedTrail?.id === trailId) setSelectedTrail(null);
        fetchTrails();
      }
    } catch (error) {
      console.error('Failed to delete trail', error);
    }
  };

  const openTrail = async (trailId: number) => {
    try {
      const res = await fetch(`/api/trails/${trailId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedTrail(data.trail);
        
        // Auto-resume logic
        const savedProgress = trailProgress[trailId];
        if (completedTrails.includes(trailId)) {
            setIsOverview(false);
            setIsCompletedView(true);
            setActiveStep(0);
            setShowVerifiedAnswer(false);
        } else if (savedProgress !== undefined) {
            setIsOverview(false);
            setIsCompletedView(false);
            setActiveStep(savedProgress);
            setShowVerifiedAnswer(false);
            // Load note for this step
            const noteKey = `${trailId}_${savedProgress}`;
            setCurrentNote(stepNotes[noteKey] || '');
            showToast('success', 'Resumed', `Resuming at step ${savedProgress + 1}`);
        } else {
            setIsOverview(true);
            setIsCompletedView(false);
            setActiveStep(0);
            setCurrentNote('');
            setShowVerifiedAnswer(false);
        }
      }
    } catch {
      showToast('error', 'Failed to load trail', 'Please try again later.');
    }
  };

  const toggleBookmark = async (e: React.MouseEvent, trailId: number) => {
    e.stopPropagation();
    if (savedTrails.includes(trailId)) {
      setSavedTrails(savedTrails.filter(id => id !== trailId));
      showToast('info', 'Removed', 'Trail removed from My Learning map.');
    } else {
      setSavedTrails([...savedTrails, trailId]);
      showToast('success', 'Saved!', 'Trail added to My Learning map.');
    }
    // Persist to bookmarks API so it shows on the Bookmarks page
    try {
      await fetch('/api/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemType: 'TRAIL', itemId: trailId }),
      });
    } catch { /* silently fail — localStorage is the primary source */ }
  };

  const changeStep = (newStep: number) => {
    if (!selectedTrail) return;
    
    // Save current note before switching
    if (!isOverview) {
      const currentNoteKey = `${selectedTrail.id}_${activeStep}`;
      setStepNotes(prev => ({ ...prev, [currentNoteKey]: currentNote }));
    }

    setIsOverview(false);
    setIsCompletedView(false);
    setActiveStep(newStep);
    setShowVerifiedAnswer(false);
    
    // Track Progress
    setTrailProgress(prev => {
        const maxReached = Math.max(prev[selectedTrail.id] || 0, newStep);
        return { ...prev, [selectedTrail.id]: maxReached };
    });

    // Load new note
    const nextNoteKey = `${selectedTrail.id}_${newStep}`;
    setCurrentNote(stepNotes[nextNoteKey] || '');
    
    // Smooth scroll reading pane to top
    if (readingPaneRef.current) {
        readingPaneRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const completeTrail = () => {
    if (!selectedTrail) return;
    setCompletedTrails(prev => [...new Set([...prev, selectedTrail.id])]);
    setIsCompletedView(true);
    showToast('success', 'Trail Completed! 🎉', 'Amazing job. You can now download your notes or certificate.');
  };

  const exportNotes = () => {
    if (!selectedTrail) return;
    let content = `# Private Notes: ${selectedTrail.title}\n\n`;
    selectedTrail.nodes.forEach((node, idx) => {
        const note = stepNotes[`${selectedTrail.id}_${idx}`];
        if (note && note.trim()) {
            content += `## Step ${idx + 1}: ${node.doubt_title}\n${note}\n\n`;
        }
    });

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedTrail.title.replace(/\\s+/g, '_')}_Notes.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('success', 'Exported!', 'Your notes have been downloaded.');
  };

  const generateCertificate = async () => {
    if (!selectedTrail) return;
    const certElement = document.getElementById('certificate-canvas');
    if (!certElement) return;
    try {
        const canvas = await html2canvas(certElement, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('landscape', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`${selectedTrail.title.replace(/\\s+/g, '_')}_Certificate.pdf`);
        showToast('success', 'Certificate Downloaded!', 'Share it with your network.');
    } catch {
        showToast('error', 'Generation Failed', 'Could not generate certificate.');
    }
  };

  // Creation Methods
  const searchForDoubts = async (q: string) => {
    setSearchDoubts(q);
    if (q.length < 2) { setDoubtResults([]); return; }
    try {
      const res = await fetch(`/api/space/doubts?search=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setDoubtResults((data.doubts || []).slice(0, 5));
      }
    } catch { /* empty */ }
  };

  const addNode = (doubt: any) => {
    if (selectedNodes.find(n => n.doubt_id === doubt.id)) return;
    setSelectedNodes([...selectedNodes, { doubt_id: doubt.id, title: doubt.title, note: '' }]);
    setSearchDoubts('');
    setDoubtResults([]);
  };

  const handleRemix = () => {
    if (!selectedTrail) return;
    setFormTitle(`${selectedTrail.title} (Remix)`);
    setFormDesc(selectedTrail.description);
    setSubjectName(selectedTrail.subject_name || '');
    setSubjectColor(selectedTrail.subject_color || '#3b82f6');
    setDifficulty(selectedTrail.difficulty);
    setEstimatedTime(selectedTrail.estimated_time || '');
    setSelectedNodes(selectedTrail.nodes.map((n) => ({
      doubt_id: n.doubt_id,
      title: n.doubt_title,
      note: n.note || '',
    })));
    
    setSelectedTrail(null);
    setShowCreate(true);
    showToast('info', 'Remix Mode Active', 'You are now editing a copy of this trail.');
  };

  const removeNode = (idx: number) => {
    setSelectedNodes(selectedNodes.filter((_, i) => i !== idx));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const {active, over} = event;
    if (over && active.id !== over.id) {
      setSelectedNodes((items) => {
        const oldIndex = items.findIndex(item => item.doubt_id === active.id);
        const newIndex = items.findIndex(item => item.doubt_id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleCreate = async () => {
    if (!formTitle || selectedNodes.length === 0) return;
    setCreating(true);
    try {
      const res = await fetch('/api/trails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            title: formTitle, 
            description: formDesc,
            subject_name: subjectName || null,
            subject_color: subjectColor || null,
            difficulty: difficulty,
            estimated_time: estimatedTime || null,
            nodes: selectedNodes 
        })
      });
      if (res.ok) {
        showToast('success', 'Trail Published', 'Your knowledge trail is now live.');
        setShowCreate(false);
        setFormTitle('');
        setFormDesc('');
        setSubjectName('');
        setSubjectColor('#3b82f6');
        setDifficulty('Beginner');
        setEstimatedTime('');
        setSelectedNodes([]);
        fetchTrails();
      }
    } catch { 
      showToast('error', 'Creation Failed', 'Please try again.');
    } finally {
      setCreating(false);
    }
  };

  // Derived Data
  const filteredTrails = activeTab === 'discover' 
    ? trails 
    : trails.filter(t => savedTrails.includes(t.id) || (trailProgress[t.id] !== undefined) || completedTrails.includes(t.id));

  // Generates dummy concepts based on trail title/description (simulating AI)
  const generateConcepts = (trail: TrailDetail) => {
    const rawText = (trail.title + " " + trail.description + " " + trail.nodes.map(n => n.doubt_title).join(" ")).toLowerCase();
    const commonTopics = [
      "react", "hooks", "api", "database", "sql", "performance", "optimization", 
      "testing", "jest", "css", "tailwind", "auth", "security", "nextjs", "routing",
      "architecture", "patterns", "state management", "redux", "context"
    ];
    let found = commonTopics.filter(t => rawText.includes(t));
    if (found.length === 0) {
        found = ["Core Principles", "Implementation Strategies", "Best Practices", "Debugging"];
    } else if (found.length > 5) {
        found = found.slice(0, 5);
    }
    // Capitalize
    return found.map(word => word.charAt(0).toUpperCase() + word.slice(1));
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-8 space-y-8 py-8 w-full animate-in fade-in">
        <div className="w-full h-[320px] bg-(--muted)/30 rounded-[2.5rem] animate-pulse border border-(--border-color)" />
        <div className="flex flex-col sm:flex-row justify-between gap-6 mb-8 mt-4 pt-10">
            <div className="h-12 w-64 bg-(--muted)/30 animate-pulse rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 bg-(--muted)/30 animate-pulse rounded-3xl border border-(--border-color)" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-7xl mx-auto fade-in pb-16 px-4 md:px-8 space-y-8 font-sans">
      
      {/* 🚀 1. NEXT-GEN PREMIUM HERO SECTION (Adaptive Theme) */}
      <div className="relative rounded-[2.5rem] overflow-hidden bg-(--card) border border-(--border-color) shadow-[0_8px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_40px_rgba(0,0,0,0.4)]">
        {/* Abstract Animated Background */}
        <div className="absolute inset-0 z-0 opacity-80 dark:opacity-40">
           <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[70%] bg-blue-500/20 blur-[100px] rounded-full mix-blend-multiply dark:mix-blend-screen animate-pulse" style={{ animationDuration: '10s' }}></div>
           <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[70%] bg-purple-500/20 blur-[120px] rounded-full mix-blend-multiply dark:mix-blend-screen animate-pulse delay-1000" style={{ animationDuration: '7s' }}></div>
           <div className="absolute top-[20%] right-[20%] w-[30%] h-[40%] bg-emerald-500/20 blur-[90px] rounded-full mix-blend-multiply dark:mix-blend-screen animate-pulse delay-500" style={{ animationDuration: '8s' }}></div>
           {/* Subtle Grid Pattern overlay */}
           <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,var(--tw-gradient-stops))] from-(--fg) via-transparent to-transparent mix-blend-overlay"></div>
           <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080801a_1px,transparent_1px),linear-gradient(to_bottom,#8080801a_1px,transparent_1px)] bg-size-[24px_24px]"></div>
           <div className="absolute inset-0 bg-linear-to-t from-(--card) via-(--card)/90 to-transparent"></div>
        </div>

        <div className="relative z-10 px-6 sm:px-12 py-12 sm:py-16 flex flex-col lg:flex-row items-center lg:items-start gap-10 w-full mt-2 lg:mt-6">
           <div className="flex-1 text-center lg:text-left w-full relative z-10 space-y-6 lg:mt-2">
             <div className="inline-flex items-center justify-center lg:justify-start gap-3 text-sm font-bold text-(--primary) bg-(--primary)/10 px-5 py-2.5 rounded-xl border border-(--primary)/20 shadow-sm backdrop-blur-md mb-2 mx-auto lg:mx-0 transition-all cursor-default">
                <Compass className="w-5 h-5 text-(--primary) animate-pulse" /> 
                <span className="tracking-wide">Community Crafted</span>
             </div>
             
             <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-(--fg) tracking-tight drop-shadow-sm filter">
                Knowledge Trails.
             </h1>
             
             <p className="text-(--muted-fg) max-w-2xl text-[18px] leading-relaxed font-medium mx-auto lg:mx-0 mt-4 border-l-4 border-(--primary)/30 pl-4 py-0.5">
                Follow structured, community-curated learning pathways. Master complex topics step-by-step without getting lost in the noise.
             </p>
             
             <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-6">
                <button 
                  onClick={() => setShowCreate(true)} 
                  className="group px-8 py-3.5 rounded-2xl bg-(--primary) text-white text-[15px] font-bold flex items-center justify-center gap-3 transition-all duration-300 hover:scale-[1.02] shadow-[0_8px_30px_rgb(59,130,246,0.3)] hover:shadow-[0_8px_40px_rgb(59,130,246,0.4)] w-full sm:w-auto"
                >
                  Create Trail <Plus className="w-5 h-5 transition-transform duration-300 group-hover:rotate-90" />
                </button>
                <button 
                  onClick={() => setShowGuide(!showGuide)} 
                  className={`px-8 py-3.5 rounded-2xl border flex flex-1 items-center justify-center gap-2 transition-all duration-300 font-bold backdrop-blur-md w-full sm:w-auto text-[15px] ${showGuide ? 'border-(--primary) bg-(--primary)/10 text-(--primary)' : 'border-(--border-color) bg-(--muted)/40 text-(--fg) hover:bg-(--muted)/60'}`}
                >
                  <HelpCircle className="w-5 h-5" /> How It Works
                  <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${showGuide ? 'rotate-180' : ''}`} />
                </button>
             </div>
           </div>
           
           <div className="hidden lg:flex shrink-0 relative w-64 h-64 items-center justify-center group">
              <div className="absolute -inset-4 rounded-[2.5rem] bg-linear-to-tr from-blue-500 via-purple-500 to-emerald-500 opacity-20 blur-2xl group-hover:opacity-40 transition-opacity duration-700 animate-[spin_10s_linear_infinite]"></div>
              <div className="relative w-full h-full rounded-[2.5rem] bg-(--background) border-4 border-(--card) shadow-2xl overflow-hidden z-10 flex items-center justify-center">
                 <Route className="w-24 h-24 text-(--primary) opacity-90 drop-shadow-md" />
                 <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--tw-gradient-stops))] from-blue-500/10 to-transparent"></div>
              </div>
           </div>
        </div>
      </div>

      {/* How It Works — Collapsible Guide */}
      <div className={`overflow-hidden transition-all duration-500 ease-in-out ${showGuide ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0'}`}>
        <div className="glass-card p-8 md:p-10 mb-2 mt-2">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-black tracking-tight text-(--fg) flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-(--primary)/10 border border-(--primary)/20 flex items-center justify-center">
                <HelpCircle className="w-5 h-5 text-(--primary)" />
              </div>
              How Knowledge Trails Work
            </h2>
            <button onClick={() => setShowGuide(false)} className="p-2 rounded-full hover:bg-(--muted) text-(--muted-fg) transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
             {/* Step 1 */}
             <div className="relative p-6 rounded-2xl bg-(--muted)/20 border border-(--border-color) group hover:border-(--primary)/50 transition-all duration-300 shadow-sm hover:shadow-md">
               <div className="w-10 h-10 rounded-full bg-(--primary) text-white font-black text-lg flex items-center justify-center mb-5 shadow-[0_4px_20px_rgb(59,130,246,0.3)]">1</div>
               <div className="w-10 h-10 rounded-xl bg-(--bg) border border-(--border-color) flex items-center justify-center mb-4 text-(--muted-fg) group-hover:text-(--primary) transition-colors shadow-sm">
                 <Compass className="w-5 h-5" />
               </div>
               <h3 className="text-base font-bold text-(--fg) mb-2">Discover Trails</h3>
               <p className="text-[14px] text-(--muted-fg) font-medium leading-relaxed">Browse community-curated learning pathways in the Discover tab. Each trail chains related doubts into a step-by-step journey.</p>
             </div>
             
             {/* Step 2 */}
             <div className="relative p-6 rounded-2xl bg-(--muted)/20 border border-(--border-color) group hover:border-(--primary)/50 transition-all duration-300 shadow-sm hover:shadow-md">
               <div className="w-10 h-10 rounded-full bg-(--primary) text-white font-black text-lg flex items-center justify-center mb-5 shadow-[0_4px_20px_rgb(59,130,246,0.3)]">2</div>
               <div className="w-10 h-10 rounded-xl bg-(--bg) border border-(--border-color) flex items-center justify-center mb-4 text-(--muted-fg) group-hover:text-(--primary) transition-colors shadow-sm">
                 <Bookmark className="w-5 h-5" />
               </div>
               <h3 className="text-base font-bold text-(--fg) mb-2">Save & Track</h3>
               <p className="text-[14px] text-(--muted-fg) font-medium leading-relaxed">Bookmark trails you want to complete. Your progress is saved automatically - resume exactly where you left off.</p>
             </div>
             
             {/* Step 3 */}
             <div className="relative p-6 rounded-2xl bg-(--muted)/20 border border-(--border-color) group hover:border-(--primary)/50 transition-all duration-300 shadow-sm hover:shadow-md">
               <div className="w-10 h-10 rounded-full bg-(--primary) text-white font-black text-lg flex items-center justify-center mb-5 shadow-[0_4px_20px_rgb(59,130,246,0.3)]">3</div>
               <div className="w-10 h-10 rounded-xl bg-(--bg) border border-(--border-color) flex items-center justify-center mb-4 text-(--muted-fg) group-hover:text-(--primary) transition-colors shadow-sm">
                 <BookOpen className="w-5 h-5" />
               </div>
               <h3 className="text-base font-bold text-(--fg) mb-2">Follow the Path</h3>
               <p className="text-[14px] text-(--muted-fg) font-medium leading-relaxed">Open a trail to enter Course Mode. Read each doubt, absorb the curator's insights, and jot down personal notes as you go.</p>
             </div>
             
             {/* Step 4 */}
             <div className="relative p-6 rounded-2xl bg-(--muted)/20 border border-(--border-color) group hover:border-(--primary)/50 transition-all duration-300 shadow-sm hover:shadow-md">
               <div className="w-10 h-10 rounded-full bg-(--primary) text-white font-black text-lg flex items-center justify-center mb-5 shadow-[0_4px_20px_rgb(59,130,246,0.3)]">4</div>
               <div className="w-10 h-10 rounded-xl bg-(--bg) border border-(--border-color) flex items-center justify-center mb-4 text-(--muted-fg) group-hover:text-(--primary) transition-colors shadow-sm">
                 <PenLine className="w-5 h-5" />
               </div>
               <h3 className="text-base font-bold text-(--fg) mb-2">Create Your Own</h3>
               <p className="text-[14px] text-(--muted-fg) font-medium leading-relaxed">Chain community doubts into your own trail. Add a title, description, arrange steps in order, and publish for everyone.</p>
             </div>
          </div>

          <div className="mt-8 p-5 bg-(--primary)/5 border border-(--primary)/20 rounded-2xl flex items-start gap-4 shadow-sm">
            <Lightbulb className="w-5 h-5 text-(--primary) mt-0.5 shrink-0 animate-pulse" />
            <p className="text-[14px] text-(--fg) font-medium leading-relaxed">
              <strong className="text-(--primary)">Pro Tip:</strong> Switch to the "My Learning Map" tab to see all your saved, in-progress, and completed trails in one place. Your personal notes on each step are saved privately and persist across sessions.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-8 mt-4">
          <div className="flex w-full sm:w-auto bg-(--muted)/30 p-1.5 rounded-2xl border border-(--border-color) relative shadow-sm">
            {[
              { id: 'discover', icon: Compass, label: 'Discover' },
              { id: 'my-trails', icon: Bookmark, label: 'My Learning Map' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as 'discover' | 'my-trails')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 py-2.5 px-6 text-sm font-bold rounded-xl transition-all
                  ${activeTab === tab.id 
                    ? 'bg-(--bg) text-(--fg) shadow-sm border border-(--border-color)' 
                    : 'text-(--muted-fg) hover:text-(--fg) hover:bg-(--muted)/50'}
                `}
              >
                <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-(--primary)' : 'opacity-70'}`} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
          
          {activeTab === 'discover' && (
             <div className="flex items-center gap-2 px-4 py-2 bg-(--muted)/30 text-(--fg) text-xs font-semibold uppercase tracking-wider rounded-xl border border-(--border-color) shadow-sm">
                <Sparkles className="w-4 h-4 text-emerald-500" /> {trails.length} pathways available
             </div>
          )}
      </div>

      {/* Trails Grid */}
      {filteredTrails.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center py-24 text-center max-w-2xl mx-auto shadow-sm">
          <div className="w-20 h-20 rounded-4xl bg-(--muted)/30 border border-(--border-color) flex items-center justify-center mb-6">
            <Route className="w-10 h-10 text-(--muted-fg)" />
          </div>
          <h3 className="text-2xl font-black tracking-tight text-(--fg) mb-3">
            {activeTab === 'my-trails' ? 'Your Learning Map is Empty' : 'No Trails Yet'}
          </h3>
          <p className="text-(--muted-fg) text-[15px] max-w-sm mx-auto mb-8 font-medium">
            {activeTab === 'my-trails' 
                ? 'Save trails you want to complete, or start a trail to track your progress here.' 
                : 'Be the first to curate a learning sequence for the community.'
            }
          </p>
          {activeTab === 'discover' && (
              <button 
                onClick={() => setShowCreate(true)} 
                className="px-6 py-3 rounded-xl bg-(--primary) text-white font-bold inline-flex items-center gap-2 hover:opacity-90 transition-all shadow-md hover:scale-105"
                >
                <Plus className="w-4 h-4" /> Create First Trail
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTrails.map((trail, i) => {
            const isSaved = savedTrails.includes(trail.id);
            const progress = trailProgress[trail.id];
            const isCompleted = completedTrails.includes(trail.id);
            const progressPercent = isCompleted ? 100 : (progress !== undefined ? Math.round(((progress + 1) / trail.node_count) * 100) : 0);

            return (
            <div 
              key={trail.id}
              onClick={() => openTrail(trail.id)}
              className="glass-card hover:border-(--primary)/50 transition-all duration-300 cursor-pointer group flex flex-col relative overflow-hidden h-full hover:shadow-lg hover:-translate-y-1 slide-up fade-in"
              style={{ animationDelay: `${(i % 6) * 100}ms`, animationFillMode: 'both' }}
            >
              {/* Progress Bar Indicator at top */}
              {(progressPercent > 0 || isCompleted) && (
                  <div className="absolute top-0 left-0 h-1 bg-(--muted)/50 w-full z-20">
                      <div className={`h-full bg-(--primary) transition-all duration-500 shadow-[0_0_10px_var(--primary)] ${isCompleted ? 'bg-emerald-500 shadow-emerald-500' : ''}`} style={{width: `${progressPercent}%`}}></div>
                  </div>
              )}

              <div className="p-7 flex flex-col h-full bg-linear-to-b from-transparent to-(--muted)/5">
                <div className="flex items-start justify-between mb-5 relative z-10">
                  <div className="p-3 rounded-2xl bg-(--muted)/30 border border-(--border-color) text-(--fg) transition-colors group-hover:text-(--primary) group-hover:bg-(--primary)/10 group-hover:border-(--primary)/20 shadow-sm relative overflow-hidden">
                    <div className="absolute inset-0 bg-linear-to-br from-white/20 to-transparent opacity-0 group-hover:opacity-100 dark:from-white/5 transition-opacity duration-500"></div>
                    <Route className="w-5 h-5 relative z-10" />
                  </div>
                  <div className="flex items-center gap-3">
                      {trail.subject_name && (
                         <span 
                            className="text-[11px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border shadow-sm"
                            style={{ 
                                backgroundColor: trail.subject_color ? `${trail.subject_color}15` : 'var(--muted)',
                                color: trail.subject_color || 'var(--fg)',
                                borderColor: trail.subject_color ? `${trail.subject_color}30` : 'var(--border-color)'
                            }}
                         >
                            {trail.subject_name}
                         </span>
                      )}
                      <button 
                          onClick={(e) => toggleBookmark(e, trail.id)}
                          className="p-2.5 rounded-xl hover:bg-(--muted) text-(--muted-fg) hover:text-(--fg) transition-colors z-20 border border-transparent hover:border-(--border-color) shadow-sm"
                      >
                          <Bookmark className="w-4 h-4" fill={isSaved ? "currentColor" : "none"} />
                      </button>
                      {(currentUser?.id === trail.created_by || currentUser?.role === 'ADMIN') && (
                          <button
                              onClick={(e) => { e.stopPropagation(); handleDeleteTrail(trail.id); }}
                              className="p-2.5 rounded-xl hover:bg-red-500/10 text-(--muted-fg) hover:text-red-500 transition-colors z-20 border border-transparent hover:border-red-500/20 shadow-sm"
                              title="Delete Trail"
                          >
                              <Trash2 className="w-4 h-4" />
                          </button>
                      )}
                  </div>
                </div>

                <h3 className="text-xl font-black tracking-tight text-(--fg) mb-3 line-clamp-2 transition-transform duration-300 group-hover:-translate-y-0.5">{trail.title}</h3>
                <p className="text-[15px] font-medium text-(--muted-fg) line-clamp-2 mb-6 flex-1 transition-transform duration-300 group-hover:-translate-y-0.5">{trail.description}</p>
                
                <div className="flex items-center gap-3 mb-6 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-(--muted)/20 border border-(--border-color) text-[12px] font-bold text-(--muted-fg) shadow-sm uppercase tracking-wider">
                        <Route className="w-3.5 h-3.5" />
                        {trail.difficulty || 'Beginner'}
                    </span>
                    {(trail.estimated_time) && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-(--muted)/20 border border-(--border-color) text-[12px] font-bold text-(--muted-fg) shadow-sm uppercase tracking-wider">
                            <Compass className="w-3.5 h-3.5" />
                            {trail.estimated_time}
                        </span>
                    )}
                </div>

                <div className="flex items-center justify-between text-sm text-(--muted-fg) pt-5 border-t border-(--border-color)/80 mt-auto transition-opacity">
                  <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-(--muted) border border-(--border-color) flex items-center justify-center text-xs font-bold text-(--fg) shadow-sm overflow-hidden">
                        {trail.author_avatar ? (
                          <img src={trail.author_avatar} alt={trail.author_name} className="w-full h-full object-cover" />
                        ) : (
                          trail.author_name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <span className="font-bold text-[13px]">{trail.author_name}</span>
                  </div>
                  <div className="flex items-center gap-3 font-bold text-(--fg) group-hover:text-(--primary) transition-colors text-[13px] uppercase tracking-wider">
                    {isCompleted ? (
                        <span className="text-emerald-500 dark:text-emerald-400 flex items-center gap-1.5"><Check className="w-4 h-4"/> Completed</span>
                    ) : (
                        <span className="flex items-center gap-1.5">{trail.node_count} steps <ArrowRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" /></span>
                    )}
                  </div>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}
      </div>
      {/* Trail DETAIL MODAL (Course Mode) */}
      {selectedTrail && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-0 md:p-6 bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="relative w-full h-full md:h-auto md:max-h-[90vh] md:max-w-6xl bg-(--card) md:rounded-[2.5rem] shadow-2xl flex flex-col md:flex-row overflow-hidden animate-in zoom-in-95 duration-300 border border-(--border-color)">
            
            {/* Sidebar (Syllabus) */}
            <div className="w-full md:w-80 lg:w-96 bg-(--muted)/20 border-r border-(--border-color) flex flex-col shrink-0 h-[40vh] md:h-auto">
                <div className="p-6 md:p-8 border-b border-(--border-color) bg-linear-to-br from-transparent to-(--muted)/10 relative overflow-hidden shrink-0">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-(--primary)/10 rounded-full blur-2xl"></div>
                    <div className="flex items-start justify-between mb-4 relative z-10">
                        <div className="w-12 h-12 rounded-2xl bg-(--primary)/10 border border-(--primary)/20 flex items-center justify-center shadow-sm">
                            <Route className="w-6 h-6 text-(--primary)" />
                        </div>
                        <button onClick={() => setSelectedTrail(null)} className="p-2 rounded-full hover:bg-(--border-color) text-(--muted-fg) transition-colors md:hidden"><X className="w-5 h-5"/></button>
                    </div>
                    <h2 className="text-xl font-black tracking-tight text-(--fg) mb-2 relative z-10">{selectedTrail.title}</h2>
                    <div className="flex items-center gap-4 text-[13px] font-bold text-(--muted-fg) relative z-10 uppercase tracking-wider">
                        <span className="flex items-center gap-1.5"><List className="w-4 h-4"/> {selectedTrail.nodes.length} Steps</span>
                        {selectedTrail.estimated_time && <span className="flex items-center gap-1.5"><Compass className="w-4 h-4"/> {selectedTrail.estimated_time}</span>}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-2">
                    {/* The AI Overview Step */}
                    <button 
                        onClick={() => {
                            if (!isOverview) {
                                const currentNoteKey = `${selectedTrail.id}_${activeStep}`;
                                setStepNotes(prev => ({ ...prev, [currentNoteKey]: currentNote }));
                            }
                            setIsOverview(true);
                            setActiveStep(0);
                            setShowVerifiedAnswer(false);
                        }}
                        className={`w-full text-left p-4 rounded-2xl flex items-center gap-4 transition-all duration-300 group shadow-sm
                            ${isOverview 
                                ? 'bg-(--primary) text-white shadow-[0_4px_20px_rgb(59,130,246,0.3)]' 
                                : 'hover:bg-(--muted)/50 border border-transparent hover:border-(--border-color)'}
                        `}
                    >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors shadow-sm
                            ${isOverview ? 'bg-white/20 border-white/30 text-white' : 'bg-(--card) border-(--border-color) text-(--primary) group-hover:bg-(--primary)/10'}
                        `}>
                            <Sparkles className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <span className={`block text-[14px] font-bold truncate ${isOverview ? 'text-white' : 'text-(--fg)'}`}>AI Course Overview</span>
                            <span className={`block text-[12px] font-medium mt-0.5 ${isOverview ? 'text-blue-100' : 'text-(--muted-fg)'}`}>Trail Syllabus</span>
                        </div>
                    </button>

                    <div className="flex items-center gap-3 my-4 px-2">
                        <div className="flex-1 h-px bg-(--border-color)"></div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-(--muted-fg)">Trail Steps</span>
                        <div className="flex-1 h-px bg-(--border-color)"></div>
                    </div>

                    {/* Actual Trail Nodes */}
                    {selectedTrail.nodes.map((node, i) => {
                        const isUnlocked = trailProgress[selectedTrail.id] !== undefined ? trailProgress[selectedTrail.id] >= i : i === 0;
                        const isCompletedNode = trailProgress[selectedTrail.id] !== undefined ? trailProgress[selectedTrail.id] > i : false;
                        const isCurrent = !isOverview && activeStep === i;
                        const isTrailDone = completedTrails.includes(selectedTrail.id);

                        return (
                        <button 
                            key={node.id}
                            onClick={() => isUnlocked || isTrailDone ? changeStep(i) : null}
                            disabled={!isUnlocked && !isTrailDone}
                            className={`w-full text-left p-4 rounded-2xl flex items-start gap-4 transition-all duration-300 group shadow-sm relative overflow-hidden
                                ${!isUnlocked && !isTrailDone ? 'opacity-60 cursor-not-allowed bg-transparent' : 
                                    isCurrent ? 'bg-(--primary) text-white shadow-[0_4px_20px_rgb(59,130,246,0.3)]' : 'hover:bg-(--muted)/50 border border-transparent hover:border-(--border-color)'}
                            `}
                        >
                            <div className="flex flex-col items-center mt-1">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border z-10 transition-colors shadow-sm
                                    ${isCurrent ? 'bg-white text-(--primary) border-white/30 font-black' : 
                                      isCompletedNode || isTrailDone ? 'bg-emerald-500 text-white border-emerald-600' : 
                                      'bg-(--card) border-(--border-color) text-(--muted-fg) group-hover:text-(--primary)'}
                                `}>
                                    {isCompletedNode || isTrailDone ? <Check className="w-4 h-4 stroke-3" /> : <span className="text-[13px]">{i + 1}</span>}
                                </div>
                                {i < selectedTrail.nodes.length - 1 && (
                                    <div className={`w-0.5 h-full absolute top-10 ${isCompletedNode || isTrailDone ? 'bg-emerald-500/50' : 'bg-(--border-color)'}`}></div>
                                )}
                            </div>
                            <div className="flex-1 min-w-0 py-0.5">
                                <span className={`block text-[14px] font-bold line-clamp-2 ${isCurrent ? 'text-white' : 'text-(--fg)'}`}>
                                    {node.doubt_title}
                                </span>
                                {node.note && isCurrent && (
                                    <span className="inline-flex items-center gap-1 mt-2 text-[11px] font-black uppercase tracking-widest bg-white/20 px-2 py-1 rounded text-white"><FileText className="w-3 h-3"/> Personal Note</span>
                                )}
                            </div>
                        </button>
                        );
                    })}
                </div>
            </div>

            {/* Main Reading/Interaction Pane */}
            <div className="flex-1 flex flex-col bg-(--card) h-[60vh] md:h-auto overflow-hidden relative">
                {/* Mobile Header overlay */}
                <div className="md:hidden absolute top-0 left-0 right-0 p-4 bg-linear-to-b from-(--card) to-transparent z-10 flex justify-end pointer-events-none">
                    <button onClick={() => setSelectedTrail(null)} className="p-2 rounded-full bg-(--muted)/80 text-(--fg) backdrop-blur-md pointer-events-auto shadow-sm"><X className="w-5 h-5"/></button>
                </div>
                
                <div ref={readingPaneRef} className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-12 lg:p-16">
                    {isCompletedView ? (
                        <div className="max-w-3xl mx-auto flex flex-col items-center justify-center h-full text-center space-y-8 animate-in fade-in zoom-in-95 duration-500 py-10">
                            <div className="w-24 h-24 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center shadow-[0_0_40px_rgba(16,185,129,0.3)]">
                                <Check className="w-12 h-12 stroke-3" />
                            </div>
                            <h2 className="text-4xl md:text-5xl font-black text-(--fg) tracking-tight">Trail Conquered!</h2>
                            <p className="text-[18px] text-(--muted-fg) font-medium max-w-xl">You've successfully completed the <strong className="text-(--primary)">{selectedTrail.title}</strong> learning pathway. Great job!</p>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg mt-8">
                                <button onClick={exportNotes} className="p-5 rounded-2xl bg-(--muted)/20 border border-(--border-color) hover:border-(--primary)/50 transition-all flex flex-col items-center gap-3 group">
                                    <FileText className="w-8 h-8 text-(--primary) group-hover:scale-110 transition-transform" />
                                    <span className="font-bold text-[15px] text-(--fg)">Download My Notes</span>
                                    <span className="text-[12px] font-medium text-(--muted-fg)">Compiled Markdown Guide</span>
                                </button>
                                <button onClick={generateCertificate} className="p-5 rounded-2xl bg-(--muted)/20 border border-(--border-color) hover:border-emerald-500/50 transition-all flex flex-col items-center gap-3 group">
                                    <Download className="w-8 h-8 text-emerald-500 group-hover:scale-110 transition-transform" />
                                    <span className="font-bold text-[15px] text-(--fg)">Get Certificate</span>
                                    <span className="text-[12px] font-medium text-(--muted-fg)">Official PDF Proof</span>
                                </button>
                            </div>
                            
                            {/* Hidden Canvas Element for PDF Generation */}
                            <div className="absolute top-[-9999px] left-[-9999px]">
                                <div id="certificate-canvas" className="w-[1122px] h-[793px] bg-white border-20 border-emerald-900 p-[40px] flex flex-col items-center justify-center font-sans text-emerald-950 relative overflow-hidden">
                                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#10b98110_0%,transparent_100%)]"></div>
                                    <div className="w-full h-full border-4 border-dashed border-emerald-900/30 p-[40px] flex flex-col items-center justify-center text-center relative z-10">
                                        <h5 className="text-[20px] font-bold tracking-[6px] uppercase text-emerald-700/80 mb-6">Certificate of Completion</h5>
                                        <h1 className="text-[80px] font-black tracking-tight leading-none mb-10 text-emerald-950">Knowledge <span className="text-emerald-600">Trails</span></h1>
                                        <p className="text-[24px] text-emerald-900/70 mb-8 max-w-2xl font-medium">This is to signify that you</p>
                                        <p className="text-[24px] text-emerald-900/70 mb-4 font-medium">have successfully grasped all concepts in</p>
                                        <h3 className="text-[36px] font-black text-emerald-950 mb-16 px-10 max-w-4xl">{selectedTrail.title}</h3>
                                        <div className="flex items-center justify-between w-full max-w-3xl mt-auto pt-8 border-t-2 border-emerald-900/10">
                                            <div className="text-left">
                                                <p className="text-[16px] text-emerald-900/50 font-bold uppercase tracking-widest">Date</p>
                                                <p className="text-[20px] font-black">{new Date().toLocaleDateString()}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-[16px] text-emerald-900/50 font-bold uppercase tracking-widest">Curator</p>
                                                <p className="text-[20px] font-black">{selectedTrail.author_name}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <button onClick={() => setSelectedTrail(null)} className="mt-8 px-8 py-3.5 rounded-2xl bg-(--fg) text-(--bg) font-bold text-[15px] hover:opacity-90 transition-all">Back to Dashboard</button>
                        </div>
                    ) : isOverview ? (
                        <div className="max-w-3xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-(--primary)/10 text-(--primary) text-[12px] font-black uppercase tracking-widest border border-(--primary)/20 shadow-sm">
                                <Sparkles className="w-4 h-4 animate-pulse" /> Trail AI Overview
                            </div>
                            
                            <div>
                                <h1 className="text-4xl md:text-5xl font-black text-(--fg) tracking-tight mb-4 drop-shadow-sm">{selectedTrail.title}</h1>
                                <p className="text-[18px] text-(--muted-fg) leading-relaxed font-medium">{selectedTrail.description}</p>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="p-5 rounded-2xl bg-(--muted)/20 border border-(--border-color) shadow-inner flex flex-col gap-2">
                                    <span className="text-[11px] font-black uppercase tracking-widest text-(--muted-fg)">Difficulty</span>
                                    <span className="font-bold text-(--fg) text-lg">{selectedTrail.difficulty || 'Beginner'}</span>
                                </div>
                                <div className="p-5 rounded-2xl bg-(--muted)/20 border border-(--border-color) shadow-inner flex flex-col gap-2">
                                    <span className="text-[11px] font-black uppercase tracking-widest text-(--muted-fg)">Estimated</span>
                                    <span className="font-bold text-(--fg) text-lg">{selectedTrail.estimated_time || '2 Hours'}</span>
                                </div>
                                <div className="p-5 rounded-2xl bg-(--muted)/20 border border-(--border-color) shadow-inner flex flex-col gap-2">
                                    <span className="text-[11px] font-black uppercase tracking-widest text-(--muted-fg)">Steps</span>
                                    <span className="font-bold text-(--fg) text-lg">{selectedTrail.nodes.length} Nodes</span>
                                </div>
                                <div className="p-5 rounded-2xl bg-(--muted)/20 border border-(--border-color) shadow-inner flex flex-col gap-2">
                                    <span className="text-[11px] font-black uppercase tracking-widest text-(--muted-fg)">Author</span>
                                    <span className="font-bold text-(--primary) truncate text-lg">@{selectedTrail.author_name}</span>
                                </div>
                            </div>

                            <div className="space-y-6">
                                <h3 className="text-xl font-black text-(--fg) flex items-center gap-2"><Route className="w-6 h-6 text-(--primary)"/> Concepts Covered</h3>
                                <div className="flex flex-wrap gap-2.5">
                                    {generateConcepts(selectedTrail).map((concept, idx) => (
                                        <div key={idx} className="px-5 py-2.5 rounded-xl bg-(--muted)/40 text-[14px] font-bold text-(--fg) border border-(--border-color) shadow-sm hover:border-(--primary)/50 transition-colors cursor-default">
                                            {concept}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {currentUser?.id === selectedTrail.created_by && (
                                <div className="space-y-6 bg-blue-500/5 border border-blue-500/20 p-6 md:p-8 rounded-3xl mb-8 mt-10">
                                    <h3 className="text-xl font-black text-(--fg) flex items-center gap-2"><BarChart2 className="w-6 h-6 text-(--primary)"/> Curator Analytics</h3>
                                    {analyticsLoading ? (
                                        <div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-(--muted-fg)" /></div>
                                    ) : analyticsData ? (
                                        <>
                                            <div className="grid grid-cols-3 gap-4 mb-6">
                                                <div className="p-4 rounded-2xl bg-(--card) border border-(--border-color) shadow-sm text-center">
                                                    <p className="text-[24px] font-black text-(--primary)">{analyticsData.totalViews.toLocaleString()}</p>
                                                    <p className="text-[12px] font-bold text-(--muted-fg) uppercase">Total Views</p>
                                                </div>
                                                <div className="p-4 rounded-2xl bg-(--card) border border-(--border-color) shadow-sm text-center">
                                                    <p className="text-[24px] font-black text-emerald-500">{analyticsData.completionRate}%</p>
                                                    <p className="text-[12px] font-bold text-(--muted-fg) uppercase">Completion</p>
                                                </div>
                                                <div className="p-4 rounded-2xl bg-(--card) border border-(--border-color) shadow-sm text-center">
                                                    <p className="text-[24px] font-black text-purple-500">{analyticsData.totalBookmarks.toLocaleString()}</p>
                                                    <p className="text-[12px] font-bold text-(--muted-fg) uppercase">Bookmarks</p>
                                                </div>
                                            </div>
                                            <div className="h-48 w-full mt-4">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <BarChart data={analyticsData.chartData}>
                                                        <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                                        <RechartsTooltip cursor={{fill: 'transparent'}} contentStyle={{backgroundColor: '#000', borderRadius: '12px', border: 'none'}} />
                                                        <Bar dataKey="views" fill="#3b82f6" radius={[4,4,0,0]} />
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </>
                                    ) : (
                                        <p className="text-(--muted-fg) text-sm font-medium py-4">No analytics data available yet. Views will appear as learners visit your trail.</p>
                                    )}
                                </div>
                            )}

                            <div className="space-y-6 mt-10">
                                <h3 className="text-xl font-black text-(--fg) flex items-center gap-2"><Sparkles className="w-6 h-6 text-yellow-500"/> Skill Tree Sequence</h3>
                                <div className="w-full h-[500px]">
                                    <TrailFlow 
                                        trail={selectedTrail} 
                                        activeStep={activeStep} 
                                        trailProgress={trailProgress} 
                                        completedTrails={completedTrails} 
                                        changeStep={changeStep} 
                                        isOverview={isOverview} 
                                    />
                                </div>
                            </div>

                            <div className="pt-10 border-t border-(--border-color) flex flex-col sm:flex-row justify-between items-center gap-4">
                                <button 
                                    onClick={handleRemix}
                                    className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-(--muted)/20 text-(--fg) font-bold text-[15px] hover:bg-(--muted)/40 transition-all flex items-center justify-center gap-3 border border-(--border-color)"
                                >
                                    <Edit3 className="w-5 h-5" /> Remix Path
                                </button>
                                <button 
                                    onClick={() => changeStep(0)}
                                    className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-(--primary) text-white font-bold text-[16px] shadow-[0_8px_30px_rgb(59,130,246,0.3)] hover:opacity-90 transition-all hover:scale-105 flex items-center justify-center gap-3 tracking-wide"
                                >
                                    Start Trail <Play className="w-5 h-5 fill-current" />
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="max-w-3xl mx-auto flex flex-col h-full animate-in slide-in-from-right-4 duration-500">
                            <div className="mb-6 flex items-center justify-between text-[12px] font-black uppercase tracking-widest text-(--muted-fg)">
                                <span className="flex items-center gap-1.5"><Route className="w-4 h-4"/> Step {activeStep + 1} of {selectedTrail.nodes.length}</span>
                                <button 
                                    onClick={() => toggleSpeech(selectedTrail.nodes[activeStep].doubt_content)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all ${isPlayingSpeech ? 'bg-(--primary)/10 text-(--primary) border-(--primary)/30 shadow-inner' : 'bg-transparent text-(--muted-fg) border-(--border-color) hover:text-(--fg) hover:bg-(--muted)/20'}`}
                                >
                                    {isPlayingSpeech ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                    {isPlayingSpeech ? 'Stop' : 'Listen'}
                                </button>
                            </div>

                            <h2 className="text-3xl font-black text-(--fg) tracking-tight mb-8 leading-tight drop-shadow-sm">
                                {selectedTrail.nodes[activeStep].doubt_title}
                            </h2>

                            <div className="prose prose-zinc dark:prose-invert max-w-none text-[16px] leading-relaxed font-medium mb-10 pb-8 border-b border-(--border-color)">
                                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={{ pre: PreBlock }}>
                                    {selectedTrail.nodes[activeStep].doubt_content}
                                </ReactMarkdown>
                            </div>
                            
                            {/* Toggleable Verified Answer Section */}
                            {selectedTrail.nodes[activeStep].verified_answer && (
                                <div className="mb-10">
                                    <button 
                                        onClick={() => setShowVerifiedAnswer(!showVerifiedAnswer)}
                                        className={`w-full p-5 rounded-2xl border flex items-center justify-between font-bold text-[15px] transition-all shadow-sm ${showVerifiedAnswer ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400' : 'bg-(--muted)/30 border-(--border-color) text-(--fg) hover:bg-(--muted)/50'}`}
                                    >
                                        <span className="flex items-center gap-3"><Check className="w-5 h-5"/> View Verified Solution</span>
                                        <ChevronDown className={`w-5 h-5 transition-transform duration-300 ${showVerifiedAnswer ? 'rotate-180' : ''}`} />
                                    </button>
                                    
                                    <div className={`overflow-hidden transition-all duration-500 ease-in-out ${showVerifiedAnswer ? 'max-h-[2000px] opacity-100 mt-4' : 'max-h-0 opacity-0 mt-0'}`}>
                                        <div className="p-6 md:p-8 rounded-3xl bg-emerald-500/5 border border-emerald-500/20 prose prose-zinc dark:prose-invert max-w-none text-[15px]">
                                            <div className="text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-4 flex items-center gap-2"><Sparkles className="w-4 h-4"/> Curator's Note</div>
                                            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={{ pre: PreBlock }}>
                                                {selectedTrail.nodes[activeStep].verified_answer}
                                            </ReactMarkdown>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Personal Notes Box w/ Dual-Tab Editor */}
                            <div className="mt-auto pt-6 mb-8 group/notes">
                                <div className="flex items-center justify-between mb-3 border-b border-(--border-color) pb-2">
                                    <label className="text-[12px] font-black text-(--fg) uppercase tracking-widest flex items-center gap-2">
                                        <FileText className="w-4 h-4 text-(--primary)"/> My Private Notes for this step
                                    </label>
                                    <div className="flex bg-(--muted)/30 p-1 rounded-lg border border-(--border-color)">
                                        <button 
                                            onClick={() => setNoteTab('write')} 
                                            className={`px-3 py-1.5 text-xs font-bold rounded-md flex items-center gap-1.5 transition-all ${noteTab === 'write' ? 'bg-white text-(--fg) shadow-sm border border-(--border-color)' : 'text-(--muted-fg) hover:text-(--fg)'}`}
                                        >
                                            <Edit3 className="w-3.5 h-3.5" /> Write
                                        </button>
                                        <button 
                                            onClick={() => setNoteTab('preview')} 
                                            className={`px-3 py-1.5 text-xs font-bold rounded-md flex items-center gap-1.5 transition-all ${noteTab === 'preview' ? 'bg-white text-(--fg) shadow-sm border border-(--border-color)' : 'text-(--muted-fg) hover:text-(--fg)'}`}
                                        >
                                            <Eye className="w-3.5 h-3.5" /> Preview
                                        </button>
                                    </div>
                                </div>
                                
                                {noteTab === 'write' ? (
                                    <textarea 
                                        value={currentNote}
                                        onChange={(e) => setCurrentNote(e.target.value)}
                                        onInput={(e) => { e.currentTarget.style.height = '128px'; e.currentTarget.style.height = Math.max(128, e.currentTarget.scrollHeight) + 'px'; }}
                                        placeholder="Jot down key takeaways, specific syntax, or your own thoughts (Markdown supported)..."
                                        className="w-full min-h-[128px] p-5 rounded-2xl bg-(--muted)/20 border border-(--border-color) focus:border-(--primary) outline-none resize-y text-[14px] font-medium transition-all shadow-inner placeholder:text-(--muted-fg)/50 custom-scrollbar"
                                    />
                                ) : (
                                    <div className="w-full min-h-[128px] p-5 rounded-2xl bg-(--muted)/20 border border-(--border-color) shadow-inner prose prose-zinc dark:prose-invert max-w-none text-[14px]">
                                        {currentNote.trim() ? (
                                            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={{ pre: PreBlock }}>{currentNote}</ReactMarkdown>
                                        ) : (
                                            <span className="text-(--muted-fg) italic">Nothing to preview. Switch to Write mode to add notes.</span>
                                        )}
                                    </div>
                                )}
                                <div className="text-[11px] font-bold text-(--muted-fg) mt-2 flex items-center justify-end gap-1.5 uppercase tracking-wider opacity-0 group-hover/notes:opacity-100 transition-opacity">
                                    <Check className="w-3.5 h-3.5"/> Auto-saved continuously
                                </div>
                            </div>
                            
                            {/* In-Line Community Discussions */}
                            <div className="mt-8 pt-8 border-t border-(--border-color)">
                                <h3 className="text-[16px] font-black text-(--fg) flex items-center gap-2 mb-6">
                                    <MessageSquare className="w-5 h-5 text-(--primary)"/> Community Step Discussion
                                </h3>
                                {commentsLoading ? (
                                    <div className="flex items-center justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-(--muted-fg)" /></div>
                                ) : nodeComments.length > 0 ? (
                                    <div className="space-y-4">
                                        {nodeComments.map((comment: any) => (
                                            <div key={comment.id}>
                                                <div className="p-5 rounded-2xl bg-(--card) border border-(--border-color) flex gap-4">
                                                    <div className="w-8 h-8 rounded-full bg-(--primary)/20 text-(--primary) flex items-center justify-center font-bold text-xs shrink-0 mt-1">
                                                        {comment.author_name?.[0]?.toUpperCase() || '?'}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                                                            <span className="font-bold text-[13px] text-(--fg)">{comment.author_name}</span>
                                                            {comment.user_id === selectedTrail.created_by && (
                                                                <span className="text-[10px] bg-(--primary)/10 text-(--primary) px-2 py-0.5 rounded border border-(--primary)/20 font-bold uppercase tracking-widest">Author</span>
                                                            )}
                                                            <span className="text-[11px] font-bold text-(--muted-fg)">{formatRelativeTime(comment.created_at)}</span>
                                                        </div>
                                                        <p className="text-[14px] text-(--muted-fg) font-medium">{comment.content}</p>
                                                    </div>
                                                </div>
                                                {/* Replies */}
                                                {comment.replies?.map((reply: any) => (
                                                    <div key={reply.id} className="p-5 rounded-2xl bg-(--card) border border-(--border-color) flex gap-4 ml-8 mt-2 relative before:absolute before:-left-4 before:top-4 before:w-4 before:h-px before:bg-(--border-color)">
                                                        <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center font-bold text-xs shrink-0 mt-1">
                                                            {reply.author_name?.[0]?.toUpperCase() || '?'}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                                                                <span className="font-bold text-[13px] text-(--fg)">{reply.author_name}</span>
                                                                {reply.user_id === selectedTrail.created_by && (
                                                                    <span className="text-[10px] bg-(--primary)/10 text-(--primary) px-2 py-0.5 rounded border border-(--primary)/20 font-bold uppercase tracking-widest">Author</span>
                                                                )}
                                                                <span className="text-[11px] font-bold text-(--muted-fg)">{formatRelativeTime(reply.created_at)}</span>
                                                            </div>
                                                            <p className="text-[14px] text-(--muted-fg) font-medium">{reply.content}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-(--muted-fg) text-sm font-medium py-4 text-center">No comments yet. Be the first to discuss this step!</p>
                                )}
                                <div className="mt-6 flex gap-3">
                                    <div className="w-10 h-10 rounded-full bg-(--primary)/20 text-(--primary) border border-(--border-color) flex items-center justify-center shrink-0 shadow-sm mt-0.5 font-bold text-xs">
                                        {currentUser?.id ? (currentUser as any).name?.[0]?.toUpperCase() || 'Y' : 'Y'}
                                    </div>
                                    <div className="flex-1 relative">
                                        <input 
                                            value={commentInput}
                                            onChange={e => setCommentInput(e.target.value)}
                                            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); postComment(); }}}
                                            placeholder="Ask a question or add a tip for this step..." 
                                            className="w-full pl-5 pr-12 py-3.5 rounded-2xl bg-(--muted)/20 border border-(--border-color) focus:border-(--primary) outline-none text-[14px] font-medium transition-all shadow-inner" 
                                        />
                                        <button 
                                            onClick={postComment} 
                                            disabled={postingComment || !commentInput.trim()}
                                            className="absolute right-2 top-2 p-1.5 rounded-xl bg-(--primary) text-white hover:opacity-90 transition-all disabled:opacity-50"
                                        >
                                            {postingComment ? <Loader2 className="w-4 h-4 animate-spin"/> : <ArrowRight className="w-4 h-4"/>}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Next/Prev Navigation Footer */}
                {!isCompletedView && (
                    <div className="p-6 md:px-12 py-5 border-t border-(--border-color) bg-(--muted)/10 shrink-0">
                       <div className="max-w-3xl mx-auto flex items-center justify-between">
                            {!isOverview ? (
                                <button 
                                    onClick={() => activeStep > 0 ? changeStep(activeStep - 1) : changeStep(0)}
                                    className="px-6 py-3 rounded-2xl hover:bg-(--muted) text-(--fg) font-bold text-[14px] transition-colors flex items-center gap-2 border border-transparent hover:border-(--border-color) shadow-sm"
                                >
                                    <ChevronLeft className="w-5 h-5" /> Previous
                                </button>
                            ) : <div></div>}

                            {!isOverview && activeStep < selectedTrail.nodes.length - 1 ? (
                                <button 
                                    onClick={() => changeStep(activeStep + 1)}
                                    className="px-8 py-3.5 rounded-2xl bg-(--fg) text-(--bg) font-bold text-[15px] hover:opacity-90 transition-all hover:scale-105 flex items-center gap-2 shadow-xl"
                                >
                                    Continue to Next Step <ArrowRight className="w-5 h-5" />
                                </button>
                            ) : !isOverview && activeStep === selectedTrail.nodes.length - 1 ? (
                                <button 
                                    onClick={completeTrail}
                                    className="px-8 py-3.5 rounded-2xl bg-emerald-500 text-white font-bold text-[15px] shadow-[0_8px_30px_rgb(16,185,129,0.3)] hover:opacity-90 transition-all hover:scale-105 flex items-center gap-3 tracking-wide"
                                >
                                    Complete Trail <Check className="w-5 h-5 stroke-3" />
                                </button>
                            ) : null}
                       </div>
                    </div>
                )}
            </div>
            
          </div>
        </div>
      )}

      {/* CREATE TRAIL MODAL (Streamlined & Minimalist) */}
      {showCreate && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4 sm:p-6">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-300" onClick={() => setShowCreate(false)} />
          <div className="relative z-10 w-full max-w-3xl bg-(--card) rounded-[2.5rem]! shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 border border-(--border-color)">
            <div className="flex items-center justify-between p-6 md:p-10 border-b border-(--border-color) shrink-0 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-(--primary)/10 rounded-full blur-3xl mix-blend-screen pointer-events-none"></div>
              <div className="flex items-center gap-4 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-(--primary)/10 border border-(--primary)/20 flex items-center justify-center shadow-sm">
                  <Route className="w-7 h-7 text-(--primary)" />
                </div>
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-(--fg)">Create Pathway</h2>
                  <p className="text-[13px] font-bold text-(--muted-fg) mt-1">Curate a step-by-step learning journey</p>
                </div>
              </div>
              <button onClick={() => setShowCreate(false)} className="p-2 rounded-full hover:bg-(--muted) text-(--muted-fg) transition-colors relative z-10"><X className="w-6 h-6" /></button>
            </div>
            
            <div className="p-6 md:p-10 overflow-y-auto custom-scrollbar flex-1 space-y-8 bg-linear-to-b from-transparent to-(--muted)/5">
              <div className="space-y-2">
                <label className="text-[11px] font-black text-(--muted-fg) uppercase tracking-widest ml-1">Trail Title</label>
                <input 
                    value={formTitle} 
                    onChange={e => setFormTitle(e.target.value)} 
                    placeholder="e.g. Master React Hooks in 5 Steps" 
                    className="w-full px-6 py-4 rounded-2xl bg-(--muted)/10 border border-(--border-color) focus:border-(--primary) focus:ring-1 focus:ring-(--primary) outline-none text-[16px] font-bold text-(--fg) placeholder:text-(--muted-fg) transition-all shadow-inner" 
                />
              </div>
              <div className="space-y-2 relative group/desc">
                <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-black text-(--muted-fg) uppercase tracking-widest ml-1">Description</label>
                    <div className="flex bg-(--muted)/30 p-1 rounded-lg border border-(--border-color)">
                        <button type="button" onClick={() => setDescTab('write')} className={`px-2 py-1 text-[10px] font-bold rounded-md flex items-center gap-1 transition-all ${descTab === 'write' ? 'bg-white text-(--fg) shadow-sm' : 'text-(--muted-fg) hover:text-(--fg)'}`}><Edit3 className="w-3 h-3"/> Write</button>
                        <button type="button" onClick={() => setDescTab('preview')} className={`px-2 py-1 text-[10px] font-bold rounded-md flex items-center gap-1 transition-all ${descTab === 'preview' ? 'bg-white text-(--fg) shadow-sm' : 'text-(--muted-fg) hover:text-(--fg)'}`}><Eye className="w-3 h-3"/> Preview</button>
                    </div>
                </div>
                {descTab === 'write' ? (
                    <textarea 
                        value={formDesc} 
                        onChange={e => setFormDesc(e.target.value)} 
                        onInput={(e) => { e.currentTarget.style.height = '64px'; e.currentTarget.style.height = Math.max(64, e.currentTarget.scrollHeight) + 'px'; }}
                        placeholder="What specific skills will learners gain? (Markdown supported)" 
                        className="w-full px-6 py-4 rounded-2xl bg-(--muted)/10 border border-(--border-color) focus:border-(--primary) focus:ring-1 focus:ring-(--primary) outline-none text-[15px] font-medium text-(--fg) placeholder:text-(--muted-fg) transition-all resize-y shadow-inner min-h-[64px]" 
                    />
                ) : (
                    <div className="w-full px-6 py-4 rounded-2xl bg-(--muted)/10 border border-(--border-color) shadow-inner prose prose-zinc dark:prose-invert max-w-none text-[15px] min-h-[64px] custom-scrollbar">
                        {formDesc.trim() ? <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={{ pre: PreBlock }}>{formDesc}</ReactMarkdown> : <span className="text-(--muted-fg) italic">Nothing to preview.</span>}
                    </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2">
                    <label className="text-[11px] font-black text-(--muted-fg) uppercase tracking-widest ml-1">Subject (Optional)</label>
                    <input 
                        value={subjectName} 
                        onChange={e => setSubjectName(e.target.value)} 
                        placeholder="e.g. React, Physics, History..." 
                        className="w-full px-6 py-4 rounded-2xl bg-(--muted)/10 border border-(--border-color) focus:border-(--primary) focus:ring-1 focus:ring-(--primary) outline-none text-[15px] font-bold text-(--fg) placeholder:text-(--muted-fg) transition-all shadow-inner" 
                    />
                 </div>
                 <div className="space-y-2 flex flex-col">
                    <label className="text-[11px] font-black text-(--muted-fg) uppercase tracking-widest ml-1">Subject Color</label>
                    <div className="flex-1 flex items-center gap-3 px-6 py-2 rounded-2xl bg-(--muted)/10 border border-(--border-color) shadow-inner h-[58px]">
                        <input 
                            type="color"
                            value={subjectColor} 
                            onChange={e => setSubjectColor(e.target.value)} 
                            className="bg-transparent w-8 h-8 rounded cursor-pointer border-0 p-0 shadow-sm"
                        />
                        <span className="text-[13px] font-bold text-(--fg) uppercase">{subjectColor}</span>
                    </div>
                 </div>
                 
                 <div className="space-y-2">
                    <label className="text-[11px] font-black text-(--muted-fg) uppercase tracking-widest ml-1">Difficulty Level</label>
                    <select 
                        value={difficulty} 
                        onChange={e => setDifficulty(e.target.value)} 
                        className="w-full px-6 py-4 rounded-2xl bg-(--muted)/10 border border-(--border-color) focus:border-(--primary) focus:ring-1 focus:ring-(--primary) outline-none text-[15px] font-bold text-(--fg) transition-all shadow-inner cursor-pointer appearance-none"
                    >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                    </select>
                 </div>
                 <div className="space-y-2">
                    <label className="text-[11px] font-black text-(--muted-fg) uppercase tracking-widest ml-1">Estimated Time (Optional)</label>
                    <input 
                        value={estimatedTime} 
                        onChange={e => setEstimatedTime(e.target.value)} 
                        placeholder="e.g. 30 mins, 2 hours..." 
                        className="w-full px-6 py-4 rounded-2xl bg-(--muted)/10 border border-(--border-color) focus:border-(--primary) focus:ring-1 focus:ring-(--primary) outline-none text-[15px] font-bold text-(--fg) placeholder:text-(--muted-fg) transition-all shadow-inner" 
                    />
                 </div>
              </div>
              
              <div className="p-6 md:p-8 bg-(--muted)/10 border-2 border-dashed border-(--border-color) rounded-4xl">
                <label className="text-[11px] font-black text-(--fg) uppercase tracking-widest mb-4 flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-(--primary)"/> Add Doubts to Trail
                </label>
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                      <Search className="text-(--muted-fg) w-4 h-4" />
                    </div>
                    <input 
                        value={searchDoubts} 
                        onChange={e => searchForDoubts(e.target.value)} 
                        placeholder="Search community doubts by title..." 
                        className="w-full pl-12 pr-5 py-4 rounded-xl bg-(--bg) border border-(--border-color) focus:border-(--primary) outline-none text-[15px] font-medium text-(--fg) transition-colors shadow-sm" 
                    />
                    {doubtResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-2 border border-(--border-color) rounded-2xl overflow-hidden bg-(--card) shadow-2xl z-20 max-h-64 overflow-y-auto">
                        {doubtResults.map(d => (
                        <button key={d.id} onClick={() => addNode(d)} className="w-full px-6 py-4 text-left hover:bg-(--muted)/50 transition-colors flex items-start gap-4 border-b last:border-b-0 border-(--border-color)">
                            <div className="w-8 h-8 rounded-full bg-(--primary)/10 flex items-center justify-center shrink-0 mt-1">
                                <Plus className="w-4 h-4 text-(--primary)" />
                            </div>
                            <div>
                                <span className="block text-[15px] font-bold text-(--fg)">{d.title}</span>
                                <span className="block text-[13px] font-medium text-(--muted-fg) truncate mt-1">{d.content_preview || "Community doubt"}</span>
                            </div>
                        </button>
                        ))}
                    </div>
                    )}
                </div>
              </div>

              {selectedNodes.length > 0 && (
                <div className="space-y-4">
                  <label className="text-[11px] font-black text-(--muted-fg) uppercase tracking-widest flex items-center gap-2 ml-1">
                    <span className="w-5 h-5 rounded-md bg-(--primary)/20 text-(--primary) flex items-center justify-center text-[10px]">{selectedNodes.length}</span>
                    Trail Sequence Steps
                  </label>
                  <div className="space-y-3">
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                      <SortableContext items={selectedNodes.map(n => n.doubt_id)} strategy={verticalListSortingStrategy}>
                        {selectedNodes.map((node, index) => (
                          <SortableNodeItem key={node.doubt_id} id={node.doubt_id} node={node} index={index} removeNode={removeNode} />
                        ))}
                      </SortableContext>
                    </DndContext>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 md:px-10 md:py-8 border-t border-(--border-color) bg-(--muted)/30 shrink-0 flex justify-end gap-4">
                <button type="button" onClick={() => setShowCreate(false)} className="px-6 py-3 font-bold rounded-xl hover:bg-(--muted)/50 text-(--muted-fg) transition-colors">
                  Cancel
                </button>
                <button 
                    onClick={handleCreate} 
                    disabled={creating || !formTitle || selectedNodes.length === 0} 
                    className="px-8 py-3 rounded-xl bg-(--primary) text-white font-bold text-[15px] hover:opacity-90 disabled:opacity-50 disabled:hover:opacity-50 transition-all shadow-[0_4px_15px_rgb(59,130,246,0.3)] flex items-center justify-center gap-2"
                >
                    {creating ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Publish Trail'}
                </button>
            </div>
          </div>
        </div>
      )}

    </>
  );
}
