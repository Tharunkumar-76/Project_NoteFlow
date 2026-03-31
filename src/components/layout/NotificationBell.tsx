'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, Check, CheckCheck, X, MessageCircleQuestion, Calendar, Star, FileText, Info, Users } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import { useEventListener } from '@/components/providers/EventProvider';

interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [flash, setFlash] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount);
        }
      }
    } catch { /* empty */ }
  };

  useEffect(() => {
    fetchNotifications();
    // Still poll as a fallback, but less frequently since SSE handles real-time
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  // 🔴 SSE: Listen for real-time notification events
  const handleRealtimeNotification = useCallback((data: any) => {
    // Add the new notification to the top of the list
    const newNotif: Notification = {
      id: Date.now(), // temporary ID
      type: data.type || 'SYSTEM',
      title: data.title,
      message: data.message || '',
      link: data.link || null,
      is_read: false,
      created_at: new Date().toISOString(),
    };
    setNotifications(prev => [newNotif, ...prev]);
    setUnreadCount(prev => prev + 1);

    // Flash the bell
    setFlash(true);
    setTimeout(() => setFlash(false), 2000);

    // Re-fetch to get the real DB notification with proper ID
    setTimeout(fetchNotifications, 1000);
  }, []);

  useEventListener('notification', handleRealtimeNotification);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAsRead = async (notifId: number) => {
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'read', notificationId: notifId })
      });
      setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch { /* empty */ }
  };

  const markAllRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'read_all' })
      });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch { /* empty */ }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'DOUBT_REPLY': return <MessageCircleQuestion className="w-4 h-4 text-blue-500" />;
      case 'EVENT': return <Calendar className="w-4 h-4 text-purple-500" />;
      case 'REPUTATION': return <Star className="w-4 h-4 text-amber-500" />;
      case 'NOTE_UPLOAD': return <FileText className="w-4 h-4 text-emerald-500" />;
      case 'SYSTEM': return <Info className="w-4 h-4 text-indigo-500" />;
      case 'GROUP_JOIN': return <Users className="w-4 h-4 text-blue-600" />;
      case 'GROUP_MESSAGE': return <MessageCircleQuestion className="w-4 h-4 text-cyan-500" />;
      default: return <Info className="w-4 h-4 text-(--muted-fg)" />;
    }
  };

  const handleNotifClick = (notif: Notification) => {
    if (!notif.is_read) markAsRead(notif.id);
    if (notif.link) {
      window.location.href = notif.link;
    }
    setIsOpen(false);
  };

  return (
    <div className="relative group" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 rounded-full bg-white border-2 border-slate-100 flex items-center justify-center shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:shadow-[0_8px_40px_rgb(44,100,209,0.2)] hover:border-(--primary)/30 transition-all duration-300 text-slate-600 hover:text-(--primary) active:scale-95 ${flash ? 'animate-bounce text-amber-500 border-amber-300' : ''}`}
      >
        <Bell className={`w-6 h-6 transition-colors ${flash ? 'fill-amber-100' : ''}`} />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 min-w-[22px] h-[22px] bg-red-500 text-white text-[11px] font-black rounded-full flex items-center justify-center px-1.5 shadow-md shadow-red-500/30 animate-in zoom-in duration-300 border-2 border-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute bottom-full mb-4 w-[calc(100vw-2rem)] sm:w-[420px] max-h-[480px] bg-(--card) rounded-3xl border border-(--border-color) shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] z-50 overflow-hidden animate-in slide-in-from-bottom-5 fade-in duration-300 origin-bottom-right -right-2 sm:right-0">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-(--border-color) bg-linear-to-b from-(--muted)/20 to-transparent">
            <h3 className="text-[15px] font-black text-(--fg) tracking-tight flex items-center gap-2">
              <Bell className="w-4 h-4 text-(--primary)" /> Notifications
            </h3>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button onClick={markAllRead} className="text-[11px] font-bold text-(--primary) hover:underline flex items-center gap-1">
                  <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                </button>
              )}
              <button onClick={() => setIsOpen(false)} className="p-1 rounded-lg hover:bg-(--muted) text-(--muted-fg)">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="overflow-y-auto max-h-[400px] custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="py-16 text-center text-(--muted-fg)">
                <Bell className="w-8 h-8 mx-auto mb-3 opacity-30" />
                <p className="text-sm font-medium">No notifications yet</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => handleNotifClick(notif)}
                  className={`flex items-start gap-3 px-5 py-3.5 cursor-pointer transition-colors border-b border-(--border-color)/50 last:border-b-0 ${
                    notif.is_read ? 'hover:bg-(--muted)/20' : 'bg-(--primary)/5 hover:bg-(--primary)/10'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${notif.is_read ? 'bg-(--muted)/30' : 'bg-(--primary)/10'}`}>
                    {getTypeIcon(notif.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm leading-snug ${notif.is_read ? 'text-(--muted-fg) font-medium' : 'text-(--fg) font-bold'}`}>
                      {notif.title}
                    </p>
                    {notif.message && (
                      <p className="text-xs text-(--muted-fg) mt-1 line-clamp-2">{notif.message}</p>
                    )}
                    <p className="text-[10px] text-(--muted-fg) mt-1.5 uppercase tracking-wider font-bold">
                      {formatRelativeTime(notif.created_at)}
                    </p>
                  </div>
                  {!notif.is_read && (
                    <div className="w-2 h-2 rounded-full bg-(--primary) shrink-0 mt-2 animate-pulse"></div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Footer link to full notifications page */}
          <a
            href="/notifications"
            className="flex items-center justify-center gap-2 px-6 py-3.5 border-t border-(--border-color) text-sm font-bold text-(--primary) hover:bg-(--primary)/5 transition-colors"
          >
            View All Notifications
          </a>
        </div>
      )}
    </div>
  );
}
