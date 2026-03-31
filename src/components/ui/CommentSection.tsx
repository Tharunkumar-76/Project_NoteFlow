'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  MessageCircle, Send, ThumbsUp, ThumbsDown, Trash2,
  ChevronDown, ChevronUp, User, ShieldCheck, Loader2,
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';

interface Comment {
  id: number;
  user_id: number;
  content: string;
  created_at: string;
  author_name: string;
  author_avatar?: string;
  author_role: string;
  vote_score: number;
  user_vote: 'UP' | 'DOWN' | null;
  replies: Comment[];
}

interface CommentSectionProps {
  itemType: 'NOTE' | 'VIDEO';
  itemId: number;
}

export default function CommentSection({ itemType, itemId }: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const fetchComments = useCallback(async () => {
    try {
      const res = await fetch(`/api/comments?itemType=${itemType}&itemId=${itemId}`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.comments || []);
        setTotal(data.total || 0);
      }
    } catch {}
    setLoading(false);
  }, [itemType, itemId]);

  useEffect(() => { 
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchComments(); 
  }, [fetchComments]);

  const handlePost = async (content: string, parentId?: number | null) => {
    if (!content.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemType, itemId, content: content.trim(), parentId: parentId || null }),
      });
      if (res.ok) {
        setNewComment('');
        setReplyText('');
        setReplyTo(null);
        fetchComments();
      }
    } catch {}
    setSubmitting(false);
  };

  const handleVote = async (commentId: number, voteType: 'UP' | 'DOWN') => {
    try {
      await fetch('/api/comments/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commentId, voteType }),
      });
      fetchComments();
    } catch {}
  };

  const handleDelete = async (commentId: number) => {
    try {
      await fetch('/api/comments', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commentId }),
      });
      fetchComments();
    } catch {}
  };

  const renderComment = (comment: Comment, isReply = false) => (
    <div key={comment.id} className={`${isReply ? 'ml-8 border-l-2 border-(--border-color) pl-4' : ''}`}>
      <div className="group py-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-(--primary) text-white hover:opacity-90 transition-all shadow-sm flex items-center justify-center text-white text-xs font-bold shrink-0">
            {comment.author_name?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-(--fg)">{comment.author_name}</span>
              {comment.author_role === 'TEACHER' && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded-full">
                  <ShieldCheck className="w-3 h-3" /> Professor
                </span>
              )}
              <span className="text-[10px] text-(--muted-fg)">{formatRelativeTime(comment.created_at)}</span>
            </div>
            <p className="text-sm text-(--fg)/80 mt-1 whitespace-pre-wrap leading-relaxed">{comment.content}</p>
            <div className="flex items-center gap-3 mt-2">
              <button
                onClick={() => handleVote(comment.id, 'UP')}
                className={`flex items-center gap-1 text-xs transition-colors ${
                  comment.user_vote === 'UP' ? 'text-(--primary) font-semibold' : 'text-(--muted-fg) hover:text-(--primary)'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
              </button>
              <span className={`text-xs font-semibold ${
                comment.vote_score > 0 ? 'text-emerald-500' : comment.vote_score < 0 ? 'text-red-500' : 'text-(--muted-fg)'
              }`}>
                {comment.vote_score}
              </span>
              <button
                onClick={() => handleVote(comment.id, 'DOWN')}
                className={`flex items-center gap-1 text-xs transition-colors ${
                  comment.user_vote === 'DOWN' ? 'text-red-500 font-semibold' : 'text-(--muted-fg) hover:text-red-500'
                }`}
              >
                <ThumbsDown className="w-3.5 h-3.5" />
              </button>
              {!isReply && (
                <button
                  onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
                  className="text-xs text-(--muted-fg) hover:text-(--primary) transition-colors"
                >
                  Reply
                </button>
              )}
              <button
                onClick={() => handleDelete(comment.id)}
                className="text-xs text-(--muted-fg) hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>

            {/* Reply input */}
            {replyTo === comment.id && (
              <div className="flex items-center gap-2 mt-3">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handlePost(replyText, comment.id)}
                  placeholder="Write a reply..."
                  className="flex-1 px-3 py-2 rounded-xl bg-(--muted)/50 border border-(--border-color) text-xs text-(--fg) placeholder:text-(--muted-fg) focus:outline-none focus:border-(--primary)"
                  autoFocus
                />
                <button
                  onClick={() => handlePost(replyText, comment.id)}
                  disabled={!replyText.trim() || submitting}
                  className="p-2 rounded-xl bg-(--primary) text-white hover:opacity-90 transition-all shadow-sm text-white disabled:opacity-50 hover:scale-105 active:scale-95 transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Replies */}
      {comment.replies?.map((reply) => renderComment(reply, true))}
    </div>
  );

  return (
    <div className="mt-6">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-sm font-semibold text-(--fg) hover:text-(--primary) transition-colors mb-4"
      >
        <MessageCircle className="w-4 h-4" />
        Discussion ({total})
        {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {expanded && (
        <div className="space-y-1">
          {/* New comment input */}
          <div className="flex items-center gap-3 mb-4">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handlePost(newComment)}
              placeholder="Add a comment..."
              className="flex-1 px-4 py-3 rounded-2xl bg-(--muted)/50 border border-(--border-color) text-sm text-(--fg) placeholder:text-(--muted-fg) focus:outline-none focus:border-(--primary) transition-colors"
            />
            <button
              onClick={() => handlePost(newComment)}
              disabled={!newComment.trim() || submitting}
              className="p-3 rounded-2xl bg-(--primary) text-white hover:opacity-90 transition-all shadow-sm text-white disabled:opacity-50 hover:scale-105 active:scale-95 transition-all shadow-sm"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="w-5 h-5 animate-spin text-(--muted-fg)" />
            </div>
          ) : comments.length === 0 ? (
            <p className="text-center text-xs text-(--muted-fg) py-6">No comments yet. Be the first to start the discussion!</p>
          ) : (
            <div className="divide-y divide-(--border-color)">
              {comments.map((c) => renderComment(c))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
