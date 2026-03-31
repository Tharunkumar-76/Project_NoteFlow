'use client';

import { useState, useEffect, useRef, use } from 'react';
import { useRouter, notFound } from 'next/navigation';
import {
  ArrowLeft,
  Bot,
  Send,
  Sparkles,
  FileText,
  Download,
  BookOpen,
  FileSearch,
  BookOpenCheck,
  BrainCircuit,
  HelpCircle
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useToast } from '@/components/ui/toast';
import { Panel, Group, Separator } from 'react-resizable-panels';
import BookmarkButton from '@/components/ui/BookmarkButton';
import MarkLearnedButton from '@/components/ui/MarkLearnedButton';
import PdfViewer from '@/components/ui/PdfViewer';

interface QuestionPaper {
  id: number;
  title: string;
  exam_type: string;
  year: number;
  file_url: string;
  has_solution: boolean;
  subject_id: number;
  course_code: string;
  subject_name: string;
  uploader_name: string;
  uploaded_by: number;
  created_at: string;
}

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  sources?: { content: string; similarity: number }[];
  loading?: boolean;
}

export default function PaperDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = use(params);
  const router = useRouter();
  const { showToast } = useToast();
  
  const [paper, setPaper] = useState<QuestionPaper | null>(null);
  const [loading, setLoading] = useState(true);

  // Doubt Solver State
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [asking, setAsking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchPaper = async () => {
      try {
        const res = await fetch(`/api/papers/${unwrappedParams.id}`);
        const data = await res.json();
        if (!cancelled && data.paper) {
          setPaper(data.paper);
          
          fetch('/api/activity/log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ actionType: 'VIEW_PAPER', itemId: parseInt(unwrappedParams.id, 10), durationSeconds: 60 })
          }).catch(() => {});
        }
      } catch (err) {
        console.error(err);
        showToast('error', 'Failed to load paper', 'Could not load the requested past paper.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchPaper();
    return () => { cancelled = true; };
  }, [unwrappedParams.id, showToast]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleComingSoon = (feature: string) => {
    showToast('info', 'Coming Soon', `${feature} will be available in a future update!`);
  };

  const handleSend = async () => {
    if (!input.trim() || !paper || asking) return;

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
      // Reusing the doubts ask endpoint with the context of the subject/paper
      const res = await fetch('/api/doubts/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          subjectId: paper.subject_id,
          courseCode: paper.course_code,
          // Since there is no paperId field in the doubts schema natively, we just rely on subject context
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

  if (!paper) {
    notFound();
    return null;
  }

  return (
    <div className="fade-in flex flex-col min-h-[calc(100vh-120px)] md:min-h-[calc(100vh-80px)] -mx-4 sm:mx-0">
      
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 px-4 sm:px-0 shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <button 
              onClick={() => router.push('/papers')}
              className="p-1 hover:bg-(--muted) rounded-lg transition-colors mr-1"
            >
              <ArrowLeft className="w-5 h-5 text-(--muted-fg)" />
            </button>
            <span className="text-xs font-semibold text-(--primary) bg-(--primary)/10 px-2 py-0.5 rounded-full uppercase tracking-wider">
              {paper.course_code}
            </span>
            <span className="text-xs text-(--muted-fg) hidden sm:inline-block">•</span>
            <span className="text-xs text-(--muted-fg) hidden sm:inline-block">{paper.subject_name}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight line-clamp-1 pl-9 sm:pl-0 sm:mt-2">{paper.title}</h1>
          <div className="flex items-center gap-3 text-xs text-(--muted-fg) mt-1 pl-9 sm:pl-0">
            <span className="flex items-center gap-1 font-bold text-(--primary)"><BookOpen className="w-3 h-3"/> {paper.course_code}</span>
            <span className="flex items-center gap-1">Year: {paper.year}</span>
            <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border border-(--border-color)">
              {paper.exam_type.replace('_', ' ')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 pl-9 sm:pl-0">
          <a
            href={paper.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl bg-(--primary) text-white text-sm font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Download</span>
          </a>
          <div className="flex gap-1">
            <MarkLearnedButton subjectId={paper.subject_id} topicName={paper.title} />
          </div>
        </div>
      </div>

      {/* Main Content Area: Split View */}
      <Group 
        orientation={isDesktop ? 'horizontal' : 'vertical'}
        id="paper-detail-panels"
        className="flex-1 min-h-[1200px] lg:min-h-0 px-4 sm:px-0 mb-4 items-stretch w-full"
      >
        <Panel defaultSize={65} minSize={30}>
          <div className="h-full flex flex-col gap-6 overflow-y-auto lg:pr-2 pb-2 custom-scrollbar">
            {/* Left: Document Viewer */}
            <div className="w-full flex-1 min-h-[500px] lg:min-h-[400px] glass-card transform-none! rounded-2xl shadow-xl border border-(--border-color) flex flex-col relative shrink-0">
          <div className="px-4 py-3 border-b border-(--border-color) bg-(--card)/50 backdrop-blur-md flex items-center justify-between shrink-0 rounded-t-2xl">
             <div className="flex items-center gap-2">
                <FileSearch className="w-4 h-4 text-(--muted-fg)" />
                <span className="text-sm font-medium text-(--fg)">Document Viewer</span>
             </div>
             <span className="text-xs text-(--muted-fg)">Past Paper</span>
          </div>
          <div className="flex-1 w-full bg-[#f8f9fa] rounded-b-2xl overflow-hidden relative">
            {paper.file_url.toLowerCase().endsWith('.pdf') ? (
              <PdfViewer fileUrl={paper.file_url} />
            ) : paper.file_url.toLowerCase().match(/\.(jpeg|jpg|gif|png|webp|avif|svg)$/) ? (
              <div className="w-full h-full overflow-auto flex items-center justify-center p-4 bg-gray-50/50">
                <img 
                  src={paper.file_url} 
                  alt={paper.title} 
                  className="max-w-full max-h-full object-contain rounded-lg shadow-sm"
                />
              </div>
            ) : paper.file_url.toLowerCase().match(/\.(docx|doc|pptx|ppt|xlsx|xls|csv|rtf|txt|odt|odp|ods)$/) ? (
              <iframe
                src={`https://docs.google.com/gview?url=${encodeURIComponent(paper.file_url)}&embedded=true`}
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
                  This file type (<span className="font-semibold text-(--primary) uppercase">{paper.file_url.split('.').pop()}</span>) cannot be previewed natively in the browser.
                </p>
                <button 
                  onClick={() => window.open(paper.file_url, '_blank')} 
                  className="px-8 py-3.5 rounded-xl bg-(--primary) text-white font-bold flex items-center gap-3 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all btn-press"
                >
                  <Download className="w-5 h-5" /> Download File to View
                </button>
              </div>
            )}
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
              <h2 className="text-lg font-bold tracking-tight">AI Assistant</h2>
            </div>
            <p className="text-xs text-(--muted-fg) leading-relaxed">
              Ask for help solving questions or explaining concepts from this paper.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <button 
              onClick={() => handleComingSoon('Solve Question')}
              className="glass-card p-4 transform-none! rounded-2xl hover:bg-(--primary)/5 border border-(--border-color) transition-all group flex flex-col items-center justify-center gap-2"
            >
              <HelpCircle className="w-5 h-5 text-(--muted-fg) group-hover:text-(--primary) transition-colors" />
              <span className="text-xs font-semibold text-(--fg) group-hover:text-(--primary) transition-colors">Solve Question...</span>
            </button>
            <button 
              onClick={() => handleComingSoon('Find Concepts')}
              className="glass-card p-4 transform-none! rounded-2xl hover:bg-(--primary)/5 border border-(--border-color) transition-all group flex flex-col items-center justify-center gap-2"
            >
              <BookOpenCheck className="w-5 h-5 text-(--muted-fg) group-hover:text-(--primary) transition-colors" />
              <span className="text-xs font-semibold text-(--fg) group-hover:text-(--primary) transition-colors">Find Concepts by Topic</span>
            </button>
          </div>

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
                    Ask any question related to this past paper's subject.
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
                  placeholder="Ask a question..."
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
            </div>
          </div>
        </div>
          </div>
        </Panel>
      </Group>
    </div>
  );
}
