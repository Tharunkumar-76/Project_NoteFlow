'use client';

import { useState, useEffect } from 'react';
import { ShieldAlert, Bot, Save, AlertTriangle, ShieldCheck, Ban, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

export default function AutoModerationRules() {
  const [bannedWordsStr, setBannedWordsStr] = useState('');
  const [aiGuard, setAiGuard] = useState(true);
  const [banThreshold, setBanThreshold] = useState(5);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch('/api/admin/settings/moderation');
        if (res.ok) {
          const data = await res.json();
          setBannedWordsStr(data.moderation_banned_words || 'hate,spam,abuse,nsfw,scam');
          setAiGuard(data.moderation_ai_guard === 'true');
          setBanThreshold(parseInt(data.moderation_auto_ban_threshold || '5', 10));
        }
      } catch (err) {
        showToast('error', 'Failed to load moderation rules');
      } finally {
        setIsLoading(false);
      }
    }
    loadSettings();
  }, [showToast]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/settings/moderation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moderation_banned_words: bannedWordsStr.toLowerCase().replace(/\s+/g, ''),
          moderation_ai_guard: aiGuard ? 'true' : 'false',
          moderation_auto_ban_threshold: banThreshold.toString()
        })
      });

      if (res.ok) {
        showToast('success', 'Moderation rules updated successfully');
      } else {
         throw new Error('Failed to update rules');
      }
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="p-12 text-center text-(--muted-fg) animate-pulse font-medium">Loading Rules Engine...</div>;
  }

  const wordList = bannedWordsStr.split(',').map(w => w.trim()).filter(w => w.length > 0);

  return (
    <div className="fade-in max-w-4xl space-y-8 pb-12 h-full flex flex-col">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
             <ShieldAlert className="w-8 h-8 text-rose-500" />
             Auto-Moderation Engine
          </h1>
          <p className="text-(--muted-fg)">Configure automated defenses to protect the NoteFlow community.</p>
        </div>
        
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="px-6 py-2.5 rounded-xl bg-(--primary) text-white font-bold hover:bg-blue-600 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed border border-blue-500"
        >
          {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          Save Configuration
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Left Column: AI & Global Triggers */}
         <div className="col-span-1 lg:col-span-1 space-y-6">
            
            {/* AI Guard */}
            <div className="glass-card p-6 border border-(--border-color) rounded-2xl shadow-sm relative overflow-hidden group hover:border-purple-300 transition-colors">
               <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
                 <Bot className="w-24 h-24" />
               </div>
               <div className="flex items-center gap-3 mb-4 relative z-10">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                     <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">AI Content Guard</h3>
                    <p className="text-[11px] font-bold tracking-wider text-purple-600 uppercase">HuggingFace Inference</p>
                  </div>
               </div>
               <p className="text-sm text-(--muted-fg) mb-5 relative z-10">
                 Automatically leverages AI to scan all uploaded notes summaries and doubt descriptions for toxic, NSFW, or abusive content before public release.
               </p>
               
               <button
                 onClick={() => setAiGuard(!aiGuard)}
                 className={`w-full py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all border ${
                   aiGuard ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                 }`}
               >
                 {aiGuard ? (
                   <><ShieldCheck className="w-4 h-4" /> AI Guard Active</>
                 ) : (
                   <><AlertTriangle className="w-4 h-4" /> AI Guard Offline</>
                 )}
               </button>
            </div>

            {/* Auto Ban Threshold */}
            <div className="glass-card p-6 border border-(--border-color) rounded-2xl shadow-sm">
               <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                     <Ban className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">Auto-Ban Threshold</h3>
                    <p className="text-[11px] font-bold tracking-wider text-rose-600 uppercase">Report Triggers</p>
                  </div>
               </div>
               <p className="text-sm text-(--muted-fg) mb-4">
                 Number of unique user reports an account must receive within 7 days before being automatically suspended pending admin review.
               </p>
               <div className="flex items-center gap-4">
                  <input 
                    type="range" 
                    min="1" 
                    max="20" 
                    value={banThreshold}
                    onChange={(e) => setBanThreshold(parseInt(e.target.value))}
                    className="flex-1 accent-rose-500 cursor-pointer"
                  />
                  <div className="w-12 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center font-bold text-slate-800 text-lg">
                     {banThreshold}
                  </div>
               </div>
            </div>

         </div>

         {/* Right Column: Keyword Filtering */}
         <div className="col-span-1 lg:col-span-2 glass-card p-6 border border-(--border-color) rounded-2xl shadow-sm flex flex-col h-[600px]">
            <div className="flex items-center gap-3 mb-4">
               <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
               </div>
               <div className="flex-1">
                 <h3 className="font-bold text-slate-800 text-lg">Keyword Filtering Protocol</h3>
                 <p className="text-sm text-(--muted-fg)">Any content containing these exact matches will be instantly flagged and hidden from public view.</p>
               </div>
            </div>

            <div className="flex-1 flex flex-col gap-4 min-h-0">
               <textarea
                 value={bannedWordsStr}
                 onChange={(e) => setBannedWordsStr(e.target.value)}
                 className="flex-1 w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-slate-700 font-mono text-sm leading-relaxed outline-none focus:border-blue-400 focus:bg-white transition-all resize-none shadow-inner"
                 placeholder="Enter words separated by commas (e.g., hate, spam, fake)"
               />
               
               <div className="h-32 bg-white border border-slate-100 rounded-xl p-3 overflow-y-auto shadow-sm flex flex-wrap gap-2 content-start">
                 {wordList.length === 0 ? (
                    <span className="text-slate-400 text-sm italic w-full text-center py-4">No keywords defined.</span>
                 ) : wordList.map((word, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-md bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold tracking-wide">
                      {word}
                    </span>
                 ))}
               </div>
            </div>

            <div className="mt-4 p-3 rounded-lg bg-yellow-50 border border-yellow-200 flex items-start gap-3">
               <AlertTriangle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
               <p className="text-xs text-yellow-800 font-medium leading-relaxed">
                  <strong>Warning:</strong> Keyword filtering employs strict lower-case matching. Do not include spaces between words unless expecting a specific phrase. False positives may occur if generic words are used.
               </p>
            </div>
         </div>
      </div>
    </div>
  );
}
// This needs a loader type
import { Loader2 } from 'lucide-react';
