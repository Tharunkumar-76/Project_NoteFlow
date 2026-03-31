'use client';

import { useState, useEffect, useRef } from 'react';
import { Bot, Terminal, Loader2, Sparkles, Command } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/toast';

export default function AdminCommandBar() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { showToast } = useToast();

  // Toggle with Ctrl+K or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setInput('');
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/ai-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: input })
      });

      const data = await res.json();
      
      if (!res.ok) {
         throw new Error(data.error || 'Failed to execute command');
      }

      const { action, path, key, value, title, message } = data.parsedAction;

      switch (action) {
        case 'NAVIGATE':
          router.push(path);
          showToast('success', `Navigated to ${path}`);
          setIsOpen(false);
          break;

        case 'TOGGLE_SETTING':
          const tRes = await fetch('/api/admin/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ setting_key: key, setting_value: value })
          });
          if (tRes.ok) {
            showToast('success', `${key} turned ${value ? 'ON' : 'OFF'}`);
          } else {
            showToast('error', `Failed to toggle ${key}`);
          }
          setIsOpen(false);
          break;

        case 'BROADCAST':
          const bRes = await fetch('/api/admin/broadcast', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, message })
          });
          if (bRes.ok) {
            showToast('success', `Broadcast sent successfully!`);
          } else {
            showToast('error', `Failed to send broadcast`);
          }
          setIsOpen(false);
          break;

        case 'UNKNOWN':
          showToast('error', data.parsedAction.message || "I didn't understand the command.");
          break;

        default:
          showToast('error', "Unrecognized action returned from AI.");
      }

    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setIsLoading(false);
      setInput('');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-99999 flex items-start justify-center pt-[15vh] px-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={() => setIsOpen(false)}
      />

      {/* Command Palette */}
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.2)] border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-(--primary) via-purple-500 to-rose-500" />
        
        <form onSubmit={handleSubmit} className="flex items-center px-4 py-4 border-b border-slate-100 relative">
          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0 mr-3 text-(--primary)">
             {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Terminal className="w-4 h-4" />}
          </div>
          
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-none outline-none text-xl font-medium text-slate-800 placeholder:text-slate-400"
            placeholder="Ask AI to perform an admin action..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
          />
          
          <div className="flex items-center gap-2">
             <kbd className="hidden sm:inline-flex px-2 py-1 rounded-md bg-slate-100 border border-slate-200 shadow-sm text-xs font-mono font-medium text-slate-500 items-center justify-center">
                Enter
             </kbd>
             <kbd className="hidden sm:inline-flex px-2 py-1 rounded-md bg-slate-100 border border-slate-200 shadow-sm text-xs font-mono font-medium text-slate-500 items-center justify-center">
                Esc
             </kbd>
          </div>
        </form>

        <div className="p-4 bg-slate-50/50">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5 pl-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Suggestions
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
             {[
               "Turn on maintenance mode",
               "Take me to content moderation",
               "Send a broadcast saying system restart at midnight",
               "Disable global AI features"
             ].map((s, i) => (
               <button 
                 key={i} 
                 type="button" 
                 onClick={() => { setInput(s); inputRef.current?.focus(); }}
                 className="text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 text-sm text-slate-600 font-medium transition-colors line-clamp-1 border border-transparent hover:border-slate-200"
               >
                  {s}
               </button>
             ))}
          </div>
        </div>
      </div>
    </div>
  );
}
