'use client';

import { useState, useEffect, useCallback } from 'react';
import { Bell, CheckCheck, MessageCircleQuestion, Calendar, Star, FileText, Info, Users, ShieldAlert, ExternalLink, Inbox, Filter } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import { useRouter } from 'next/navigation';

interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

type FilterType = 'ALL' | 'UNREAD' | 'SYSTEM' | 'EVENT' | 'DOUBT_REPLY' | 'REPUTATION' | 'NOTE_UPLOAD' | 'GROUP_JOIN' | 'GROUP_MESSAGE';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('ALL');
  const router = useRouter();

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount);
        }
      }
    } catch { /* empty */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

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

  const handleNotifClick = (notif: Notification) => {
    if (!notif.is_read) markAsRead(notif.id);
    if (notif.link) {
      router.push(notif.link);
    }
  };

  const getTypeIcon = (type: string, size = 'w-5 h-5') => {
    switch (type) {
      case 'DOUBT_REPLY': return <MessageCircleQuestion className={`${size} text-blue-500`} />;
      case 'EVENT': return <Calendar className={`${size} text-purple-500`} />;
      case 'REPUTATION': return <Star className={`${size} text-amber-500`} />;
      case 'NOTE_UPLOAD': return <FileText className={`${size} text-emerald-500`} />;
      case 'SYSTEM': return <ShieldAlert className={`${size} text-indigo-500`} />;
      case 'GROUP_JOIN': return <Users className={`${size} text-blue-600`} />;
      case 'GROUP_MESSAGE': return <MessageCircleQuestion className={`${size} text-cyan-500`} />;
      default: return <Info className={`${size} text-(--muted-fg)`} />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'DOUBT_REPLY': return 'bg-blue-500/10';
      case 'EVENT': return 'bg-purple-500/10';
      case 'REPUTATION': return 'bg-amber-500/10';
      case 'NOTE_UPLOAD': return 'bg-emerald-500/10';
      case 'SYSTEM': return 'bg-indigo-500/10';
      case 'GROUP_JOIN': return 'bg-blue-600/10';
      case 'GROUP_MESSAGE': return 'bg-cyan-500/10';
      default: return 'bg-(--muted)/30';
    }
  };

  const getTypeAccent = (type: string) => {
    switch (type) {
      case 'DOUBT_REPLY': return 'bg-blue-500';
      case 'EVENT': return 'bg-purple-500';
      case 'REPUTATION': return 'bg-amber-500';
      case 'NOTE_UPLOAD': return 'bg-emerald-500';
      case 'SYSTEM': return 'bg-indigo-500';
      case 'GROUP_JOIN': return 'bg-blue-600';
      case 'GROUP_MESSAGE': return 'bg-cyan-500';
      default: return 'bg-slate-500';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'DOUBT_REPLY': return 'Doubt Reply';
      case 'EVENT': return 'Event';
      case 'REPUTATION': return 'Reputation';
      case 'NOTE_UPLOAD': return 'Note Upload';
      case 'SYSTEM': return 'System';
      case 'GROUP_JOIN': return 'Group Join';
      case 'GROUP_MESSAGE': return 'Group Message';
      default: return type;
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'ALL') return true;
    if (filter === 'UNREAD') return !n.is_read;
    return n.type === filter;
  });

  // Group notifications by date
  const groupByDate = (notifs: Notification[]) => {
    const groups: { [key: string]: Notification[] } = {};
    notifs.forEach(n => {
      const date = new Date(n.created_at);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      let key: string;
      if (date.toDateString() === today.toDateString()) {
        key = 'Today';
      } else if (date.toDateString() === yesterday.toDateString()) {
        key = 'Yesterday';
      } else {
        key = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
      }

      if (!groups[key]) groups[key] = [];
      groups[key].push(n);
    });
    return groups;
  };

  const grouped = groupByDate(filteredNotifications);

  const filterButtons: { value: FilterType; label: string; icon?: React.ReactNode }[] = [
    { value: 'ALL', label: 'All' },
    { value: 'UNREAD', label: `Unread (${unreadCount})` },
    { value: 'SYSTEM', label: 'System', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
    { value: 'EVENT', label: 'Events', icon: <Calendar className="w-3.5 h-3.5" /> },
    { value: 'NOTE_UPLOAD', label: 'Notes', icon: <FileText className="w-3.5 h-3.5" /> },
    { value: 'REPUTATION', label: 'Reputation', icon: <Star className="w-3.5 h-3.5" /> },
    { value: 'GROUP_MESSAGE', label: 'Groups', icon: <Users className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fade-in max-w-4xl mx-auto space-y-6 sm:space-y-8 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight flex items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
              <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-500" />
            </div>
            Notifications
          </h1>
          <p className="text-(--muted-fg) mt-1.5 sm:mt-2 text-sm sm:text-lg">All your notifications in one place.</p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-2 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs sm:text-sm hover:bg-indigo-700 shadow-lg shadow-indigo-600/20 transition-all active:scale-95 shrink-0"
          >
            <CheckCheck className="w-4 h-4" />
            <span className="hidden sm:inline">Mark all as read</span>
            <span className="sm:hidden">Read all</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 scrollbar-hide">
        <Filter className="w-4 h-4 text-(--muted-fg) shrink-0" />
        {filterButtons.map(fb => (
          <button
            key={fb.value}
            onClick={() => setFilter(fb.value)}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex items-center gap-1 sm:gap-1.5 ${
              filter === fb.value
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-(--muted)/40 text-(--muted-fg) hover:bg-(--muted)/70 hover:text-(--fg)'
            }`}
          >
            {fb.icon}
            {fb.label}
          </button>
        ))}
      </div>

      {/* Notification List */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-(--card) rounded-2xl border border-(--border-color) p-5 animate-pulse">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-(--muted)/50 shrink-0"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-(--muted)/50 rounded w-3/4"></div>
                  <div className="h-3 bg-(--muted)/30 rounded w-full"></div>
                  <div className="h-3 bg-(--muted)/20 rounded w-1/4"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredNotifications.length === 0 ? (
        <div className="bg-(--card) rounded-2xl sm:rounded-3xl border border-(--border-color) p-8 sm:p-16 text-center">
          <Inbox className="w-16 h-16 mx-auto mb-4 text-(--muted-fg) opacity-30" />
          <h3 className="text-xl font-bold text-(--fg) mb-2">
            {filter === 'ALL' ? 'No notifications yet' : `No ${filter.toLowerCase().replace('_', ' ')} notifications`}
          </h3>
          <p className="text-(--muted-fg) max-w-sm mx-auto">
            {filter === 'ALL'
              ? 'When you receive notifications, they will appear here.'
              : 'Try a different filter to see more notifications.'}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([dateLabel, notifs]) => (
            <div key={dateLabel}>
              <h2 className="text-xs font-black uppercase tracking-widest text-(--muted-fg) mb-3 px-1">{dateLabel}</h2>
              <div className="space-y-2">
                {notifs.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => handleNotifClick(notif)}
                    className={`group relative bg-(--card) rounded-2xl border border-(--border-color) overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-lg hover:shadow-slate-200/10 hover:border-(--border-color)/80 ${
                      !notif.is_read ? 'border-l-0' : ''
                    }`}
                  >
                    {/* Left accent bar for unread */}
                    {!notif.is_read && (
                      <div className={`absolute top-0 left-0 w-1 h-full ${getTypeAccent(notif.type)}`}></div>
                    )}
                    
                    <div className="flex items-start gap-3 sm:gap-4 p-3.5 sm:p-5">
                      {/* Icon */}
                      <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 transition-colors ${getTypeColor(notif.type)}`}>
                        {getTypeIcon(notif.type)}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <p className={`text-[15px] leading-snug ${notif.is_read ? 'text-(--muted-fg) font-medium' : 'text-(--fg) font-bold'}`}>
                              {notif.title}
                            </p>
                            {notif.message && (
                              <p className="text-sm text-(--muted-fg) mt-1.5 line-clamp-2 leading-relaxed">
                                {notif.message}
                              </p>
                            )}
                          </div>
                          {!notif.is_read && (
                            <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0 mt-1.5 shadow-[0_0_8px_rgb(99,102,241,0.5)]"></div>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-3 mt-3">
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${getTypeColor(notif.type)} ${
                            notif.type === 'DOUBT_REPLY' ? 'text-blue-600' :
                            notif.type === 'EVENT' ? 'text-purple-600' :
                            notif.type === 'REPUTATION' ? 'text-amber-600' :
                            notif.type === 'NOTE_UPLOAD' ? 'text-emerald-600' :
                            notif.type === 'SYSTEM' ? 'text-indigo-600' : 
                            notif.type === 'GROUP_JOIN' ? 'text-blue-600' :
                            notif.type === 'GROUP_MESSAGE' ? 'text-cyan-600' : 'text-(--muted-fg)'
                          }`}>
                            {getTypeLabel(notif.type)}
                          </span>
                          <span className="text-[11px] text-(--muted-fg) font-bold">
                            {formatRelativeTime(notif.created_at)}
                          </span>
                          {notif.link && (
                            <span className="text-[11px] text-indigo-500 font-bold flex items-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                              <ExternalLink className="w-3 h-3" /> Open
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
