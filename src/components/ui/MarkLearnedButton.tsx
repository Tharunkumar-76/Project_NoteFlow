'use client';

import { useState } from 'react';
import { Brain, CheckCircle2, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

interface MarkLearnedButtonProps {
  subjectId: number;
  topicName: string;
  className?: string;
}

export default function MarkLearnedButton({ subjectId, topicName, className = '' }: MarkLearnedButtonProps) {
  const [loading, setLoading] = useState(false);
  const [marked, setMarked] = useState(false);
  const { showToast } = useToast();

  const handleMark = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (loading || marked) return;

    setLoading(true);
    try {
      const res = await fetch('/api/revision/topics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ subjectId, topicName }), // Pass subject ID and the note/video title as topic
      });

      if (res.ok) {
        setMarked(true);
        showToast('success', 'Added to Revision Schedule', 'We will remind you to review this topic tomorrow.');
      } else {
        const data = await res.json();
        showToast('error', 'Error', data.error || 'Failed to add to revision schedule.');
      }
    } catch {
      showToast('error', 'Error', 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  if (marked) {
    return (
      <button 
        disabled
        className={`px-4 py-2 rounded-xl bg-emerald-500/10 text-emerald-600 text-sm font-semibold flex items-center gap-2 transition-colors border border-emerald-500/20 ${className}`}
      >
        <CheckCircle2 className="w-4 h-4" />
        <span className="hidden sm:inline">Learned</span>
      </button>
    );
  }

  return (
    <button 
      onClick={handleMark}
      disabled={loading}
      className={`px-4 py-2 rounded-xl bg-(--muted) text-(--fg) text-sm font-semibold flex items-center gap-2 hover:bg-(--primary) hover:text-white hover:border-(--primary) transition-all border border-(--border-color) disabled:opacity-50 group ${className}`}
      title="Add to Revision Schedule"
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Brain className="w-4 h-4 text-(--muted-fg) group-hover:text-white transition-colors" />
      )}
      <span className="hidden sm:inline">Mark as Learned</span>
    </button>
  );
}
