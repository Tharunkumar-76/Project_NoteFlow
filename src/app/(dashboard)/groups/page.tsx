'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Users, Plus, Search, MessageCircle, ArrowLeft, Send, Crown, LogOut, UserPlus, Loader2, X, Flag, CheckCircle, XCircle, Clock, Paperclip, FileText, Download, Image as ImageIcon, BookOpen, Info, Pin, FileCode, PlaySquare } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { formatRelativeTime } from '@/lib/utils';
import { useEventListener, useEvents } from '@/components/providers/EventProvider';
import ReportModal from '@/components/ui/ReportModal';

// Interfaces
interface Group {
  id: number;
  name: string;
  description: string | null;
  subject: string | null;
  color: string;
  max_members: number;
  member_count: number;
  pending_count?: number;
  creator_name: string;
  isMember: boolean;
  isRequested?: boolean;
  created_at: string;
}

interface Member {
  user_id: number;
  name: string;
  avatar_url: string | null;
  role: string;
  user_role: string;
  reputation_points?: number;
}

interface Message {
  id: number;
  user_id: number;
  name: string;
  avatar_url: string | null;
  message: string;
  message_type?: 'TEXT' | 'IMAGE' | 'FILE' | 'NOTE' | 'PAPER' | 'VIDEO';
  attachment_url?: string;
  attachment_name?: string;
  shared_note_id?: number;
  shared_paper_id?: number;
  shared_video_id?: number;
  note_title?: string;
  note_file_url?: string;
  note_subject?: string;
  paper_title?: string;
  paper_file_url?: string;
  paper_subject?: string;
  video_title?: string;
  video_url?: string;
  video_thumbnail?: string;
  video_subject?: string;
  created_at: string;
  is_pinned?: boolean;
  is_deleted?: boolean;
}

interface JoinRequest {
  id: number;
  user_id: number;
  name: string;
  avatar_url: string | null;
  message: string | null;
  reputation_points: number;
  status: string;
  created_at: string;
}

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<string>('STUDENT');
  const [currentUserName, setCurrentUserName] = useState<string>('Unknown User');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<number | null>(null);
  const [groupDetail, setGroupDetail] = useState<any>(null);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [reportModal, setReportModal] = useState<{isOpen: boolean, id: number}>({ isOpen: false, id: 0 });
  const [joinModal, setJoinModal] = useState<{isOpen: boolean, groupId: number, groupName: string, message: string}>({ isOpen: false, groupId: 0, groupName: '', message: '' });
  const [activeTab, setActiveTab] = useState<'CHAT' | 'REQUESTS'>('CHAT');
  const [uploading, setUploading] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [notes, setNotes] = useState<any[]>([]);
  const [noteSearch, setNoteSearch] = useState('');
  const [notesLoading, setNotesLoading] = useState(false);

  const [showPaperModal, setShowPaperModal] = useState(false);
  const [papers, setPapers] = useState<any[]>([]);
  const [paperSearch, setPaperSearch] = useState('');
  const [papersLoading, setPapersLoading] = useState(false);

  const [showVideoModal, setShowVideoModal] = useState(false);
  const [videos, setVideos] = useState<any[]>([]);
  const [videoSearch, setVideoSearch] = useState('');
  const [videosLoading, setVideosLoading] = useState(false);

  const [confirmShare, setConfirmShare] = useState<{isOpen: boolean, type: 'NOTE'|'PAPER'|'VIDEO', id: number, title: string} | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [fileCaption, setFileCaption] = useState('');
  
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  
  const [showInfoPanel, setShowInfoPanel] = useState(false); // For mobile toggle
  const [leftPanelWidth, setLeftPanelWidth] = useState(380);
  const [isResizing, setIsResizing] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize(); // Init
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      e.preventDefault();
      setLeftPanelWidth(Math.max(280, Math.min(600, e.clientX)));
    };
    const handleMouseUp = () => setIsResizing(false);
    
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { showToast } = useToast();
  const { isConnected } = useEvents();

  useEffect(() => {
    if (showCreate || joinModal.isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [showCreate, joinModal.isOpen]);

  const [createForm, setCreateForm] = useState({
    name: '', description: '', subject: '', color: 'bg-blue-500', maxMembers: 20
  });

  const GROUP_COLORS = [
    'bg-blue-500', 'bg-emerald-500', 'bg-violet-500', 'bg-amber-500',
    'bg-rose-500', 'bg-cyan-500', 'bg-pink-500', 'bg-lime-500', 'bg-slate-700'
  ];

  const fetchGroups = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/groups', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setGroups(data.groups);
        if (data.currentUserRole) setCurrentUserRole(data.currentUserRole);
        if (data.currentUserName) setCurrentUserName(data.currentUserName);
      }
    } catch (err) {}
    finally { setLoading(false); }
  };

  const fetchGroupDetail = async (id: number) => {
    try {
      const res = await fetch(`/api/groups?id=${id}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setGroupDetail((prev: any) => {
            if (!prev || prev.group?.id !== id) {
                 setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'auto' }), 100);
            }
            return data;
        });
        if (data.currentUserRole) setCurrentUserRole(data.currentUserRole);
        if (data.currentUserName) setCurrentUserName(data.currentUserName);
      }
    } catch {}
  };

  useEffect(() => { fetchGroups(); }, []);

  useEffect(() => {
    if (selectedGroup) {
      fetchGroupDetail(selectedGroup);
      const interval = setInterval(() => fetchGroupDetail(selectedGroup), 10000);
      return () => clearInterval(interval);
    }
  }, [selectedGroup]);

  // SSE Handlers...
  const handleNewMessage = useCallback((data: any) => {
    if (selectedGroup && data.group_id === selectedGroup) {
      setGroupDetail((prev: any) => {
        if (!prev) return prev;
        const exists = prev.messages?.some((m: any) => m.id === data.id);
        if (exists) return prev;
        return { ...prev, messages: [...(prev.messages || []), data] };
      });
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }
  }, [selectedGroup]);
  useEventListener('group_message', handleNewMessage);

  const handleMemberJoined = useCallback((data: any) => {
    if (selectedGroup && data.groupId === selectedGroup) {
      fetchGroupDetail(selectedGroup);
      showToast('info', 'Member Joined', `${data.userName} joined the group`);
    }
    fetchGroups();
  }, [selectedGroup, showToast]);
  useEventListener('group_member_joined', handleMemberJoined);

  const handleMemberLeft = useCallback((data: any) => {
    if (selectedGroup && data.groupId === selectedGroup) {
      fetchGroupDetail(selectedGroup);
      showToast('info', 'Member Left', `${data.userName} left the group`);
    }
    fetchGroups();
  }, [selectedGroup, showToast]);
  useEventListener('group_member_left', handleMemberLeft);

  const handleJoinRequest = useCallback((data: any) => {
    if (selectedGroup && data.groupId === selectedGroup) {
      fetchGroupDetail(selectedGroup);
      showToast('info', 'New Join Request', `${data.userName} wants to join`);
    }
    fetchGroups();
  }, [selectedGroup, showToast]);
  useEventListener('group_join_request', handleJoinRequest);

  const handleJoinApproved = useCallback((data: any) => {
    showToast('success', 'Request Approved!', `You are now a member of ${data.groupName}`);
    fetchGroups();
    if (selectedGroup === data.groupId) fetchGroupDetail(data.groupId);
  }, [selectedGroup, showToast]);
  useEventListener('group_join_approved', handleJoinApproved);

  // Actions
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name.trim()) return;
    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', ...createForm })
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', 'Group Created!', 'Your study group is ready.');
        setShowCreate(false);
        setCreateForm({ name: '', description: '', subject: '', color: GROUP_COLORS[0], maxMembers: 20 });
        fetchGroups();
      } else showToast('error', 'Error', data.error || 'Failed to create group');
    } catch {}
  };

  const submitJoinRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join', groupId: joinModal.groupId, message: joinModal.message })
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', 'Request Sent!', 'The group creator will review your request.');
        setJoinModal({ isOpen: false, groupId: 0, groupName: '', message: '' });
        fetchGroups();
        if (selectedGroup === joinModal.groupId) fetchGroupDetail(joinModal.groupId);
      } else showToast('error', 'Error', data.error || 'Failed to send request');
    } catch {} finally { setSending(false); }
  };

  const handleApprove = async (requestId: number) => {
    try {
      await fetch('/api/groups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'approve_join', requestId }) });
      showToast('success', 'Approved', 'User has been added to the group');
      if (selectedGroup) fetchGroupDetail(selectedGroup);
      fetchGroups();
    } catch {}
  };

  const handleReject = async (requestId: number) => {
    try {
      await fetch('/api/groups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reject_join', requestId }) });
      showToast('info', 'Rejected', 'Request has been declined');
      if (selectedGroup) fetchGroupDetail(selectedGroup);
    } catch {}
  };

  const handleLeave = async (groupId: number) => {
    try {
      await fetch('/api/groups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'leave', groupId }) });
      showToast('info', 'Left group', 'You have left the group.');
      setSelectedGroup(null);
      setGroupDetail(null);
      fetchGroups();
    } catch {}
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedGroup || sending) return;
    setSending(true);
    try {
      await fetch('/api/groups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'message', groupId: selectedGroup, message: newMessage }) });
      setNewMessage('');
    } catch {} finally { setSending(false); }
  };

  // Message action handlers
  const handleDeleteMessage = async () => {
     if (!deleteConfirmId) return;
     try {
       await fetch('/api/groups', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ action: 'delete_message', groupId: selectedGroup, messageId: deleteConfirmId })
       });
       if (selectedGroup) fetchGroupDetail(selectedGroup);
     } catch {} finally {
       setDeleteConfirmId(null);
     }
  };

  const handlePinMessage = async (msgId: number) => {
     try {
       await fetch('/api/groups', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ action: 'pin_message', groupId: selectedGroup, messageId: msgId })
       });
       showToast('success', 'Pinned!', 'Message pinned status updated');
       if (selectedGroup) fetchGroupDetail(selectedGroup);
     } catch {}
  };

  const handleAnnounce = async (msgText: string) => {
     try {
       await fetch('/api/groups', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ action: 'message', groupId: selectedGroup, message: '📢 ANNOUNCEMENT: ' + msgText })
       });
       showToast('success', 'Announcement Made', 'Message promoted to Announcement');
       if (selectedGroup) fetchGroupDetail(selectedGroup);
     } catch {}
  };

  const handleAddEvent = (msgText: string) => {
     window.open(`/events?prefill=${encodeURIComponent(msgText)}`, '_blank');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedGroup) return;
    setPendingFile(file);
    setFileCaption('');
    const ext = file.name.split('.').pop()?.toLowerCase();
    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext || '');
    if (isImage) setPreviewUrl(URL.createObjectURL(file));
    else setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const cancelFilePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPendingFile(null);
    setPreviewUrl(null);
    setFileCaption('');
  };

  const confirmFileShare = async () => {
    if (!pendingFile || !selectedGroup) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', pendingFile);
      formData.append('groupId', String(selectedGroup));
      const res = await fetch('/api/groups/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!data.success) { showToast('error', 'Upload Failed', data.error || 'Could not upload file'); return; }
      const caption = fileCaption.trim() || pendingFile.name;
      await fetch('/api/groups', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'message', groupId: selectedGroup, message: caption, messageType: data.type, attachmentUrl: data.url, attachmentName: data.fileName })
      });
      showToast('success', 'Sent!', data.type === 'IMAGE' ? 'Photo shared' : 'File shared');
      cancelFilePreview();
    } catch { showToast('error', 'Error', 'Upload failed'); } 
    finally { setUploading(false); }
  };

  const fetchNotes = async () => {
    setNotesLoading(true);
    try {
      const res = await fetch('/api/notes');
      const data = await res.json();
      if (Array.isArray(data)) setNotes(data);
      else if (data.notes) setNotes(data.notes);
    } catch {} finally { setNotesLoading(false); }
  };

  const fetchPapers = async () => {
    setPapersLoading(true);
    try {
      const res = await fetch('/api/papers');
      const data = await res.json();
      if (Array.isArray(data)) setPapers(data);
      else if (data.papers) setPapers(data.papers);
    } catch {} finally { setPapersLoading(false); }
  };

  const fetchVideos = async () => {
    setVideosLoading(true);
    try {
      const res = await fetch('/api/videos');
      const data = await res.json();
      if (Array.isArray(data)) setVideos(data);
      else if (data.videos) setVideos(data.videos);
    } catch {} finally { setVideosLoading(false); }
  };

  const handleShareResource = async () => {
    if (!selectedGroup || !confirmShare) return;
    try {
      const { type, id } = confirmShare;
      let action = '';
      const payload: any = { groupId: selectedGroup };
      
      if (type === 'NOTE') { action = 'share_note'; payload.noteId = id; }
      else if (type === 'PAPER') { action = 'share_paper'; payload.paperId = id; }
      else if (type === 'VIDEO') { action = 'share_video'; payload.videoId = id; }

      payload.action = action;

      await fetch('/api/groups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const displayType = type.charAt(0) + type.slice(1).toLowerCase();
      showToast('success', 'Shared!', `${displayType} shared to the group`);
      setShowNoteModal(false);
      setShowPaperModal(false);
      setShowVideoModal(false);
      setConfirmShare(null);
    } catch { showToast('error', 'Error', 'Could not share resource'); }
  };

  const filtered = groups.filter(g =>
    !search || g.name.toLowerCase().includes(search.toLowerCase()) || g.subject?.toLowerCase().includes(search.toLowerCase())
  );

  const getBackgroundClass = (colorStr: string) => colorStr.startsWith('bg-') ? colorStr : 'bg-blue-500';
  const getBackgroundStyle = (colorStr: string) => colorStr.startsWith('bg-') ? {} : { backgroundColor: colorStr };

  // Helper to determine if consecutive messages belong to same user within a timeframe
  const isConsecutive = (messages: Message[], index: number) => {
     if (index === 0) return false;
     const current = messages[index];
     const prev = messages[index - 1];
     if (current.user_id !== prev.user_id) return false;
     
     // Optional: Check timestamp within 5 mins
     const date1 = new Date(current.created_at).getTime();
     const date2 = new Date(prev.created_at).getTime();
     if (date1 - date2 > 5 * 60 * 1000) return false;
     return true;
  };

  return (
    <div className="flex h-[calc(100vh-80px)] w-full overflow-hidden bg-white text-slate-800 font-sans border border-slate-200 rounded-3xl shadow-sm">
      
      {/* 1. LEFT SIDEBAR: Groups List */}
      <div 
        className={`shrink-0 border-r border-slate-200 flex flex-col bg-slate-50/50 relative ${selectedGroup ? 'hidden md:flex' : 'flex w-full md:w-auto'}`}
        style={{ width: isMobile ? '100%' : `${leftPanelWidth}px` }}
      >
        {!isMobile && (
          <div 
            className="absolute top-0 right-[-3px] bottom-0 w-1.5 cursor-col-resize hover:bg-blue-400 active:bg-blue-500 z-50 transition-colors"
            onMouseDown={(e) => { e.preventDefault(); setIsResizing(true); }}
          />
        )}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
            <div>
              <h1 className="text-xl font-black text-slate-800 tracking-tight">Study Groups</h1>
              <p className="text-xs text-slate-500 font-medium">Connect & Collaborate</p>
            </div>
            {(currentUserRole?.toUpperCase() === 'TEACHER' || currentUserRole?.toUpperCase() === 'ADMIN') && (
              <button onClick={() => setShowCreate(true)} className="p-2 bg-blue-600 text-white rounded-xl shadow-sm hover:shadow-md hover:bg-blue-700 transition-all" title="Create Group">
                <Plus className="w-5 h-5" />
              </button>
            )}
        </div>
        
        <div className="p-4 border-b border-slate-200 shrink-0">
             <div className="relative">
                 <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                 <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search groups..." className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400 font-medium text-slate-800 shadow-sm" />
             </div>
             <div className="flex gap-2 overflow-x-auto mt-3 pb-1 no-scrollbar text-xs">
                 <button className="px-3.5 py-1.5 bg-white border border-slate-200 shadow-sm text-slate-600 rounded-full font-bold whitespace-nowrap hover:bg-slate-50">All</button>
                 <button className="px-3.5 py-1.5 bg-white border border-slate-200 shadow-sm text-slate-600 rounded-full font-bold whitespace-nowrap hover:bg-slate-50">My Groups</button>
                 <button className="px-3.5 py-1.5 bg-white border border-slate-200 shadow-sm text-slate-600 rounded-full font-bold whitespace-nowrap hover:bg-slate-50">By semester</button>
                 <button className="px-3.5 py-1.5 bg-white border border-slate-200 shadow-sm text-slate-600 rounded-full font-bold whitespace-nowrap hover:bg-slate-50">Exam Prep</button>
             </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {loading ? (
                <div className="flex items-center justify-center py-10 opacity-50"><Loader2 className="w-6 h-6 animate-spin text-blue-500" /></div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-sm">No groups found.</div>
            ) : filtered.map(g => (
               <button key={g.id} onClick={() => setSelectedGroup(g.id)} className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all text-left group ${selectedGroup === g.id ? 'bg-white shadow-sm border border-slate-200/60 ring-1 ring-blue-500/20' : 'hover:bg-white border border-transparent'}`}>
                    <div className={`w-12 h-12 rounded-2xl text-white font-bold flex items-center justify-center shrink-0 shadow-sm text-lg ${getBackgroundClass(g.color)}`} style={getBackgroundStyle(g.color)}>
                        {g.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                       <h3 className={`font-bold truncate text-sm transition-colors ${selectedGroup === g.id ? 'text-blue-600' : 'text-slate-800'}`}>{g.name}</h3>
                       <p className="text-xs text-slate-500 truncate font-medium mt-0.5">{g.subject || 'General'} · {g.member_count} members</p>
                    </div>
                    {(currentUserRole?.toUpperCase() === 'TEACHER' || currentUserRole?.toUpperCase() === 'ADMIN') && (g.pending_count || 0) > 0 && (
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                    )}
               </button>
            ))}
        </div>
      </div>

      {/* 2 & 3. CENTER (Chat) & RIGHT (Info) */}
      {selectedGroup && groupDetail ? (
         <div className="flex-1 flex flex-col min-w-0 bg-white shadow-[-10px_0_20px_rgba(0,0,0,0.02)] z-10 relative">
            {/* Center Header */}
            <div className="h-16 lg:h-20 border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 bg-white shrink-0 z-20">
               <div className="flex items-center gap-3">
                  <button className="md:hidden p-2 -ml-2 text-slate-500 hover:bg-slate-100 rounded-xl transition-colors" onClick={() => setSelectedGroup(null)}><ArrowLeft className="w-5 h-5"/></button>
                  <div className={`w-10 h-10 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl text-white font-bold text-lg flex items-center justify-center shadow-sm ${getBackgroundClass(groupDetail.group.color)}`} style={getBackgroundStyle(groupDetail.group.color)}>
                      {groupDetail.group.name.charAt(0)}
                  </div>
                  <div className="flex flex-col">
                      <h2 className="font-black text-slate-800 text-[15px] sm:text-lg leading-tight tracking-tight">{groupDetail.group.name}</h2>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mt-0.5">
                          <Users className="w-3 h-3" /> {groupDetail.members?.length} members 
                          {isConnected && <span className="flex items-center font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded ml-1 border border-emerald-100"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full mr-1 animate-pulse" /> Live</span>}
                      </div>
                  </div>
               </div>
               <div className="flex items-center gap-2">
                  <button className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-xl transition-colors" onClick={() => setShowInfoPanel(!showInfoPanel)}><Info className="w-5 h-5"/></button>
               </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
                {/* 2. Chat Area */}
                <div className="flex-1 flex flex-col min-w-0 bg-slate-50/30 relative">
                     
                     {/* Tab Navigation for Admins inside chat area directly below header */}
                     {groupDetail.isAdmin && (
                        <div className="flex items-center gap-2 px-4 py-2 border-b border-slate-200 bg-white shrink-0 overflow-x-auto shadow-sm">
                            <button onClick={() => setActiveTab('CHAT')} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'CHAT' ? 'bg-slate-100 text-slate-800 shadow-inner' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}>
                              <MessageCircle className="w-3.5 h-3.5 inline mr-1.5" /> Chat
                            </button>
                            <button onClick={() => setActiveTab('REQUESTS')} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'REQUESTS' ? 'bg-slate-100 text-slate-800 shadow-inner' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}>
                              <UserPlus className="w-3.5 h-3.5 inline mr-1.5" /> Requests
                              {groupDetail.pendingRequests?.length > 0 && <span className="ml-1.5 bg-red-500 text-white rounded-full px-1.5 py-0.5 text-[9px]">{groupDetail.pendingRequests.length}</span>}
                            </button>
                        </div>
                     )}

                     {activeTab === 'CHAT' ? (
                       <>
                         {/* Messages List */}
                         <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 flex flex-col relative scroll-smooth custom-scrollbar">
                            {groupDetail.messages?.length === 0 ? (
                                <div className="text-center py-24 text-slate-500">
                                  <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-blue-50 flex items-center justify-center border border-blue-100 shadow-sm"><MessageCircle className="w-9 h-9 text-blue-500" /></div>
                                  <h3 className="text-lg font-black text-slate-800">No messages yet</h3>
                                  <p className="text-sm mt-1 text-slate-500">Be the first to start the conversation!</p>
                                </div>
                            ) : (
                                groupDetail.messages?.map((msg: Message, idx: number) => {
                                   const isMe = msg.user_id === groupDetail.currentUserId;
                                   const isSystem = msg.user_id === groupDetail.group.created_by && msg.message.includes("We're happy to have you here");
                                   
                                   const msgMember = groupDetail.members?.find((m: any) => m.user_id === msg.user_id);
                                   const isTeacher = msgMember?.role === 'TEACHER' || msgMember?.user_role === 'TEACHER';
                                   
                                   if (isSystem) {
                                      return (
                                        <div key={msg.id} className="flex justify-center my-6">
                                          <div className="bg-slate-100 text-slate-600 px-4 py-2 rounded-full text-xs font-bold border border-slate-200 flex items-center gap-2 shadow-sm">
                                             👋 {sanitizeText(msg.message)}
                                          </div>
                                        </div>
                                      );
                                   }

                                   const hideAvatar = isConsecutive(groupDetail.messages, idx);

                                   return (
                                     <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''} ${hideAvatar ? 'mt-1' : 'mt-4'} group/row`}>
                                       
                                       <div className={`w-9 h-9 mt-0.5 rounded-full flex items-center justify-center shrink-0 shadow-sm text-xs font-bold text-white ${isMe ? 'bg-blue-500' : 'bg-slate-300'} ${hideAvatar ? 'opacity-0 invisible' : 'opacity-100 visible'}`}>
                                          {!hideAvatar && (msg.avatar_url ? <img src={msg.avatar_url} className="w-full h-full object-cover rounded-full" alt="" /> : msg.name.charAt(0))}
                                       </div>

                                       <div className={`flex flex-col min-w-0 max-w-[75%] sm:max-w-[65%] gap-0.5 ${isMe ? 'items-end' : 'items-start'}`}>
                                         {!hideAvatar && (
                                           <div className="flex items-center gap-2 px-1 mb-0.5">
                                             <span className={`text-[12px] font-bold ${isTeacher ? 'text-amber-600' : isMe ? 'text-blue-600' : 'text-slate-700'}`}>
                                                 {isMe ? 'You' : msg.name}
                                             </span>
                                             {isTeacher && <span className="text-[9px] uppercase tracking-wider font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-sm">Teacher</span>}
                                             <span className="text-[10px] text-slate-400 font-medium">{formatRelativeTime(msg.created_at)}</span>
                                           </div>
                                         )}

                                         <div className={`relative group/msg flex items-center max-w-full gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                                            {/* MESSAGE CONTENT */}
                                            <div className="shrink min-w-0">
                                                {msg.is_deleted ? (
                                                    <div className="px-4 py-2.5 rounded-2xl text-[13px] italic font-medium text-slate-400 bg-slate-50 border border-slate-200">
                                                        This message was deleted
                                                    </div>
                                                ) : (msg.message_type === 'IMAGE' && msg.attachment_url) ? (
                                                  <div className={`rounded-xl overflow-hidden shadow-sm cursor-pointer transition-all border border-slate-200 ${isMe ? 'bg-blue-50 border-blue-100' : 'bg-white'} hover:shadow-md`} onClick={() => setLightboxUrl(msg.attachment_url!)}>
                                                    <img src={msg.attachment_url} alt="Photo" className="w-auto max-w-full sm:max-w-[280px] max-h-[260px] object-cover" loading="lazy" />
                                                  </div>
                                                ) : (msg.message_type === 'FILE' && msg.attachment_url) ? (
                                                  <a href={msg.attachment_url} download target="_blank" className={`flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-sm w-full hover:shadow-md transition-all ${isMe ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200'}`}>
                                                    <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
                                                      <FileText className="w-5 h-5 text-red-600" />
                                                    </div>
                                                    <div className="flex-1 min-w-0 pr-4">
                                                      <p className="text-sm font-bold text-slate-800 truncate">{msg.attachment_name || 'Document'}</p>
                                                      <p className="text-xs text-slate-500 font-medium">{captionToPreview(msg.message)}</p>
                                                    </div>
                                                    <Download className="w-4 h-4 text-slate-400 shrink-0" />
                                                  </a>
                                                ) : (msg.message_type === 'NOTE' && msg.shared_note_id) ? (
                                                  <a href={`/notes/${msg.shared_note_id}`} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-sm w-full hover:shadow-md transition-all cursor-pointer ${isMe ? 'bg-violet-50 border-violet-200' : 'bg-white border-slate-200'}`}>
                                                    <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center shrink-0">
                                                      <BookOpen className="w-5 h-5 text-violet-600" />
                                                    </div>
                                                    <div className="flex-1 min-w-0 pr-4">
                                                      <p className="text-sm font-bold text-slate-800 truncate">{msg.note_title}</p>
                                                      <p className="text-xs text-violet-600 font-bold">{msg.note_subject || 'Resource'}</p>
                                                    </div>
                                                  </a>
                                                ) : (msg.message_type === 'PAPER' && msg.shared_paper_id) ? (
                                                  <a href={`/papers/${msg.shared_paper_id}`} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-sm w-full hover:shadow-md transition-all cursor-pointer ${isMe ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200'}`}>
                                                    <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
                                                      <FileCode className="w-5 h-5 text-emerald-600" />
                                                    </div>
                                                    <div className="flex-1 min-w-0 pr-4">
                                                      <p className="text-sm font-bold text-slate-800 truncate">{msg.paper_title}</p>
                                                      <p className="text-xs text-emerald-600 font-bold">{msg.paper_subject || 'Question Paper'}</p>
                                                    </div>
                                                  </a>
                                                ) : (msg.message_type === 'VIDEO' && msg.shared_video_id) ? (
                                                  <a href={`/videos/${msg.shared_video_id}`} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-sm w-full hover:shadow-md transition-all cursor-pointer ${isMe ? 'bg-rose-50 border-rose-200' : 'bg-white border-slate-200'}`}>
                                                    <div className="w-20 h-12 rounded-lg bg-black flex shrink-0 overflow-hidden items-center justify-center relative">
                                                      {msg.video_thumbnail ? <img src={msg.video_thumbnail} className="w-full h-full object-cover opacity-80" /> : <PlaySquare className="w-6 h-6 text-rose-500" />}
                                                      <div className="absolute inset-0 flex items-center justify-center"><div className="w-6 h-6 bg-rose-600 rounded-full flex items-center justify-center shadow-lg"><PlaySquare className="w-3 h-3 text-white fill-current" /></div></div>
                                                    </div>
                                                    <div className="flex-1 min-w-0 pr-4">
                                                      <p className="text-sm font-bold text-slate-800 truncate">{msg.video_title}</p>
                                                      <p className="text-xs text-rose-600 font-bold">{msg.video_subject || 'Video'}</p>
                                                    </div>
                                                  </a>
                                                ) : (
                                                  <div className={`wrap-break-word whitespace-pre-wrap px-4 py-2 text-[14.5px] leading-relaxed shadow-sm ${
                                                    isMe ? 'bg-blue-600 text-white rounded-2xl rounded-tr-sm border border-transparent' : (isTeacher ? 'bg-amber-50 text-slate-800 border border-amber-200 rounded-2xl rounded-tl-sm' : 'bg-white text-slate-800 border border-slate-200 rounded-2xl rounded-tl-sm')
                                                  }`} style={{ overflowWrap: 'anywhere' }}>
                                                    {sanitizeText(msg.message)}
                                                  </div>
                                                )}
                                            </div>

                                            {/* Action tools */}
                                            <div className={`flex items-center gap-1 opacity-0 group-hover/row:opacity-100 transition-opacity shrink-0 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                                                {isMe && !msg.is_deleted && (
                                                   <button onClick={() => setDeleteConfirmId(msg.id)} className="p-1.5 rounded-full text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all" title="Delete Message"><XCircle className="w-3.5 h-3.5" /></button>
                                                )}
                                                {!isMe && !msg.is_deleted && (
                                                  <button onClick={() => setReportModal({ isOpen: true, id: msg.id })} className="p-1.5 rounded-full text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all" title="Report Message">
                                                    <Flag className="w-3.5 h-3.5" />
                                                  </button>
                                                )}
                                                {(currentUserRole?.toUpperCase() === 'TEACHER' || currentUserRole?.toUpperCase() === 'ADMIN' || groupDetail.isAdmin) && !msg.is_deleted && (
                                                   <div className="flex bg-white border border-slate-200 shadow-sm rounded-lg overflow-hidden">
                                                      <button onClick={() => handlePinMessage(msg.id)} className="p-1.5 text-slate-400 hover:bg-slate-50 hover:text-blue-600 border-r border-slate-100" title={msg.is_pinned ? "Unpin Message" : "Pin Message"}><Pin className="w-3.5 h-3.5"/></button>
                                                      <button onClick={() => handleAnnounce(msg.message)} className="p-1.5 text-slate-400 hover:bg-slate-50 hover:text-amber-600 border-r border-slate-100" title="Convert to Announcement"><MessageCircle className="w-3.5 h-3.5"/></button>
                                                      <button onClick={() => handleAddEvent(msg.message)} className="p-1.5 text-slate-400 hover:bg-slate-50 hover:text-emerald-600" title="Add to Events"><Clock className="w-3.5 h-3.5"/></button>
                                                   </div>
                                                )}
                                            </div>
                                         </div>
                                       </div>

                                     </div>
                                   );
                                })
                            )}
                            <div ref={messagesEndRef} />
                         </div>

                         {/* Input Area */}
                         {groupDetail.isMember ? (
                           <form onSubmit={handleSendMessage} className="flex items-center gap-2 p-3 sm:p-4 border-t border-slate-200 bg-white shrink-0 z-10 shadow-[0_-4px_12px_rgba(0,0,0,0.02)]">
                             <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".jpg,.jpeg,.png,.pdf" className="hidden" />
                             
                             <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition-all shrink-0">
                               {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Paperclip className="w-5 h-5" />}
                             </button>
                             <button type="button" onClick={() => { setShowNoteModal(true); fetchNotes(); }} className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-violet-600 transition-all shrink-0 sm:flex" title="Share Note">
                               <BookOpen className="w-5 h-5" />
                             </button>
                             <button type="button" onClick={() => { setShowPaperModal(true); fetchPapers(); }} className="w-11 h-11 rounded-xl shrink-0 items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-emerald-600 transition-all hidden sm:flex" title="Share Question Paper">
                               <FileCode className="w-5 h-5" />
                             </button>
                             <button type="button" onClick={() => { setShowVideoModal(true); fetchVideos(); }} className="w-11 h-11 rounded-xl shrink-0 items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-rose-600 transition-all mr-1 hidden sm:flex" title="Share Video">
                               <PlaySquare className="w-5 h-5" />
                             </button>

                             <input
                               value={newMessage}
                               onChange={e => setNewMessage(e.target.value)}
                               placeholder="Type your message..."
                               className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 focus:bg-white outline-none text-sm text-slate-800 transition-all shadow-inner placeholder:text-slate-400 font-medium"
                             />
                             <button type="submit" disabled={sending || !newMessage.trim()} className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 hover:shadow-lg shadow-blue-500/30 active:scale-95 transition-all disabled:opacity-50 disabled:shadow-none shrink-0 ml-1">
                               <Send className="w-5 h-5 ml-0.5" />
                             </button>
                           </form>
                         ) : groupDetail.isRequested ? (
                            <div className="py-5 text-center border-t border-slate-200 bg-slate-50">
                               <p className="text-sm font-bold text-amber-600 bg-amber-50 inline-block px-4 py-2 rounded-xl border border-amber-200"><Clock className="w-4 h-4 inline mr-2"/> Request Pending</p>
                            </div>
                         ) : (
                            <div className="py-5 text-center border-t border-slate-200 bg-white">
                               <button onClick={() => setJoinModal({ isOpen: true, groupId: selectedGroup, groupName: groupDetail.group.name, message: '' })} className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold text-sm shadow-md hover:bg-blue-700 transition-all">
                                 Join Group to Chat
                               </button>
                            </div>
                         )}
                       </>
                     ) : (
                       /* Requests View */
                       <div className="flex-1 overflow-y-auto p-4 bg-white">
                          <h3 className="text-lg font-black text-slate-800 mb-4">Pending Requests</h3>
                          {groupDetail.pendingRequests?.map((req: JoinRequest) => (
                             <div key={req.id} className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-2xl mb-3">
                                <div className="flex items-center gap-3">
                                   <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600">{req.name.charAt(0)}</div>
                                   <div>
                                     <p className="font-bold text-slate-800 text-sm">{req.name}</p>
                                     <p className="text-xs text-slate-500">{req.message || 'No message provided'}</p>
                                   </div>
                                </div>
                                <div className="flex gap-2">
                                  <button onClick={() => handleApprove(req.id)} className="px-3 py-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-lg text-xs font-bold">Approve</button>
                                  <button onClick={() => handleReject(req.id)} className="px-3 py-1.5 bg-slate-200 text-slate-700 hover:bg-slate-300 rounded-lg text-xs font-bold">Deny</button>
                                </div>
                             </div>
                          ))}
                       </div>
                     )}
                </div>

                {/* 3. RIGHT SIDEBAR: Group Info / Meta (Hidden on mobile by default) */}
                <div className={`w-[280px] lg:w-[320px] shrink-0 border-l border-slate-200 bg-white flex flex-col absolute lg:relative inset-y-0 right-0 z-20 transform transition-transform duration-300 ${showInfoPanel ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}`}>
                   
                   {/* Mobile close info panel */}
                   <div className="p-4 border-b border-slate-100 lg:hidden flex justify-between items-center bg-slate-50">
                      <span className="font-bold text-slate-800">Group Info</span>
                      <button onClick={() => setShowInfoPanel(false)} className="p-1.5 bg-slate-200 rounded-lg"><X className="w-4 h-4"/></button>
                   </div>
                   
                   <div className="flex-1 overflow-y-auto custom-scrollbar pb-6">
                       {/* Metadata Section */}
                       <div className="p-5 border-b border-slate-100 flex flex-col items-center text-center">
                          <div className={`w-20 h-20 rounded-2xl shadow-md text-white font-black text-3xl flex items-center justify-center mb-4 ${getBackgroundClass(groupDetail.group.color)}`} style={getBackgroundStyle(groupDetail.group.color)}>{groupDetail.group.name.charAt(0)}</div>
                          <h3 className="font-black text-lg text-slate-800 leading-tight mb-1">{groupDetail.group.name}</h3>
                          <p className="text-sm font-semibold text-slate-500 mb-4">{groupDetail.group.subject || 'General Subject'}</p>
                          
                          {/* Real Metadata Panel */}
                          <div className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-left space-y-2.5">
                              {groupDetail.group.description && (
                                <div className="text-xs text-slate-600 font-medium pb-2 border-b border-slate-200">
                                  {groupDetail.group.description}
                                </div>
                              )}
                              <div className="flex justify-between items-center text-xs">
                                  <span className="font-bold text-slate-500 uppercase tracking-wider">Members Capacity</span>
                                  <span className="font-bold text-slate-800">{groupDetail.group.max_members || 20} max</span>
                              </div>
                              <div className="flex justify-between items-center text-xs">
                                  <span className="font-bold text-slate-500 uppercase tracking-wider">Created</span>
                                  <span className="font-bold text-slate-800">{new Date(groupDetail.group.created_at).toLocaleDateString()}</span>
                              </div>
                              <div className="flex justify-between items-center text-xs">
                                  <span className="font-bold text-slate-500 uppercase tracking-wider">Created By</span>
                                  <span className="font-bold text-amber-600 truncate max-w-[120px] text-right">{groupDetail.group.creator_name || 'Admin'}</span>
                              </div>
                          </div>
                          
                          {groupDetail.isMember && (
                             <button onClick={() => handleLeave(selectedGroup)} className="mt-4 w-full py-2 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5">
                               <LogOut className="w-3.5 h-3.5" /> Leave Group
                             </button>
                          )}
                       </div>

                       {/* Pinned Messages */}
                       <div className="p-5 border-b border-slate-100">
                           <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1"><Pin className="w-3.5 h-3.5"/> Pinned Messages</h4>
                           <div className="space-y-2">
                                {groupDetail.messages?.filter((m: Message) => m.is_pinned && !m.is_deleted).map((msg: Message) => (
                                    <div key={msg.id} onClick={() => {
                                        if (msg.message_type === 'NOTE') window.open(`/notes/${msg.shared_note_id}`, '_blank');
                                        else if (msg.message_type === 'FILE') window.open(msg.attachment_url!, '_blank');
                                        else if (msg.message_type === 'IMAGE') setLightboxUrl(msg.attachment_url!);
                                    }} className={`group flex gap-3 p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all ${msg.message_type !== 'TEXT' ? 'cursor-pointer' : 'cursor-default'}`}>
                                       <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center shrink-0 text-indigo-600 font-bold text-xs">{msg.name.charAt(0)}</div>
                                       <div className="flex-1 min-w-0">
                                           <div className={`font-bold text-slate-800 text-xs wrap-break-word whitespace-pre-wrap ${msg.message_type === 'NOTE' || msg.message_type === 'FILE' ? 'text-indigo-600' : ''}`}>
                                              {msg.message_type === 'NOTE' ? `📄 ${sanitizeText(msg.note_title || '')}` : msg.message_type === 'FILE' ? `📎 ${sanitizeText(msg.attachment_name || '')}` : sanitizeText(msg.message)}
                                           </div>
                                           <p className="text-[10px] text-slate-500 font-medium truncate mt-0.5">Pinned from {msg.name}</p>
                                       </div>
                                       {(currentUserRole?.toUpperCase() === 'TEACHER' || currentUserRole?.toUpperCase() === 'ADMIN' || groupDetail.isAdmin) && (
                                            <button onClick={() => handlePinMessage(msg.id)} className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-red-500 transition-opacity" title="Unpin"><X className="w-3 h-3"/></button>
                                       )}
                                   </div>
                               ))}
                               {(!groupDetail.messages || groupDetail.messages.filter((m: Message) => m.is_pinned && !m.is_deleted).length === 0) && (
                                  <p className="text-xs text-slate-400 italic font-medium">No messages pinned yet.</p>
                               )}
                           </div>
                       </div>

                       {/* Members List */}
                       <div className="p-5 border-b border-slate-100">
                           <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center justify-between">
                              Members <span className="bg-slate-100 text-slate-600 px-2 rounded-full">{groupDetail.members?.length}</span>
                           </h4>
                           <div className="space-y-3">
                               {groupDetail.members?.map((m: Member) => {
                                  const isTeacher = m.role === 'TEACHER' || m.user_role === 'TEACHER';
                                  const isAdmin = m.role === 'ADMIN';
                                  
                                  return (
                                      <a key={m.user_id} href={`/profile/${m.user_id}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-1.5 -mx-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer group">
                                         <div className="w-8 h-8 rounded-full bg-slate-200 font-bold text-slate-600 text-xs flex items-center justify-center shrink-0 group-hover:ring-2 group-hover:ring-blue-300 transition-all">
                                             {m.avatar_url ? <img src={m.avatar_url} className="w-full h-full object-cover rounded-full" alt="" /> : m.name.charAt(0)}
                                         </div>
                                         <div className="flex-1 min-w-0 flex items-center gap-1.5">
                                             <p className="text-sm font-bold text-slate-800 truncate group-hover:text-blue-600 transition-colors">{m.name}</p>
                                             {isAdmin && <Crown className="w-3 h-3 text-amber-500 ml-auto shrink-0"/>}
                                             {isTeacher && !isAdmin && <span className="ml-auto shrink-0 text-[9px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">Teacher</span>}
                                         </div>
                                      </a>
                                   )
                               })}
                           </div>
                       </div>
                   </div>
                </div>
            </div>
         </div>
      ) : (
         <div className="flex-1 hidden md:flex flex-col items-center justify-center bg-slate-50/50">
             <div className="w-24 h-24 bg-white rounded-3xl border border-slate-200 flex items-center justify-center mb-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)]"><MessageCircle className="w-10 h-10 text-blue-500"/></div>
             <h3 className="text-2xl font-black text-slate-800">Your Community Hub</h3>
             <p className="text-slate-500 text-sm mt-2 max-w-sm text-center font-medium">Choose a study group from the left sidebar or create a new one to start collaborating.</p>
         </div>
      )}

      {/* Modals & Dialogs (Join, Create, File, Report) */}
      {showCreate && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowCreate(false)} />
           <div className="relative bg-white w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 z-10 animate-in zoom-in-95">
             <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black text-slate-800">Create Group</h2>
                <button onClick={() => setShowCreate(false)} className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500"><X className="w-5 h-5"/></button>
             </div>
             <form onSubmit={handleCreate} className="space-y-4 text-sm font-medium">
                <div><input required value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-500 outline-none placeholder:text-slate-400 text-slate-800" placeholder="Group Name" /></div>
                <div><textarea value={createForm.description} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-500 outline-none resize-none placeholder:text-slate-400 text-slate-800" placeholder="Description (Optional)" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <input value={createForm.subject} onChange={e => setCreateForm({ ...createForm, subject: e.target.value })} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-500 outline-none placeholder:text-slate-400 uppercase text-slate-800" placeholder="Subject Tag" />
                  <input type="number" value={createForm.maxMembers} onChange={e => setCreateForm({ ...createForm, maxMembers: parseInt(e.target.value)||20 })} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-500 outline-none text-slate-800" />
                </div>
                <button type="submit" className="w-full py-3.5 mt-4 text-white bg-blue-600 rounded-xl font-bold hover:bg-blue-700 shadow-md">Create Group</button>
             </form>
           </div>
         </div>
      )}

      {joinModal.isOpen && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !sending && setJoinModal({...joinModal, isOpen: false})} />
           <div className="relative bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-200 z-10 animate-in zoom-in-95 text-center">
             <h2 className="text-xl font-black text-slate-800 mb-2">Request to Join {joinModal.groupName}</h2>
             <form onSubmit={submitJoinRequest} className="space-y-4 text-left mt-4 text-sm font-medium">
               <textarea value={joinModal.message} onChange={e => setJoinModal({ ...joinModal, message: e.target.value })} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-500 outline-none resize-none placeholder:text-slate-400 text-slate-800" placeholder="Message to creator (optional)" />
               <div className="flex gap-3">
                 <button type="button" onClick={() => setJoinModal({...joinModal, isOpen: false})} disabled={sending} className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold">Cancel</button>
                 <button type="submit" disabled={sending} className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold flex justify-center items-center">
                     {sending ? <Loader2 className="w-5 h-5 animate-spin"/> : 'Send Request'}
                 </button>
               </div>
             </form>
           </div>
         </div>
      )}

      {reportModal.isOpen && (
        <ReportModal 
          isOpen={reportModal.isOpen} 
          onClose={() => setReportModal({isOpen: false, id: 0})} 
          itemType="GROUP_MESSAGE" 
          itemId={reportModal.id} 
        />
      )}

      {deleteConfirmId !== null && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setDeleteConfirmId(null)} />
           <div className="relative bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-200 z-10 animate-in zoom-in-95 text-center">
             <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
               <XCircle className="w-6 h-6 text-red-600" />
             </div>
             <h2 className="text-xl font-black text-slate-800 mb-2">Delete Message?</h2>
             <p className="text-sm text-slate-500 font-medium mb-6">Are you sure you want to delete this message? This action cannot be undone.</p>
             <div className="flex gap-3">
               <button onClick={() => setDeleteConfirmId(null)} className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors">Cancel</button>
               <button onClick={handleDeleteMessage} className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors shadow-md">Delete</button>
             </div>
           </div>
         </div>
      )}

      {lightboxUrl && (
         <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-900/95 backdrop-blur-md" onClick={() => setLightboxUrl(null)}>
           <button onClick={() => setLightboxUrl(null)} className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all">
             <X className="w-6 h-6" />
           </button>
           <div className="relative max-w-[90vw] max-h-[90vh] flex items-center justify-center animate-in zoom-in-95 duration-200">
             <img src={lightboxUrl} alt="Expanded view" className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl ring-1 ring-white/10" />
           </div>
         </div>
      )}

      {/* Share Modals (Note, Paper, Video) */}
      {(showNoteModal || showPaperModal || showVideoModal) && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => { setShowNoteModal(false); setShowPaperModal(false); setShowVideoModal(false); }} />
           <div className="relative bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl border border-slate-200 z-10 animate-in zoom-in-95 flex flex-col max-h-[85vh]">
             <div className="flex justify-between items-center mb-4 shrink-0">
                <h2 className="text-xl font-black text-slate-800">
                  {showNoteModal ? 'Share a Note' : showPaperModal ? 'Share a Paper' : 'Share a Video'}
                </h2>
                <button onClick={() => { setShowNoteModal(false); setShowPaperModal(false); setShowVideoModal(false); }} className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors"><X className="w-5 h-5"/></button>
             </div>
             
             <div className="relative mb-4 shrink-0">
                 <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                 <input 
                   value={showNoteModal ? noteSearch : showPaperModal ? paperSearch : videoSearch} 
                   onChange={e => showNoteModal ? setNoteSearch(e.target.value) : showPaperModal ? setPaperSearch(e.target.value) : setVideoSearch(e.target.value)} 
                   placeholder="Search..." 
                   className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 font-medium text-slate-800" 
                 />
             </div>

             <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 -mr-1 space-y-2">
                 {/* Notes Rendering */}
                 {showNoteModal && (notesLoading ? <div className="py-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-blue-500" /></div> : notes.length === 0 ? <p className="text-center text-slate-500 py-10 text-sm">No notes available.</p> : notes.filter(n => !noteSearch || n.title.toLowerCase().includes(noteSearch.toLowerCase())).map(note => (
                     <div key={note.id} onClick={() => setConfirmShare({ isOpen: true, type: 'NOTE', id: note.id, title: note.title })} className="flex items-center gap-3 p-3 rounded-2xl border border-slate-100 hover:border-violet-300 hover:bg-violet-50 transition-all cursor-pointer group">
                         <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center shrink-0"><BookOpen className="w-5 h-5 text-violet-600" /></div>
                         <div className="flex-1 min-w-0 pr-2">
                            <h4 className="text-sm font-bold text-slate-800 truncate group-hover:text-violet-700">{note.title}</h4>
                            <p className="text-xs font-semibold text-slate-500 truncate">{note.subject_name || 'Note'}</p>
                         </div>
                     </div>
                 )))}
                 
                 {/* Papers Rendering */}
                 {showPaperModal && (papersLoading ? <div className="py-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-blue-500" /></div> : papers.length === 0 ? <p className="text-center text-slate-500 py-10 text-sm">No question papers available.</p> : papers.filter(p => !paperSearch || p.title.toLowerCase().includes(paperSearch.toLowerCase())).map(paper => (
                     <div key={paper.id} onClick={() => setConfirmShare({ isOpen: true, type: 'PAPER', id: paper.id, title: paper.title })} className="flex items-center gap-3 p-3 rounded-2xl border border-slate-100 hover:border-emerald-300 hover:bg-emerald-50 transition-all cursor-pointer group">
                         <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0"><FileCode className="w-5 h-5 text-emerald-600" /></div>
                         <div className="flex-1 min-w-0 pr-2">
                            <h4 className="text-sm font-bold text-slate-800 truncate group-hover:text-emerald-700">{paper.title}</h4>
                            <p className="text-xs font-semibold text-slate-500 truncate">{paper.exam_type || 'Paper'}</p>
                         </div>
                     </div>
                 )))}

                 {/* Videos Rendering */}
                 {showVideoModal && (videosLoading ? <div className="py-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-blue-500" /></div> : videos.length === 0 ? <p className="text-center text-slate-500 py-10 text-sm">No videos available.</p> : videos.filter(v => !videoSearch || v.title.toLowerCase().includes(videoSearch.toLowerCase())).map(video => (
                     <div key={video.id} onClick={() => setConfirmShare({ isOpen: true, type: 'VIDEO', id: video.id, title: video.title })} className="flex items-center gap-3 p-3 rounded-2xl border border-slate-100 hover:border-rose-300 hover:bg-rose-50 transition-all cursor-pointer group">
                         <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center shrink-0 overflow-hidden relative">
                             {video.thumbnail_url ? <img src={video.thumbnail_url} className="w-full h-full object-cover opacity-80" /> : <PlaySquare className="w-5 h-5 text-rose-600" />}
                         </div>
                         <div className="flex-1 min-w-0 pr-2">
                            <h4 className="text-sm font-bold text-slate-800 truncate group-hover:text-rose-700">{video.title}</h4>
                            <p className="text-xs font-semibold text-slate-500 truncate">{video.subject_name || 'Video'}</p>
                         </div>
                     </div>
                 )))}
             </div>
           </div>
         </div>
      )}

      {/* Confirmation Modal */}
      {confirmShare?.isOpen && (
         <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setConfirmShare(null)} />
           <div className="relative bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-200 z-10 animate-in zoom-in-95 text-center">
             <div className={`mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-4 ${confirmShare.type === 'NOTE' ? 'bg-violet-100 text-violet-600' : confirmShare.type === 'PAPER' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                {confirmShare.type === 'NOTE' && <BookOpen className="w-6 h-6" />}
                {confirmShare.type === 'PAPER' && <FileCode className="w-6 h-6" />}
                {confirmShare.type === 'VIDEO' && <PlaySquare className="w-6 h-6" />}
             </div>
             <h2 className="text-xl font-black text-slate-800 mb-2">Share {confirmShare.type.charAt(0) + confirmShare.type.slice(1).toLowerCase()}?</h2>
             <p className="text-sm text-slate-500 font-medium mb-6">Are you sure you want to share <span className="font-bold text-slate-700">"{confirmShare.title}"</span> to this group?</p>
             <div className="flex gap-3">
               <button onClick={() => setConfirmShare(null)} className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors">Cancel</button>
               <button onClick={handleShareResource} className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-md">Share</button>
             </div>
           </div>
         </div>
      )}

    </div>
  );
}

// Simple text helper
function captionToPreview(caption: string) { return caption ? (caption.length > 20 ? caption.substring(0, 20)+'...' : caption) : 'PDF Document'; }

export function sanitizeText(text: string) {
  if (!text) return '';
  return text.replace(/ðŸ“¢/g, '📢')
             .replace(/ðŸ“„/g, '📄')
             .replace(/ðŸ“Ž/g, '📎')
             .replace(/Â·/g, '·')
             .replace(/ðŸ‘<|ðŸ‘‹/g, '👋');
}
