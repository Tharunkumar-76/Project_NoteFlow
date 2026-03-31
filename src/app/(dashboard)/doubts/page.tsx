'use client';

import { useState, useEffect, useRef } from 'react';
import {
  MessageCircleQuestion,
  Send,
  Bot,
  User,
  BookOpen,
  Sparkles,
  FileText,
  ChevronLeft,
  GraduationCap
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ComingSoonState from '@/components/ui/ComingSoonState';

interface Subject {
  id: number;
  course_code: string;
  section: string;
  name: string;
  department: string;
}

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  sources?: { content: string; similarity: number }[];
  loading?: boolean;
}

// NOTE: Changed to async component to allow feature checking on the server
export default function DoubtsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [featureEnabled, setFeatureEnabled] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSubjects();
    fetchFlags();
  }, []);

  const fetchFlags = async () => {
    try {
      const res = await fetch('/api/admin/settings');
      if (res.ok) {
        const data = await res.json();
        setAiEnabled(data.ai_features ?? true);
        
        // Use client-side check to render empty or redirect if the whole tab is disabled
        if (data.enable_doubts === false) {
           setFeatureEnabled(false);
        }
      }
    } catch (e) {
      // default true
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (selectedSubject) {
      setLoading(true);
      fetch(`/api/doubts/history?subjectId=${selectedSubject.id}`)
        .then(res => res.json())
        .then(data => {
          if (data.messages) {
            setMessages(data.messages);
          }
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    } else {
      setMessages([]);
    }
  }, [selectedSubject]);

  if (!featureEnabled) return <ComingSoonState featureName="Ask Doubts" />;

  const fetchSubjects = async () => {
    const res = await fetch('/api/subjects');
    const data = await res.json();
    if (data.subjects) setSubjects(data.subjects);
  };

  const handleSend = async () => {
    if (!input.trim() || !selectedSubject || loading || !aiEnabled) return;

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
    setLoading(true);

    try {
      const res = await fetch('/api/doubts/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          subjectId: selectedSubject.id,
          courseCode: selectedSubject.course_code,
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
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="fade-in flex flex-col h-[calc(100vh-120px)] md:h-[calc(100vh-80px)] w-full max-w-6xl mx-auto relative">
      {!selectedSubject ? (
        // --- SUBJECT SELECTION VIEW ---
        <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-6 sm:py-8 md:py-12">
          <div className="max-w-4xl mx-auto space-y-8 sm:space-y-12 slide-up">
            <div className="text-center space-y-6">
              <div className="w-20 h-20 rounded-3xl bg-(--primary) text-white hover:opacity-90 transition-all flex items-center justify-center mx-auto shadow-2xl shrink-0 shadow-(--primary)/30">
                <MessageCircleQuestion className="w-10 h-10 text-white" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight mb-3 sm:mb-4">
                  NoteFlow <span className="gradient-text">AI</span>
                </h1>
                <p className="text-(--muted-fg) text-sm sm:text-lg max-w-xl mx-auto leading-relaxed">
                  Select a subject to start asking questions. NoteFlow AI uses your course&apos;s 
                  official materials to provide accurate, verified answers.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
              {Array.from(new Map(subjects.map((s) => [s.course_code, s])).values()).map((s, index) => (
                <button
                  key={s.course_code}
                  onClick={() => {
                    setSelectedSubject(s);
                    setMessages([]);
                  }}
                  className="glass-card p-4 sm:p-6 text-left transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-(--primary)/15 border border-(--border-color) hover:border-(--primary)/40 group relative overflow-hidden flex flex-col justify-between min-h-[140px] sm:min-h-[160px]"
                  style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-(--primary)/5 rounded-full blur-3xl -mr-10 -mt-10 transition-transform group-hover:scale-150" />
                  <div className="relative z-10 space-y-4">
                    <span className="text-xs font-bold px-3 py-1 bg-(--primary)/10 text-(--primary) rounded-full inline-block backdrop-blur-sm">
                      {s.course_code}
                    </span>
                    <h3 className="font-semibold text-lg text-(--fg) group-hover:text-(--primary) transition-colors line-clamp-2">
                      {s.name}
                    </h3>
                  </div>
                  <p className="text-sm text-(--muted-fg) mt-4 flex items-center gap-1.5 relative z-10 font-medium">
                    <GraduationCap className="w-4 h-4 text-(--primary)/70" />
                    {s.department || "General"}
                  </p>
                </button>
              ))}
              {subjects.length === 0 && (
                <div className="col-span-1 md:col-span-2 lg:col-span-3 text-center py-16 glass-card border border-dashed border-(--primary)/20 flex flex-col items-center">
                  <div className="ai-thinking-dots mb-4">
                    <span />
                    <span />
                    <span />
                  </div>
                  <p className="text-(--muted-fg) font-medium">Loading your enrolled subjects...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        // --- CHAT VIEW ---
        <div className="flex flex-col h-full relative fade-in bg-(--card)/30 rounded-2xl sm:rounded-3xl overflow-hidden border border-(--border-color)/50 mx-1 sm:mx-2 md:mx-0 shadow-sm">
          {/* Enhanced Header */}
          <div className="shrink-0 flex items-center justify-between p-4 md:px-6 md:py-5 border-b border-(--border-color)/50 bg-(--glass-bg) backdrop-blur-xl z-20 sticky top-0">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setSelectedSubject(null)}
                className="p-2.5 rounded-xl bg-(--muted)/50 hover:bg-(--primary) text-(--muted-fg) hover:text-white transition-all duration-300 flex items-center gap-1.5 group"
              >
                <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
                <span className="hidden sm:inline text-sm font-semibold">Back</span>
              </button>
              <div className="h-8 w-px bg-(--border-color) hidden sm:block"></div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-(--primary) text-white hover:opacity-90 transition-all flex items-center justify-center shadow-md shadow-(--primary)/20 relative">
                  <Bot className="w-6 h-6 text-white relative z-10" />
                  <div className="absolute inset-0 bg-white/20 rounded-xl animate-pulse"></div>
                </div>
                <div>
                  <h2 className="font-bold text-(--fg) flex items-center gap-2 text-sm md:text-base">
                    {selectedSubject.course_code}
                    <span className="text-[10px] md:text-xs px-2 py-0.5 rounded-full bg-(--primary)/10 text-(--primary) font-bold tracking-wide uppercase">AI Agent</span>
                  </h2>
                  <p className="text-xs text-(--muted-fg) truncate max-w-full sm:w-[250px] md:w-auto font-medium">{selectedSubject.name}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 pb-[140px] md:pb-[140px] space-y-6 scroll-smooth z-10 relative">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center slide-up max-w-2xl mx-auto pt-10">
                <div className="w-24 h-24 rounded-3xl bg-(--primary)/5 flex items-center justify-center mb-6 border border-(--primary)/10 relative">
                  <div className="absolute inset-0 bg-linear-to-tr from-(--primary)/10 to-transparent rounded-3xl"></div>
                  <Sparkles className="w-10 h-10 text-(--primary)" />
                </div>
                <h3 className="text-2xl font-bold mb-3 text-(--fg)">
                  Curious about {selectedSubject.course_code}?
                </h3>
                <p className="text-(--muted-fg) mb-8 leading-relaxed">
                  Start typing your doubts below. The AI will cross-reference your uploaded class notes to generate a concise, verified response.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                  {['Explain the most important concepts', 'What are the key formulas?', 'Summarize the latest chapter', 'Create a 5-question quiz for me'].map((q, i) => (
                    <button
                      key={q}
                      onClick={() => setInput(q)}
                      disabled={!aiEnabled}
                      className="text-sm px-4 py-3.5 rounded-2xl bg-(--muted)/50 border border-(--border-color)/50 text-(--muted-fg) disabled:opacity-50 hover:text-(--primary) hover:border-(--primary)/30 hover:bg-(--primary)/5 transition-all text-left flex items-center gap-3 group"
                      style={{ animationDelay: `${i * 100}ms` }}
                    >
                      <MessageCircleQuestion className="w-4 h-4 text-(--primary)/50 group-hover:text-(--primary) transition-colors shrink-0" />
                      <span className="truncate">{q}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 md:gap-4 slide-up ${msg.role === 'user' ? 'justify-end' : 'justify-start'} w-full max-w-4xl mx-auto`}
                >
                  {msg.role === 'ai' && (
                    <div className="w-8 h-8 md:w-10 md:h-10 rounded-xl md:rounded-2xl bg-(--primary) text-white hover:opacity-90 transition-all flex items-center justify-center shrink-0 shadow-md shadow-(--primary)/20 self-end mb-2">
                      <Bot className="w-4 h-4 md:w-5 md:h-5 text-white" />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] rounded-3xl p-4 md:p-5 ${
                      msg.role === 'user'
                        ? 'bg-(--fg) text-(--bg) rounded-br-sm shadow-xl shadow-black/5'
                        : 'glass-card bg-(--glass-bg) rounded-bl-sm border-(--primary)/10 shadow-lg shadow-(--primary)/5'
                    }`}
                  >
                    {msg.loading ? (
                      <div className="flex items-center gap-3 h-6 px-2">
                        <div className="ai-thinking-dots">
                          <span style={{ backgroundColor: 'var(--primary)' }} />
                          <span style={{ backgroundColor: 'var(--primary)' }} />
                          <span style={{ backgroundColor: 'var(--primary)' }} />
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className={`markdown-content text-sm md:text-base leading-relaxed ${msg.role === 'user' ? '**:text-(--bg) [&_h1]:text-(--bg) [&_h2]:text-(--bg) [&_h3]:text-(--bg) [&_strong]:text-(--bg) [&_code]:bg-white/20 [&_code]:text-(--bg)' : ''}`}>
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="mt-5 pt-4 border-t border-(--border-color) space-y-2.5">
                            <p className="text-[10px] md:text-xs font-bold text-(--primary) flex items-center gap-1.5 uppercase tracking-widest">
                              <FileText className="w-3.5 h-3.5" />
                              VERIFIED SOURCES
                            </p>
                            <div className="flex flex-col gap-2">
                              {msg.sources.slice(0, 2).map((src, i) => (
                                <div key={i} className="bg-(--muted)/40 rounded-xl p-3 border border-(--border-color)/40 relative overflow-hidden group">
                                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-(--primary)/30 group-hover:bg-(--primary) transition-colors"></div>
                                  <p className="text-xs md:text-sm text-(--muted-fg) line-clamp-2 md:line-clamp-3 italic font-serif leading-relaxed px-2">
                                    "{src.content.trim()}"
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-8 h-8 md:w-10 md:h-10 rounded-xl md:rounded-2xl bg-(--muted) border border-(--border-color) flex items-center justify-center shrink-0 shadow-sm self-end mb-2">
                      <User className="w-4 h-4 md:w-5 md:h-5 text-(--muted-fg)" />
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={messagesEndRef} className="h-2" />
          </div>

          {/* Floating Input Bar */}
          <div className="absolute bottom-4 md:bottom-6 left-0 right-0 px-4 md:px-8 z-30">
            <div className="max-w-4xl mx-auto">
              <div className="glass-card p-2 md:p-2.5 flex items-end gap-2 md:gap-3 shadow-2xl shadow-(--primary)/15 border-(--primary)/20 rounded-4xl bg-(--glass-bg)/95 backdrop-blur-2xl">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={!aiEnabled}
                  placeholder={aiEnabled ? `Ask anything about ${selectedSubject.course_code}...` : "AI features are currently paused by the administrator."}
                  rows={1}
                  className="flex-1 px-5 py-3.5 md:py-4 bg-transparent outline-none text-sm md:text-base resize-none max-h-32 disabled:opacity-50 placeholder:text-(--muted-fg) text-(--fg)"
                  style={{ minHeight: '52px' }}
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || loading || !aiEnabled}
                  className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-(--primary) text-white disabled:opacity-40 disabled:grayscale transition-all hover:scale-105 active:scale-95 shrink-0 shadow-lg shadow-(--primary)/30 flex items-center justify-center"
                >
                  <Send className="w-5 h-5 md:w-6 md:h-6 ml-1" />
                </button>
              </div>
              <p className="text-center text-[10px] md:text-xs text-(--muted-fg) mt-3 font-medium px-4">
                NoteFlow AI may occasionally make mistakes. Cross-reference important formulas with your professors.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
