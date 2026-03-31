'use client';

import { useState } from 'react';
import { Megaphone, Send, Users, ShieldAlert, CheckCircle2, MessageCircleQuestion, Calendar, Star, FileText, Info, AlertTriangle, UserCheck, Bell } from 'lucide-react';


type TargetAudience = 'EVERYONE' | 'STUDENTS' | 'TEACHERS';
type NotificationType = 'SYSTEM' | 'EVENT' | 'DOUBT_REPLY' | 'REPUTATION' | 'NOTE_UPLOAD';

export default function AdminBroadcastPage() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');
  const [targetAudience, setTargetAudience] = useState<TargetAudience>('EVERYONE');
  const [notificationType, setNotificationType] = useState<NotificationType>('SYSTEM');
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [showConfirm, setShowConfirm] = useState(false);

  const confirmBroadcast = async () => {
    setShowConfirm(false);
    setLoading(true);
    setSuccess(null);
    setError(null);
    
    try {
      const res = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title, 
          message, 
          link: link || undefined,
          targetAudience,
          notificationType
        })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Broadcast failed');
      
      const targetLabel = data.targetAudience === 'EVERYONE' ? 'users' : data.targetAudience.toLowerCase();
      setSuccess(`Successfully dispatched to ${data.count} ${targetLabel}!`);
      setTitle('');
      setMessage('');
      setLink('');
      // Keep selected audience and type to make subsequent broadcasts easier
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBroadcastSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowConfirm(true);
  };

  const getTypeIcon = (type: NotificationType) => {
    switch (type) {
      case 'DOUBT_REPLY': return <MessageCircleQuestion className="w-5 h-5 text-blue-500" />;
      case 'EVENT': return <Calendar className="w-5 h-5 text-purple-500" />;
      case 'REPUTATION': return <Star className="w-5 h-5 text-amber-500" />;
      case 'NOTE_UPLOAD': return <FileText className="w-5 h-5 text-emerald-500" />;
      case 'SYSTEM': return <ShieldAlert className="w-5 h-5 text-indigo-500" />;
      default: return <Info className="w-5 h-5 text-slate-500" />;
    }
  };

  const getTypeColor = (type: NotificationType) => {
    switch (type) {
      case 'DOUBT_REPLY': return 'bg-blue-500/10 border-blue-500/20 text-blue-600';
      case 'EVENT': return 'bg-purple-500/10 border-purple-500/20 text-purple-600';
      case 'REPUTATION': return 'bg-amber-500/10 border-amber-500/20 text-amber-600';
      case 'NOTE_UPLOAD': return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600';
      case 'SYSTEM': return 'bg-indigo-500/10 border-indigo-500/20 text-indigo-600';
      default: return 'bg-slate-500/10 border-slate-500/20 text-slate-600';
    }
  };

  const getTypeAccent = (type: NotificationType) => {
    switch (type) {
      case 'DOUBT_REPLY': return 'bg-blue-500';
      case 'EVENT': return 'bg-purple-500';
      case 'REPUTATION': return 'bg-amber-500';
      case 'NOTE_UPLOAD': return 'bg-emerald-500';
      case 'SYSTEM': return 'bg-indigo-500';
      default: return 'bg-slate-500';
    }
  };

  return (
    <div className="fade-in space-y-8 max-w-5xl mx-auto relative pb-20">
      
      {/* Confirmation Modal overlay */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
           <div className="bg-(--card) border border-(--border-color) rounded-3xl p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto mb-6">
                 <AlertTriangle className="w-8 h-8 text-amber-500" />
              </div>
              <h3 className="text-2xl font-black text-center mb-2">Confirm Authorization</h3>
              <p className="text-center text-(--muted-fg) mb-8 leading-relaxed">
                 You are about to send a <strong className="text-(--fg)">{notificationType}</strong> notification to <strong className="text-(--fg)">{targetAudience}</strong>. This transmission is immediate and cannot be recalled.
              </p>
              
              <div className="flex items-center gap-3">
                 <button 
                   onClick={() => setShowConfirm(false)}
                   className="flex-1 py-3.5 px-4 rounded-xl font-bold bg-(--muted) hover:bg-(--muted)/80 text-(--fg) transition-colors"
                 >
                    Cancel
                 </button>
                 <button 
                   onClick={confirmBroadcast}
                   className="flex-1 py-3.5 px-4 rounded-xl font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 transform active:scale-95"
                 >
                    <Send className="w-4 h-4" /> Transmit Now
                 </button>
              </div>
           </div>
        </div>
      )}

      <div>
        <h1 className="text-4xl font-black tracking-tight mb-3 flex items-center gap-4 text-transparent bg-clip-text bg-linear-to-r from-indigo-600 to-purple-600">
           <Megaphone className="w-10 h-10 text-indigo-500 shrink-0" />
           Global Broadcast
        </h1>
        <p className="text-(--muted-fg) text-lg max-w-2xl">Push critical system notifications, academic announcements, or targeted alerts directly to user inboxes.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mt-8 lg:items-start">
         <div className="xl:col-span-2 space-y-6">
            <form onSubmit={handleBroadcastSubmit} className="bg-(--card) rounded-3xl p-8 border border-(--border-color) shadow-xl shadow-slate-200/5 hover:border-indigo-500/30 transition-colors relative overflow-hidden group">
               
               <div className="absolute top-0 left-0 w-1 p-0 h-full bg-linear-to-b from-indigo-500 to-purple-500 opacity-50 group-hover:opacity-100 transition-opacity"></div>

               {success && (
                  <div className="p-5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl mb-8 flex items-start gap-4 text-emerald-600 animate-in fade-in slide-in-from-top-4 shadow-sm shadow-emerald-500/5">
                     <div className="bg-emerald-500/20 p-2 rounded-full">
                        <CheckCircle2 className="w-6 h-6 shrink-0" />
                     </div>
                     <div>
                        <h4 className="font-bold text-lg">Broadcast Complete</h4>
                        <p className="text-sm mt-1 font-medium opacity-90">{success}</p>
                     </div>
                  </div>
               )}

               {error && (
                  <div className="p-5 bg-red-500/10 border border-red-500/20 rounded-2xl mb-8 flex items-start gap-4 text-red-600 animate-in fade-in slide-in-from-top-4">
                     <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" />
                     <div>
                        <h4 className="font-bold text-lg">Transmission Failed</h4>
                        <p className="text-sm mt-1">{error}</p>
                     </div>
                  </div>
               )}

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  {/* Target Audience */}
                  <div className="space-y-3">
                     <label className="text-sm font-bold text-(--muted-fg) uppercase tracking-wider flex items-center gap-2">
                        <UserCheck className="w-4 h-4" /> Target Audience
                     </label>
                     <div className="relative">
                        <select 
                           value={targetAudience}
                           onChange={(e) => setTargetAudience(e.target.value as TargetAudience)}
                           className="w-full appearance-none px-4 py-3.5 rounded-xl bg-(--bg) border border-(--border-color) focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-semibold text-(--fg) cursor-pointer"
                        >
                           <option value="EVERYONE">🌐 Everyone (All Users)</option>
                           <option value="STUDENTS">🎓 Students Only</option>
                           <option value="TEACHERS">👨‍🏫 Teachers Only</option>
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-(--muted-fg)">
                           <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                        </div>
                     </div>
                  </div>

                  {/* Notification Type */}
                  <div className="space-y-3">
                     <label className="text-sm font-bold text-(--muted-fg) uppercase tracking-wider flex items-center gap-2">
                        <Bell className="w-4 h-4" /> Notification Style
                     </label>
                     <div className="relative">
                        <select 
                           value={notificationType}
                           onChange={(e) => setNotificationType(e.target.value as NotificationType)}
                           className="w-full appearance-none px-4 py-3.5 rounded-xl bg-(--bg) border border-(--border-color) focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-semibold text-(--fg) cursor-pointer"
                        >
                           <option value="SYSTEM">🛡️ System Alert (Default)</option>
                           <option value="EVENT">📅 Event Announcement</option>
                           <option value="NOTE_UPLOAD">📄 Academic Resource</option>
                           <option value="REPUTATION">⭐ Recognition / Award</option>
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-(--muted-fg)">
                           <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                        </div>
                     </div>
                  </div>
               </div>

               <div className="space-y-6">
                  <div>
                    <label className="text-sm font-bold text-(--muted-fg) flex justify-between items-end mb-2">
                       <span className="uppercase tracking-wider">Announcement Title</span>
                       <span className={`text-xs font-mono px-2 py-0.5 rounded-md ${title.length > 90 ? 'bg-red-500/10 text-red-500' : 'bg-(--muted) text-(--muted-fg)'}`}>{title.length}/100</span>
                    </label>
                    <input 
                       required 
                       maxLength={100}
                       value={title} 
                       onChange={e => setTitle(e.target.value)} 
                       placeholder="e.g. Scheduled Maintenance Notice" 
                       className="w-full px-5 py-4 text-xl rounded-xl bg-(--bg) border border-(--border-color) focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all placeholder:text-(--muted-fg)/40 font-bold text-(--fg) shadow-inner" 
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-(--muted-fg) uppercase tracking-wider mb-2">Message Body</label>
                    <textarea 
                       required 
                       value={message} 
                       onChange={e => setMessage(e.target.value)} 
                       placeholder="Detail the announcement. This will be truncated in the preview but fully visible upon clicking." 
                       className="w-full h-48 px-5 py-4 rounded-xl bg-(--bg) border border-(--border-color) focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all resize-y text-[16px] placeholder:text-(--muted-fg)/40 text-(--fg) leading-relaxed shadow-inner custom-scrollbar" 
                    />
                  </div>

                  <div>
                    <label className="text-sm font-bold text-(--muted-fg) uppercase tracking-wider mb-2 flex justify-between">
                       <span>Call to Action Link <span className="text-indigo-400 font-normal normal-case">(Optional)</span></span>
                    </label>
                    <div className="relative">
                       <input 
                          type="url"
                          value={link} 
                          onChange={e => setLink(e.target.value)} 
                          placeholder="https://..." 
                          className="w-full px-5 py-4 rounded-xl bg-(--bg) border border-(--border-color) focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all placeholder:text-(--muted-fg)/40 text-[15px] font-mono text-(--fg) shadow-inner" 
                       />
                       {link && (
                          <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1 text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-md">
                             Validating URL...
                          </div>
                       )}
                    </div>
                  </div>
               </div>

               <div className="pt-8 mt-8 border-t border-(--border-color) flex items-center justify-between">
                  <div className="flex items-center gap-3 text-sm font-bold text-(--muted-fg) bg-(--muted)/30 px-4 py-2 rounded-lg">
                     <Users className="w-5 h-5 text-indigo-500" />
                     Reaching: <span className="text-(--fg)">{targetAudience}</span>
                  </div>
                  <button 
                    type="submit" 
                    disabled={loading || !title || !message} 
                    className="px-10 py-4 rounded-2xl bg-indigo-600 text-white font-black hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 shadow-xl shadow-indigo-600/30 hover:shadow-indigo-600/40 transition-all flex items-center gap-3 group transform active:scale-95 text-lg"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> 
                        Drafting...
                      </span>
                    ) : (
                      <>
                        Preview & Fire
                        <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                      </>
                    )}
                  </button>
               </div>
            </form>
         </div>

         {/* Sidebar - Visual Preview */}
         <div className="space-y-6 sticky top-6">
            <div className="bg-(--card) rounded-3xl p-6 border border-(--border-color) shadow-xl shadow-slate-200/5">
               <h3 className="font-black flex items-center gap-2 mb-6 text-xl tracking-tight">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
                  </span>
                  Live Preview
               </h3>
               
               {/* Actual Notification Card Replication */}
               <div className="bg-(--card) border border-(--border-color) rounded-2xl shadow-lg relative overflow-hidden group hover:bg-(--muted)/20 transition-colors cursor-pointer">
                  {/* Left accent bar matching type */}
                  <div className={`absolute top-0 left-0 w-1.5 h-full ${getTypeAccent(notificationType)}`}></div>
                  
                  <div className="flex items-start gap-4 px-5 py-4">
                     <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-colors ${getTypeColor(notificationType)}`}>
                        {getTypeIcon(notificationType)}
                     </div>
                     <div className="flex-1 min-w-0">
                        <p className={`text-sm leading-snug font-bold truncate text-(--fg)`}>
                           {title || 'Your announcement title...'}
                        </p>
                        <p className="text-xs text-(--muted-fg) mt-1.5 line-clamp-2 leading-relaxed">
                           {message || 'The main body of your announcement will appear here in snippet-style for users before they click to read more.'}
                        </p>
                        <div className="flex items-center justify-between mt-3">
                           <p className="text-[10px] text-(--muted-fg) uppercase tracking-wider font-bold">
                              Just now
                           </p>
                           {link && (
                              <span className={`text-[11px] font-bold group-hover:underline cursor-pointer ${getTypeColor(notificationType).split(' text-')[1] ? 'text-' + getTypeColor(notificationType).split(' text-')[1] : 'text-indigo-500'}`}>
                                 View Details &rarr;
                              </span>
                           )}
                        </div>
                     </div>
                     <div className="w-2.5 h-2.5 rounded-full shrink-0 mt-2 bg-indigo-500 shadow-[0_0_10px_rgb(99,102,241,0.5)]"></div>
                  </div>
               </div>
               
               <p className="text-xs text-(--muted-fg) mt-6 text-center leading-relaxed max-w-[250px] mx-auto bg-(--muted)/30 p-3 rounded-lg border border-(--border-color)/50">
                  This card accurately replicates how it will render inside the <strong className="text-(--fg)">Notification Bell</strong> dropdown for {targetAudience.toLowerCase()}.
               </p>
            </div>
            
            <div className="bg-indigo-50 border border-indigo-100 dark:bg-indigo-500/10 dark:border-indigo-500/20 rounded-3xl p-6 text-center">
               <ShieldAlert className="w-8 h-8 text-indigo-500 mx-auto mb-3" />
               <h3 className="font-bold text-indigo-900 dark:text-indigo-300 mb-2">High Authority Required</h3>
               <p className="text-xs text-indigo-700/80 dark:text-indigo-400/80 leading-relaxed">
                  Only Administrators have the capability to broadcast globally. Abuse of this feature limits user trust. Please do not spam.
               </p>
            </div>
         </div>
      </div>
    </div>
  );
}

