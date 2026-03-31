'use client';

import { useState } from 'react';
import { BarChart3, CheckCircle2, User, Clock, Trash2 } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';

interface PollOption {
  id: number;
  option_text: string;
  vote_count: number;
}

interface Poll {
  id: number;
  question: string;
  poll_type: string;
  is_anonymous: boolean;
  expires_at: string | null;
  created_at: string;
  author_name: string;
  author_avatar?: string;
  author_role: string;
  subject_name?: string;
  course_code?: string;
  total_votes: number;
  user_voted_option: number | null;
  options: PollOption[];
}

interface PollCardProps {
  poll: Poll;
  onRefresh: () => void;
  currentUserRole?: string;
}

export default function PollCard({ poll, onRefresh, currentUserRole }: PollCardProps) {
  const [voting, setVoting] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(poll.user_voted_option);
  const hasVoted = poll.user_voted_option !== null;
  const isExpired = poll.expires_at ? new Date(poll.expires_at) < new Date() : false;
  const showResults = hasVoted || isExpired;
  const maxVotes = Math.max(...poll.options.map(o => o.vote_count), 1);

  const handleVote = async (optionId: number) => {
    if (voting || isExpired) return;
    setVoting(true);
    setSelectedOption(optionId);
    try {
      const res = await fetch('/api/polls/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pollId: poll.id, optionId }),
      });
      if (res.ok) onRefresh();
    } catch {}
    setVoting(false);
  };

  const handleDelete = async () => {
    try {
      await fetch('/api/polls', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pollId: poll.id }),
      });
      onRefresh();
    } catch {}
  };

  return (
    <div className="glass-card rounded-2xl border border-(--border-color) p-4 sm:p-5 hover:border-(--primary)/20 transition-all group">
      {/* Header */}
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center shrink-0">
          <BarChart3 className="w-5 h-5 text-violet-500" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-(--muted-fg)">{poll.author_name}</span>
            {poll.author_role === 'TEACHER' && (
              <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded-full">Professor</span>
            )}
            <span className="text-[10px] text-(--muted-fg)">· {formatRelativeTime(poll.created_at)}</span>
          </div>
          {poll.subject_name && (
            <span className="text-[10px] text-(--primary) font-semibold">{poll.course_code}</span>
          )}
        </div>
        {(currentUserRole === 'ADMIN' || currentUserRole === 'TEACHER') && (
          <button
            onClick={handleDelete}
            className="p-1.5 rounded-lg text-(--muted-fg) hover:text-red-500 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Question */}
      <h3 className="text-sm font-semibold text-(--fg) mb-4 leading-relaxed">{poll.question}</h3>

      {/* Options */}
      <div className="space-y-2">
        {poll.options.map((option) => {
          const percentage = poll.total_votes > 0 ? Math.round((option.vote_count / poll.total_votes) * 100) : 0;
          const isUserVote = selectedOption === option.id || poll.user_voted_option === option.id;

          return showResults ? (
            /* Results view */
            <div key={option.id} className="relative overflow-hidden rounded-xl">
              <div
                className={`absolute inset-0 rounded-xl transition-all duration-700 ease-out ${
                  isUserVote ? 'bg-(--primary)/15' : 'bg-(--muted)/60'
                }`}
                style={{ width: `${percentage}%` }}
              />
              <div className={`relative flex items-center justify-between px-4 py-3 rounded-xl border ${
                isUserVote ? 'border-(--primary)/30' : 'border-transparent'
              }`}>
                <div className="flex items-center gap-2">
                  {isUserVote && <CheckCircle2 className="w-4 h-4 text-(--primary)" />}
                  <span className={`text-sm ${isUserVote ? 'font-semibold text-(--fg)' : 'text-(--fg)/80'}`}>
                    {option.option_text}
                  </span>
                </div>
                <span className={`text-sm font-bold ${isUserVote ? 'text-(--primary)' : 'text-(--muted-fg)'}`}>
                  {percentage}%
                </span>
              </div>
            </div>
          ) : (
            /* Voting view */
            <button
              key={option.id}
              onClick={() => handleVote(option.id)}
              disabled={voting}
              className={`w-full px-4 py-3 rounded-xl border text-sm text-left transition-all ${
                selectedOption === option.id
                  ? 'border-(--primary) bg-(--primary)/10 text-(--primary) font-semibold'
                  : 'border-(--border-color) hover:border-(--primary)/30 hover:bg-(--muted)/50 text-(--fg)/80'
              } disabled:opacity-60`}
            >
              {option.option_text}
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-(--border-color)">
        <div className="flex items-center gap-1 text-xs text-(--muted-fg)">
          <User className="w-3.5 h-3.5" />
          {poll.total_votes} vote{poll.total_votes !== 1 ? 's' : ''}
        </div>
        <div className="flex items-center gap-2">
          {isExpired && (
            <span className="text-[10px] font-bold text-red-500 bg-red-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
              <Clock className="w-3 h-3" /> Expired
            </span>
          )}
          {poll.poll_type === 'KNOWLEDGE_CHECK' && (
            <span className="text-[10px] font-bold text-violet-500 bg-violet-500/10 px-2 py-0.5 rounded-full">Knowledge Check</span>
          )}
        </div>
      </div>
    </div>
  );
}
