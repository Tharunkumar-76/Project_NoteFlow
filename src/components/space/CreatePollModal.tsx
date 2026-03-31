'use client';

import { useState } from 'react';
import { X, BarChart3, Plus, Loader2, Trash2 } from 'lucide-react';

interface Subject {
  id: number;
  course_code: string;
  name: string;
}

interface CreatePollModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjects: Subject[];
  onSuccess: () => void;
}

export default function CreatePollModal({ isOpen, onClose, subjects, onSuccess }: CreatePollModalProps) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [subjectId, setSubjectId] = useState('');
  const [pollType, setPollType] = useState('OPINION');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const addOption = () => {
    if (options.length < 6) setOptions([...options, '']);
  };

  const removeOption = (index: number) => {
    if (options.length > 2) setOptions(options.filter((_, i) => i !== index));
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleSubmit = async () => {
    const validOptions = options.filter(o => o.trim());
    if (!question.trim() || validOptions.length < 2 || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/polls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question.trim(),
          options: validOptions,
          subjectId: subjectId ? parseInt(subjectId) : null,
          pollType,
          isAnonymous,
        }),
      });
      if (res.ok) {
        setQuestion('');
        setOptions(['', '']);
        setSubjectId('');
        onClose();
        onSuccess();
      }
    } catch {}
    setSubmitting(false);
  };

  const validOptions = options.filter(o => o.trim()).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass-card rounded-3xl border border-(--border-color) p-8 w-full max-w-lg shadow-2xl slide-up max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl hover:bg-(--muted) transition-colors text-(--muted-fg)"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-xl font-bold text-(--fg) mb-6 flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-violet-500" />
          Create a Poll
        </h2>

        <div className="space-y-5">
          {/* Question */}
          <div>
            <label className="block text-xs font-semibold text-(--muted-fg) mb-2 uppercase tracking-wider">Question *</label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Which topic do you find hardest?"
              rows={2}
              className="w-full px-4 py-3 rounded-xl bg-(--muted)/50 border border-(--border-color) text-sm text-(--fg) placeholder:text-(--muted-fg) focus:outline-none focus:border-(--primary) transition-colors resize-none"
              autoFocus
            />
          </div>

          {/* Options */}
          <div>
            <label className="block text-xs font-semibold text-(--muted-fg) mb-2 uppercase tracking-wider">Options * (min 2, max 6)</label>
            <div className="space-y-2">
              {options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-(--muted) flex items-center justify-center text-xs font-bold text-(--muted-fg) shrink-0">
                    {String.fromCharCode(65 + i)}
                  </div>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => updateOption(i, e.target.value)}
                    placeholder={`Option ${i + 1}`}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-(--muted)/50 border border-(--border-color) text-sm text-(--fg) placeholder:text-(--muted-fg) focus:outline-none focus:border-(--primary) transition-colors"
                  />
                  {options.length > 2 && (
                    <button
                      onClick={() => removeOption(i)}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-(--muted-fg) hover:text-red-500 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {options.length < 6 && (
              <button
                onClick={addOption}
                className="mt-2 flex items-center gap-1.5 text-xs text-(--primary) font-semibold hover:text-(--primary)/80 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Option
              </button>
            )}
          </div>

          {/* Subject (optional) */}
          <div>
            <label className="block text-xs font-semibold text-(--muted-fg) mb-2 uppercase tracking-wider">Subject (optional)</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-(--muted)/50 border border-(--border-color) text-sm text-(--fg) focus:outline-none focus:border-(--primary) transition-colors"
            >
              <option value="">General / No specific subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.course_code} — {s.name}</option>
              ))}
            </select>
          </div>

          {/* Type */}
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-(--muted-fg) mb-2 uppercase tracking-wider">Type</label>
              <select
                value={pollType}
                onChange={(e) => setPollType(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-(--muted)/50 border border-(--border-color) text-sm text-(--fg) focus:outline-none focus:border-(--primary) transition-colors"
              >
                <option value="OPINION">Opinion Poll</option>
                <option value="KNOWLEDGE_CHECK">Knowledge Check</option>
              </select>
            </div>
          </div>

          {/* Anonymous toggle */}
          <label className="flex items-center gap-3 cursor-pointer">
            <div className={`relative w-10 h-5 rounded-full transition-colors ${isAnonymous ? 'bg-(--primary)' : 'bg-(--muted)'}`}>
              <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${isAnonymous ? 'translate-x-5' : ''}`} />
            </div>
            <span className="text-sm text-(--fg)">Post anonymously</span>
          </label>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={!question.trim() || validOptions < 2 || submitting}
            className="w-full py-3 rounded-xl bg-(--primary) text-white hover:opacity-90 transition-all shadow-sm text-white font-semibold shadow-lg shadow-(--primary)/20 hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <BarChart3 className="w-4 h-4" />}
            Create Poll
          </button>
        </div>
      </div>
    </div>
  );
}
