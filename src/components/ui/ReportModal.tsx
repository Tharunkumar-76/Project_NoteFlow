'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Flag, X, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemType: 'DOUBT' | 'ANSWER' | 'IDEA' | 'GROUP_MESSAGE' | 'NOTE';
  itemId: number;
}

export default function ReportModal({ isOpen, onClose, itemType, itemId }: ReportModalProps) {
  const [category, setCategory] = useState('');
  const [details, setDetails] = useState('');
  const [severity, setSeverity] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // basic validation: require either a category or details
    if (!category && !details.trim()) {
      showToast('error', 'Requirement missing', 'Please provide a reason or choose a category');
      return;
    }

    // details length guard
    if (details && details.length > 2000) {
      showToast('error', 'Too long', 'Please shorten the details to under 2000 characters');
      return;
    }

    setIsSubmitting(true);
    try {
      const payloadReason = JSON.stringify({
        category: category || null,
        details: details || null,
        severity,
        anonymous: false,
        evidence_url: null,
        submitted_at: new Date().toISOString(),
      });

      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item_type: itemType, item_id: itemId, reason: payloadReason })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit report');

      showToast('success', 'Success', data.message || 'Report submitted successfully');
      setCategory('');
      setDetails('');
      setSeverity('MEDIUM');
      onClose();
    } catch (err: any) {
      showToast('error', 'Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-(--card) w-full max-w-md rounded-2xl border border-(--border-color) shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center p-5 border-b border-(--border-color) bg-(--muted)/30">
          <h2 className="text-lg font-bold flex items-center gap-2 text-red-500">
            <Flag className="w-5 h-5" />
            Report Content
          </h2>
          <button
            onClick={onClose}
            className="p-1 px-2 text-(--muted-fg) hover:text-(--fg) hover:bg-(--muted) rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-sm text-(--muted-fg)">
            Please select the primary reason and provide any details to help our moderation team review this report.
          </p>

          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1.5 ml-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-(--muted)/30 border border-(--border-color) focus:border-red-500 outline-none text-sm transition-all"
              >
                <option value="">Select a reason</option>
                <option value="INAPPROPRIATE_LANGUAGE">Inappropriate language</option>
                <option value="HARASSMENT">Harassment / Bullying</option>
                <option value="SPAM">Spam / Self-promotion</option>
                <option value="PLAGIARISM">Plagiarism / Copyright</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5 ml-1">Details (optional)</label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={4}
                placeholder="Provide additional context or examples..."
                className="w-full px-4 py-3 rounded-xl bg-(--muted)/30 border border-(--border-color) focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none resize-none text-sm transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5 ml-1">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as any)}
                className="w-full px-4 py-2 rounded-xl bg-(--muted)/30 border border-(--border-color) focus:border-red-500 outline-none text-sm transition-all"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-xl hover:bg-(--muted) transition-colors text-(--muted-fg)"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (!category && !details.trim())}
              className="px-5 py-2 text-sm font-semibold rounded-xl bg-red-500 hover:bg-red-600 text-white transition-colors disabled:opacity-50 flex items-center"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
              {isSubmitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
