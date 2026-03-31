'use client';

import { useState, useEffect } from 'react';
import { Workflow, Plus, Trash2, Save, Loader2, ArrowRightCircle, Sparkles } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

type Rule = {
  id: string;
  trigger: string;
  conditionValue: string;
  actionType: string;
  messageTemplate: string;
  isActive: boolean;
};

export default function NotificationRuleBuilder() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/admin/automations');
        if (res.ok) {
          const data = await res.json();
          setRules(data.rules || []);
        }
      } catch (err) {
        showToast('error', 'Failed to load rules');
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [showToast]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/automations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rules })
      });

      if (res.ok) {
        showToast('success', 'Automations saved successfully');
      } else {
         throw new Error('Failed to save automations');
      }
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const addRule = () => {
     setRules([...rules, {
        id: Math.random().toString(36).substring(7),
        trigger: 'INACTIVITY',
        conditionValue: '7',
        actionType: 'SEND_NOTIFICATION',
        messageTemplate: 'We miss you! Check out the newest notes.',
        isActive: true
     }]);
  };

  const removeRule = (id: string) => {
     setRules(rules.filter(r => r.id !== id));
  };

  const updateRule = (id: string, field: keyof Rule, value: any) => {
     setRules(rules.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  if (isLoading) {
    return <div className="p-12 text-center text-(--muted-fg) animate-pulse font-medium">Loading Automation Engine...</div>;
  }

  return (
    <div className="fade-in max-w-5xl space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3 text-slate-800">
             <Workflow className="w-8 h-8 text-fuchsia-500" />
             Notification Rule Builder
          </h1>
          <p className="text-(--muted-fg)">Create custom lifecycle triggers and reputation milestones.</p>
        </div>
        
        <div className="flex items-center gap-3">
           <button
             onClick={addRule}
             className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition-all flex items-center justify-center gap-2 border border-slate-200"
           >
             <Plus className="w-5 h-5" /> New Rule
           </button>
           <button
             onClick={handleSave}
             disabled={isSaving}
             className="px-6 py-2.5 rounded-xl bg-fuchsia-600 text-white font-bold hover:bg-fuchsia-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-fuchsia-500/30 disabled:opacity-50 disabled:cursor-not-allowed border border-fuchsia-500"
           >
             {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
             Deploy Rules
           </button>
        </div>
      </div>

      <div className="space-y-4">
         {rules.length === 0 ? (
            <div className="glass-card p-12 flex flex-col items-center justify-center text-center border border-slate-200 border-dashed rounded-3xl">
               <Sparkles className="w-12 h-12 text-slate-300 mb-4" />
               <h3 className="text-lg font-bold text-slate-700">No active rules</h3>
               <p className="text-slate-500 max-w-sm mt-1 mb-6">Create your first automation to start re-engaging users and rewarding milestones.</p>
               <button onClick={addRule} className="text-fuchsia-600 font-bold hover:underline flex items-center gap-1">
                  Start building <ArrowRightCircle className="w-4 h-4 mt-0.5" />
               </button>
            </div>
         ) : rules.map((rule, idx) => (
            <div key={rule.id} className="glass-card p-6 border border-slate-200 hover:border-fuchsia-200 rounded-2xl shadow-sm transition-colors relative overflow-visible group flex flex-col md:flex-row gap-6">
               <div className="absolute -left-3 -top-3 w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-500 font-black text-xs flex items-center justify-center shadow-sm">
                  {idx + 1}
               </div>
               
               <div className="flex-1 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Trigger Condition</label>
                        <div className="flex items-center gap-2">
                           <select 
                             value={rule.trigger} 
                             onChange={(e) => updateRule(rule.id, 'trigger', e.target.value)}
                             className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 flex-1 outline-none focus:border-fuchsia-400"
                           >
                              <option value="INACTIVITY">User Inactivity (Days)</option>
                              <option value="REPUTATION_MILESTONE">Reputation Milestone (Pts)</option>
                              <option value="COURSE_COMPLETION">Course Completion (%)</option>
                           </select>
                           <input 
                             type="number"
                             value={rule.conditionValue}
                             onChange={(e) => updateRule(rule.id, 'conditionValue', e.target.value)}
                             className="w-20 bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-fuchsia-400 text-center"
                             placeholder="Val"
                           />
                        </div>
                     </div>
                     <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Action Type</label>
                        <select 
                          value={rule.actionType} 
                          onChange={(e) => updateRule(rule.id, 'actionType', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none disabled:opacity-50"
                        >
                           <option value="SEND_NOTIFICATION">In-App Notification</option>
                           <option value="SEND_EMAIL" disabled>Email (Require Resend API)</option>
                           <option value="AWARD_BADGE" disabled>Award Badge (Coming Soon)</option>
                        </select>
                     </div>
                  </div>
                  
                  <div className="space-y-1.5 border-t border-slate-100 pt-4">
                     <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Message Payload</label>
                     <input 
                       type="text"
                       value={rule.messageTemplate}
                       onChange={(e) => updateRule(rule.id, 'messageTemplate', e.target.value)}
                       className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm text-slate-700 outline-none focus:border-fuchsia-400 font-medium"
                       placeholder="Enter notification message..."
                     />
                  </div>
               </div>
               
               <div className="flex md:flex-col items-center justify-between md:justify-center gap-4 shrink-0 pl-4 border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0">
                  <label className="flex items-center gap-2 cursor-pointer">
                     <div className="relative inline-flex items-center">
                        <input type="checkbox" className="sr-only peer" checked={rule.isActive} onChange={(e) => updateRule(rule.id, 'isActive', e.target.checked)} />
                        <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                     </div>
                     <span className="text-xs font-bold text-slate-600 uppercase w-12">{rule.isActive ? 'Active' : 'Off'}</span>
                  </label>
                  
                  <button onClick={() => removeRule(rule.id)} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors">
                     <Trash2 className="w-5 h-5" />
                  </button>
               </div>
            </div>
         ))}
      </div>
    </div>
  );
}
