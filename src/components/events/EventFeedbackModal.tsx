'use client';

import { useState } from 'react';
import { X, Star, Send } from 'lucide-react';
import clsx from 'clsx';

interface EventFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventId: number;
  eventTitle: string;
  onSuccess: () => void;
}

export default function EventFeedbackModal({ isOpen, onClose, eventId, eventTitle, onSuccess }: EventFeedbackModalProps) {
  const [rating, setRating] = useState<number>(0);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [feedbackText, setFeedbackText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      setError('Please provide a rating out of 5 stars');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const res = await fetch(`/api/events/${eventId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, feedback_text: feedbackText })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit feedback');
      
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-(--bg) border border-(--border-color) rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden slide-up z-10 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-(--border-color) shrink-0 bg-black/5">
          <h2 className="text-xl font-bold text-(--fg) leading-tight">Event Feedback</h2>
          <button 
            onClick={onClose}
            className="p-2 -mr-2 text-(--muted-fg) hover:text-(--fg) hover:bg-black/5 rounded-full transition-colors focus:outline-none"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* Body */}
        <div className="p-8 md:p-12 overflow-y-auto grow custom-scrollbar">
          <div className="mb-8 space-y-2 text-center">
            <h3 className="text-base font-bold text-(--muted-fg) uppercase tracking-wider">How was your experience?</h3>
            <p className="text-2xl md:text-3xl font-black text-(--fg)">{eventTitle}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Rating Stars */}
            <div className="flex flex-col items-center gap-4 mb-10">
              <div className="flex gap-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    className="p-1 focus:outline-none hover:scale-110 transition-transform active:scale-90"
                  >
                    <Star 
                      className={clsx(
                        "w-12 h-12 md:w-16 md:h-16 transition-colors drop-shadow-sm",
                        (hoveredRating ? star <= hoveredRating : star <= rating) 
                          ? "fill-amber-400 text-amber-400" 
                          : "fill-transparent text-gray-300"
                      )} 
                    />
                  </button>
                ))}
              </div>
              <span className="text-lg font-bold text-(--muted-fg) h-7">
                {['', 'Terrible', 'Bad', 'Okay', 'Good', 'Excellent'][hoveredRating || rating]}
              </span>
            </div>

            {/* Feedback Text */}
            <div className="space-y-3">
              <label className="block text-base font-bold text-(--fg)">Additional Comments <span className="text-(--muted-fg) font-normal">(Optional)</span></label>
              <textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="What did you like? What could be improved?"
                className="w-full h-48 px-5 py-4 bg-black/5 border border-(--border-color) rounded-xl text-base text-(--fg) focus:outline-none focus:ring-2 focus:ring-(--primary)/50 focus:border-(--primary) transition-all resize-none shadow-inner"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-medium text-center shadow-sm">
                {error}
              </div>
            )}
            
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 px-6 bg-linear-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white rounded-xl font-bold text-lg shadow-lg shadow-indigo-500/30 transition-all active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100 flex items-center justify-center gap-3 mt-4"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Submit Feedback
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
