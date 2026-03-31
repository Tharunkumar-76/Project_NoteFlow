'use client';

import { useState, useEffect } from 'react';
import { Bookmark, FolderPlus } from 'lucide-react';

interface BookmarkButtonProps {
  itemType: 'NOTE' | 'VIDEO' | 'DOUBT' | 'IDEA';
  itemId: number;
  size?: 'sm' | 'md';
  className?: string;
}

export default function BookmarkButton({ itemType, itemId, size = 'md', className = '' }: BookmarkButtonProps) {
  const [bookmarked, setBookmarked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch(`/api/bookmarks/check?itemType=${itemType}&itemId=${itemId}`);
        if (res.ok) {
          const data = await res.json();
          setBookmarked(data.bookmarked);
        }
      } catch {}
    };
    check();
  }, [itemType, itemId]);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch('/api/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemType, itemId }),
      });
      if (res.ok) {
        const data = await res.json();
        setBookmarked(data.bookmarked);
        if (data.bookmarked) {
          setAnimate(true);
          setTimeout(() => setAnimate(false), 600);
        }
      }
    } catch {}
    setLoading(false);
  };

  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  return (
    <button
      onClick={toggle}
      disabled={loading}
      title={bookmarked ? 'Remove bookmark' : 'Bookmark'}
      className={`
        group relative p-1.5 rounded-lg transition-all duration-200
        ${bookmarked
          ? 'text-amber-500 hover:text-amber-600'
          : 'text-(--muted-fg) hover:text-amber-500'
        }
        hover:bg-amber-500/10 
        disabled:opacity-50
        ${animate ? 'scale-125' : 'scale-100'}
        ${className}
      `}
      style={{ transition: 'transform 0.3s cubic-bezier(.47,1.64,.41,.8), color 0.2s' }}
    >
      <Bookmark
        className={`${iconSize} transition-all ${bookmarked ? 'fill-current' : ''}`}
      />
    </button>
  );
}
