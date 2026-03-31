'use client';

import { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Power, 
  BrainCircuit, 
  ListTodo, 
  Calendar, 
  BookOpen,
  MessageCircleQuestion,
  Lightbulb,
  Trophy,
  Timer,
  StickyNote,
  Users,
  Bookmark,
  AlertTriangle,
  Loader2 
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';

const SETTING_DEF = [
  { key: 'maintenance_mode', label: 'Maintenance Mode (Kill Switch)', icon: Power, desc: 'Global switch to lock platform for updates. Applies a full-screen block to all students and teachers. Admins remain unaffected.', color: 'text-red-600', bg: 'bg-red-50' },
  { key: 'phase2_features', label: 'Phase 2 Features', icon: ListTodo, desc: 'Enables advanced standalone modules including Planner, Events, and standalone Revision. Turn this off to enforce a simplified Phase 1 UX for students.', color: 'text-blue-600', bg: 'bg-blue-50' },
  { key: 'ai_features', label: 'Global AI Engine', icon: BrainCircuit, desc: 'Master Kill Switch for HuggingFace Inference API integrations. Disabling this instantly strips AI auto-answering and search across the entire platform.', color: 'text-purple-600', bg: 'bg-purple-50' },
  { key: 'enable_notes', label: 'Notes Module', icon: BookOpen, desc: 'Controls access to the Notes viewing, uploading, and sharing system.', color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { key: 'enable_doubts', label: 'Doubts Forum', icon: MessageCircleQuestion, desc: 'Enables the Q&A Doubt asking and answering forum.', color: 'text-amber-600', bg: 'bg-amber-50' },
  { key: 'enable_events', label: 'Events Hub', icon: Calendar, desc: 'Controls access to the campus and external Events listing and registration.', color: 'text-indigo-600', bg: 'bg-indigo-50' },
  { key: 'enable_hub', label: 'Knowledge Hub', icon: Lightbulb, desc: 'Master switch for the Knowledge Hub and community ideas space.', color: 'text-yellow-600', bg: 'bg-yellow-50' },
  { key: 'enable_leaderboard', label: 'Leaderboard', icon: Trophy, desc: 'Enables the global reputation leaderboard.', color: 'text-rose-600', bg: 'bg-rose-50' },
  { key: 'enable_timer', label: 'Focus Timer', icon: Timer, desc: 'Controls access to the Pomodoro focus session tool.', color: 'text-orange-600', bg: 'bg-orange-50' },
  { key: 'enable_quick_notes', label: 'Quick Notes', icon: StickyNote, desc: 'Enables the personal Quick Notes sticky-note tool.', color: 'text-lime-600', bg: 'bg-lime-50' },
  { key: 'enable_groups', label: 'Study Groups', icon: Users, desc: 'Master switch for collaborative Study Groups and chatting.', color: 'text-sky-600', bg: 'bg-sky-50' },
  { key: 'enable_bookmarks', label: 'Bookmarks', icon: Bookmark, desc: 'Controls access to the user bookmarking collection system.', color: 'text-fuchsia-600', bg: 'bg-fuchsia-50' },
  { key: 'enable_revision', label: 'Revision spaced-repetition', icon: BrainCircuit, desc: 'Enables the spaced-repetition active recall module.', color: 'text-teal-600', bg: 'bg-teal-50' },
  { key: 'enable_planner', label: 'Study Planner', icon: ListTodo, desc: 'Controls access to the weekly timetable and planner.', color: 'text-cyan-600', bg: 'bg-cyan-50' },
  { key: 'enable_advanced_uploads', label: 'Advanced Upload Fields', icon: BookOpen, desc: 'Enables extended database fields (Difficulty, Importance, Tags) during content uploads. Note: Requires database schema migration before enabling.', color: 'text-pink-600', bg: 'bg-pink-50' }
];

export default function AdminSettings() {
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState<string | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    async function fetchFlags() {
      try {
        const res = await fetch('/api/admin/settings');
        if (res.ok) {
          const data = await res.json();
          setFlags(data);
        }
      } catch (e) {
        showToast('error', 'Failed to load settings');
      } finally {
        setIsLoading(false);
      }
    }
    fetchFlags();
  }, [showToast]);

  const handleToggle = async (key: string) => {
    setIsSaving(key);
    const currentValue = flags[key] ?? true;
    const newValue = !currentValue;
    
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ setting_key: key, setting_value: newValue }),
      });

      if (res.ok) {
        setFlags((prev) => ({ ...prev, [key]: newValue }));
        showToast('success', `${key} is now ${newValue ? 'Enabled' : 'Disabled'}`);
      } else {
        throw new Error('Failed to update');
      }
    } catch (e) {
      showToast('error', 'Failed to update setting');
    } finally {
      setIsSaving(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl pb-12">
      <div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
          <ShieldAlert className="w-8 h-8 text-(--primary)" />
          Platform Settings
        </h1>
        <p className="text-slate-500 mt-2 text-lg">
          Master control overrides for NoteFlow features and tabs.
        </p>
      </div>

      <div className="grid gap-6">
        {SETTING_DEF.map((setting) => {
           const Icon = setting.icon;
           const isEnabled = flags[setting.key] ?? true; // Default to true
           
           return (
             <div key={setting.key} className={`
               rounded-3xl p-6 md:p-8 border shadow-xs flex flex-col md:flex-row gap-6 items-start md:items-center justify-between transition-colors duration-500
               ${isEnabled ? 'bg-white border-slate-200' : 'bg-red-50/30 border-red-200'}
             `}>
               <div className="space-y-2">
                 <div className="flex items-center gap-3">
                   <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${isEnabled ? `${setting.bg} ${setting.color}` : 'bg-red-100 text-red-600'}`}>
                     <Icon className="w-5 h-5" />
                   </div>
                   <h3 className="text-xl font-bold text-slate-800">{setting.label}</h3>
                   {!isEnabled && (
                     <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-100 text-red-700 text-xs font-bold uppercase tracking-wider">
                       <AlertTriangle className="w-3.5 h-3.5" /> Offline
                     </span>
                   )}
                 </div>
                 <p className={`max-w-xl leading-relaxed ${isEnabled ? 'text-slate-500' : 'text-red-600/80'} text-sm`}>
                   {setting.desc}
                 </p>
               </div>
               
               <button
                 onClick={() => handleToggle(setting.key)}
                 disabled={isSaving === setting.key}
                 className={`
                   relative inline-flex h-10 w-20 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-transparent transition-colors duration-300 ease-in-out focus:outline-hidden focus:ring-2 focus:ring-offset-2
                   ${isEnabled ? (setting.key === 'ai_features' ? 'bg-purple-600 focus:ring-purple-600' : 'bg-(--primary) focus:ring-(--primary)') : 'bg-slate-200 hover:bg-red-200 focus:ring-red-500'}
                 `}
                 role="switch"
                 aria-checked={isEnabled}
               >
                 <span className="sr-only">Toggle {setting.label}</span>
                 <span
                   className={`
                     pointer-events-none absolute left-0 inline-block h-9 w-9 transform rounded-full bg-white shadow-sm ring-0 transition duration-300 ease-in-out flex items-center justify-center
                     ${isEnabled ? 'translate-x-10' : 'translate-x-0'}
                   `}
                 >
                   {isSaving === setting.key ? (
                     <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                   ) : isEnabled ? (
                     <Power className={`w-4 h-4 ${setting.key === 'ai_features' ? 'text-purple-600' : 'text-(--primary)'}`} />
                   ) : (
                     <Power className="w-4 h-4 text-slate-400" />
                   )}
                 </span>
               </button>
             </div>
           );
        })}
      </div>
    </div>
  );
}
