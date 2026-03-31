'use client';

import { useState } from 'react';
import { X, Send, AlertCircle, Calendar, Link as LinkIcon, Image as ImageIcon, BookOpen, Clock, Tag, Lock, HelpCircle } from 'lucide-react';

interface Subject {
  id: number;
  course_code: string;
  name: string;
}

interface PostDoubtModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjects: Subject[];
  onSuccess: () => void;
}

export default function PostDoubtModal({ isOpen, onClose, subjects, onSuccess }: PostDoubtModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Core Fields
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [module, setModule] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('BEGINNER');
  const [tags, setTags] = useState('');

  // Context & Timing
  const [urgency, setUrgency] = useState('MEDIUM');
  const [relatedTo, setRelatedTo] = useState('CURIOSITY');
  const [dueDate, setDueDate] = useState('');

  // Content
  const [question, setQuestion] = useState('');
  const [whatITried, setWhatITried] = useState('');
  const [expectedFormat, setExpectedFormat] = useState('BRIEF');
  const [resourceLink, setResourceLink] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  // Privacy
  const [isAnonymous, setIsAnonymous] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !subjectId || !module.trim() || !topic.trim() || !question.trim()) {
      setError('Please fill in all required fields (marked with *)');
      return;
    }

    const tagsArray = tags.split(',').map(t => t.trim()).filter(t => t);

    setLoading(true);
    try {
      const res = await fetch('/api/space/doubts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          subjectId: parseInt(subjectId),
          module: module.trim(),
          topic: topic.trim(),
          difficulty,
          tags: tagsArray.length > 0 ? tagsArray : null,
          urgency,
          relatedTo,
          dueDate: dueDate || null,
          question: question.trim(),
          whatITried: whatITried.trim() || null,
          expectedFormat,
          resourceLink: resourceLink.trim() || null,
          imageUrl: imageUrl.trim() || null,
          isAnonymous,
          targetFacultyId: null // Not implementing a faculty dropdown to save complexity, but API supports it
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to post doubt');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-(--card) w-full max-w-3xl rounded-3xl shadow-2xl border border-(--border-color) overflow-hidden flex flex-col max-h-[90vh] slide-up">
        <div className="flex items-center justify-between p-6 border-b border-(--border-color) bg-linear-to-r from-(--card) to-(--muted)/20">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <HelpCircle className="w-6 h-6 text-(--primary)" />
              Ask the Community
            </h2>
            <p className="text-sm text-(--muted-fg) mt-1">Provide detailed context to get the best answers.</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-(--muted) transition-colors mt-[-20px]">
            <X className="w-5 h-5 text-(--muted-fg)" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto form-scrollbar">
          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              {error}
            </div>
          )}
          
          <form id="post-doubt-form" onSubmit={handleSubmit} className="space-y-8">
            
            {/* Section 1: Categorization */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-(--primary) uppercase tracking-wider flex items-center gap-2 border-b border-(--border-color) pb-2">
                <BookOpen className="w-4 h-4" /> 1. Overview & Categorization
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-(--fg) mb-1">Doubt Title *</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-(--card) border border-(--border-color) rounded-xl px-4 py-2.5 text-sm focus:border-(--primary)/50 focus:ring-1 focus:ring-(--primary)/50 transition-colors"
                    placeholder="e.g., How to derive the quadratic formula?"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-(--fg) mb-1">Subject / Course *</label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full bg-(--muted)/50 border border-(--border-color) rounded-xl px-4 py-2.5 text-sm focus:border-(--primary)/50 focus:ring-1 focus:ring-(--primary)/50"
                    required
                  >
                    <option value="" disabled>Choose a subject</option>
                    {Array.from(new Map(subjects.map(s => [s.course_code, s])).values()).map((s) => (
                      <option key={s.id} value={s.id}>{s.course_code} - {s.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-(--fg) mb-1">Module / Unit *</label>
                  <input
                    type="text"
                    value={module}
                    onChange={(e) => setModule(e.target.value)}
                    className="w-full bg-(--card) border border-(--border-color) rounded-xl px-4 py-2.5 text-sm focus:border-(--primary)/50 focus:ring-1 focus:ring-(--primary)/50"
                    placeholder="e.g., Unit 3, Module 1"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-(--fg) mb-1">Specific Topic *</label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full bg-(--card) border border-(--border-color) rounded-xl px-4 py-2.5 text-sm focus:border-(--primary)/50 focus:ring-1 focus:ring-(--primary)/50"
                    placeholder="e.g., Pointers in C++"
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-(--fg) mb-1">Concept Difficulty *</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full bg-(--muted)/50 border border-(--border-color) rounded-xl px-4 py-2.5 text-sm focus:border-(--primary)/50 focus:ring-1 focus:ring-(--primary)/50"
                  >
                    <option value="BEGINNER">Beginner (Basic understanding)</option>
                    <option value="INTERMEDIATE">Intermediate (Core mechanics)</option>
                    <option value="ADVANCED">Advanced (Complex application)</option>
                  </select>
                </div>
                
                <div className="md:col-span-2">
                  <label className="text-sm font-medium text-(--fg) mb-1 flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-(--muted-fg)" /> Tags (Optional)
                  </label>
                  <input
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full bg-(--card) border border-(--border-color) rounded-xl px-4 py-2.5 text-sm focus:border-(--primary)/50 focus:ring-1 focus:ring-(--primary)/50"
                    placeholder="Comma separated: Array, Functions, Memory"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Context & Timing */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-(--primary) uppercase tracking-wider flex items-center gap-2 border-b border-(--border-color) pb-2 mt-2">
                <Clock className="w-4 h-4" /> 2. Context & Timing
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-(--fg) mb-1">Related To *</label>
                  <select
                    value={relatedTo}
                    onChange={(e) => setRelatedTo(e.target.value)}
                    className="w-full bg-(--muted)/50 border border-(--border-color) rounded-xl px-4 py-2.5 text-sm"
                  >
                    <option value="CURIOSITY">General Curiosity</option>
                    <option value="HOMEWORK">Homework / Assignment</option>
                    <option value="EXAM">Upcoming Exam Prep</option>
                    <option value="LAB">Lab Experiment</option>
                    <option value="PROJECT">Personal/Class Project</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-(--fg) mb-1">Urgency *</label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value)}
                    className="w-full bg-(--muted)/50 border border-(--border-color) rounded-xl px-4 py-2.5 text-sm"
                  >
                    <option value="LOW">Low (Whenever possible)</option>
                    <option value="MEDIUM">Medium (Next few days)</option>
                    <option value="HIGH">High (ASAP)</option>
                    <option value="CRITICAL">Critical (Exam Tomorrow!)</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium text-(--fg) mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-(--muted-fg)" /> Due / Exam Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full bg-(--muted)/50 border border-(--border-color) rounded-xl px-4 py-2.5 text-sm text-(--muted-fg)"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: The Doubt itself */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-(--primary) uppercase tracking-wider flex items-center gap-2 border-b border-(--border-color) pb-2 mt-2">
                <HelpCircle className="w-4 h-4" /> 3. The Details
              </h3>
              
              <div>
                <label className="block text-sm font-medium text-(--fg) mb-1">Your Question *</label>
                <div className="relative group">
                  <textarea
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    className="w-full bg-(--card) border border-(--border-color) rounded-xl px-4 py-3 text-sm focus:border-(--primary)/50 focus:ring-1 focus:ring-(--primary)/50 min-h-[120px] resize-y"
                    placeholder="Describe your problem clearly. Markdown formatting is fully supported!"
                    required
                  />
                  <div className="absolute top-2 right-2 flex gap-1 opacity-50 pointer-events-none">
                    <span className="text-[10px] bg-(--muted) px-1 rounded font-mono">**bold**</span>
                    <span className="text-[10px] bg-(--muted) px-1 rounded font-mono">```code```</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-(--fg) mb-1">What I've Tried Already (Optional)</label>
                <textarea
                  value={whatITried}
                  onChange={(e) => setWhatITried(e.target.value)}
                  className="w-full bg-(--card) border border-(--border-color) rounded-xl px-4 py-3 text-sm focus:border-(--primary)/50 focus:ring-1 focus:ring-(--primary)/50 min-h-[80px] resize-y text-(--muted-fg)"
                  placeholder="Show your work so far. It helps others guide you better and prevents redundant answers."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-(--fg) mb-1 flex items-center gap-1">
                    <LinkIcon className="w-3.5 h-3.5 text-(--muted-fg)" /> Reference Link (Youtube/Notion)
                  </label>
                  <input
                    type="url"
                    value={resourceLink}
                    onChange={(e) => setResourceLink(e.target.value)}
                    className="w-full bg-(--card) border border-(--border-color) rounded-xl px-4 py-2.5 text-sm"
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-(--fg) mb-1 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 text-(--muted-fg)" /> Image URL
                  </label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full bg-(--card) border border-(--border-color) rounded-xl px-4 py-2.5 text-sm"
                    placeholder="Link to screenshot or diagram"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-(--fg) mb-1">Preferred Answer Format</label>
                <select
                  value={expectedFormat}
                  onChange={(e) => setExpectedFormat(e.target.value)}
                  className="w-full bg-(--muted)/50 border border-(--border-color) rounded-xl px-4 py-2.5 text-sm"
                >
                  <option value="BRIEF">Brief Explanation / conceptual hint</option>
                  <option value="STEP_BY_STEP">Detailed Step-by-Step Derivation/Process</option>
                  <option value="CODE">Working Code Snippet</option>
                  <option value="LINKS">Links to helpful resources</option>
                </select>
              </div>
            </div>

            {/* Section 4: Privacy */}
            <div className="space-y-4 pt-2">
              <label className="flex items-center gap-3 p-4 border border-(--border-color) rounded-xl bg-(--muted)/30 cursor-pointer hover:bg-(--muted)/50 transition-colors">
                <input 
                  type="checkbox" 
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="w-5 h-5 rounded border-(--border-color) text-(--primary) focus:ring-(--primary)"
                />
                <div className="flex-1">
                  <span className="text-sm font-semibold text-(--fg) flex items-center gap-2">
                    <Lock className="w-4 h-4 text-(--muted-fg)" /> Post Anonymously
                  </span>
                  <span className="block text-xs text-(--muted-fg) mt-0.5">
                    Your name and avatar will be hidden from other students.
                  </span>
                </div>
              </label>
            </div>

          </form>
        </div>

        <div className="p-6 border-t border-(--border-color) bg-(--muted)/20 flex justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl font-medium text-(--muted-fg) hover:bg-(--muted) hover:text-(--fg) transition-colors text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="post-doubt-form"
            disabled={loading || !title || !subjectId || !module || !topic || !question.trim()}
            className="px-6 py-2.5 rounded-xl bg-(--primary) text-white hover:opacity-90 transition-all shadow-sm text-white font-medium shadow-lg shadow-(--primary)/20 hover:shadow-xl hover:shadow-(--primary)/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                Post Detailed Doubt <Send className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
      <style>{`
        .form-scrollbar::-webkit-scrollbar { width: 6px; }
        .form-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .form-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 10px; }
        .form-scrollbar:hover::-webkit-scrollbar-thumb { background: #888; }
      `}</style>
    </div>
  );
}
