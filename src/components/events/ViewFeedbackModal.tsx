'use client';

import { useState, useEffect } from 'react';
import { X, Star, MessageSquare } from 'lucide-react';
import clsx from 'clsx';
import Image from 'next/image';

interface Feedback {
  id: number;
  rating: number;
  feedback_text: string | null;
  created_at: string;
  student_name: string;
  student_avatar: string | null;
}

interface ViewFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventId: number;
  eventTitle: string;
}

export default function ViewFeedbackModal({ isOpen, onClose, eventId, eventTitle }: ViewFeedbackModalProps) {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    
    const fetchFeedbacks = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/events/${eventId}/feedback`);
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.error || 'Failed to fetch feedbacks');
        setFeedbacks(data.feedbacks || []);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    fetchFeedbacks();
  }, [isOpen, eventId]);

  if (!isOpen) return null;

  const averageRating = feedbacks.length > 0
    ? (feedbacks.reduce((acc, curr) => acc + curr.rating, 0) / feedbacks.length).toFixed(1)
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-(--bg) border border-(--border-color) rounded-3xl w-full max-w-5xl shadow-2xl overflow-hidden slide-up z-10 flex flex-col max-h-[95vh] h-[90vh]">
        {/* Header content */}
        <div className="flex flex-col p-8 md:p-10 border-b border-(--border-color) shrink-0 bg-black/5 relative">
          <button 
            onClick={onClose}
            className="absolute top-6 right-6 p-2 text-(--muted-fg) hover:text-(--fg) hover:bg-black/5 rounded-full transition-colors focus:outline-none"
          >
            <X className="w-5 h-5" />
          </button>
          
          <h2 className="text-2xl font-bold text-(--fg) mb-1 pr-10">Event Feedback</h2>
          <p className="text-base font-semibold text-(--primary) line-clamp-1">{eventTitle}</p>
          
          {feedbacks.length > 0 && !loading && (
            <div className="mt-8 flex items-center gap-8">
              <div className="flex items-center gap-4">
                <span className="text-6xl font-extrabold text-(--fg) tracking-tight">{averageRating}</span>
                <div className="flex flex-col justify-center">
                  <div className="flex text-amber-500 mb-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className={clsx("w-6 h-6", s <= Math.round(Number(averageRating)) ? "fill-amber-500" : "fill-transparent text-gray-300")} />
                    ))}
                  </div>
                  <span className="text-sm font-bold text-(--muted-fg) uppercase tracking-wider">{feedbacks.length} Rating{feedbacks.length > 1 ? 's' : ''}</span>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* List Body */}
        <div className="p-8 md:p-10 overflow-y-auto grow custom-scrollbar bg-black/5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="w-8 h-8 border-4 border-(--border-color) border-t-(--primary) rounded-full animate-spin" />
              <span className="text-sm font-medium text-(--muted-fg)">Loading feedback...</span>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-medium text-center">
              {error}
            </div>
          ) : feedbacks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
               <div className="w-16 h-16 bg-black/5 rounded-full flex items-center justify-center mb-4">
                 <MessageSquare className="w-8 h-8 text-(--muted-fg)" />
               </div>
               <h3 className="text-lg font-bold text-(--fg) mb-1">No feedback yet</h3>
               <p className="text-sm text-(--muted-fg) max-w-sm">When attendees submit feedback, their ratings and comments will appear here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {feedbacks.map((fb) => (
                <div key={fb.id} className="bg-(--bg) p-5 rounded-2xl border border-(--border-color) shadow-sm flex flex-col sm:flex-row gap-4">
                  <div className="flex items-start justify-between sm:justify-start w-full sm:w-1/4 shrink-0 gap-3 border-b border-(--border-color) sm:border-0 pb-3 sm:pb-0">
                    <div className="w-10 h-10 rounded-full bg-black/5 border border-(--border-color) shrink-0 overflow-hidden relative shadow-inner">
                      {fb.student_avatar ? (
                        <Image src={fb.student_avatar} alt={fb.student_name} fill className="object-cover" />
                      ) : (
                        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-(--fg)">
                           {fb.student_name?.charAt(0)}
                        </span>
                      )}
                    </div>
                  <div className="flex flex-col flex-1 min-w-0">
                       <span className="text-base font-bold text-(--fg) truncate tracking-tight">{fb.student_name}</span>
                       <span className="text-xs uppercase font-semibold tracking-wider text-(--muted-fg) mt-1">
                         {new Date(fb.created_at).toLocaleDateString()}
                       </span>
                    </div>
                  </div>
                  
                  <div className="flex-1 flex flex-col gap-3">
                    <div className="flex text-amber-500">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className={clsx("w-5 h-5", s <= fb.rating ? "fill-amber-500" : "fill-transparent text-gray-300")} />
                      ))}
                    </div>
                    {fb.feedback_text ? (
                      <p className="text-base text-(--fg) leading-relaxed">"{fb.feedback_text}"</p>
                    ) : (
                      <p className="text-base text-(--muted-fg) italic">No comments provided.</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
