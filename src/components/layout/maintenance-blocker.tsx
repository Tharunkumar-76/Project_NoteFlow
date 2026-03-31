import { Hammer, ShieldAlert } from 'lucide-react';

export default function MaintenanceBlocker() {
  return (
    <div className="fixed inset-0 z-[9999] bg-slate-900 flex items-center justify-center p-6 selection:bg-rose-500 selection:text-white">
      <div className="max-w-xl w-full text-center space-y-8 relative">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-rose-500/10 blur-[100px] rounded-full pointer-events-none" />
        
        <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-linear-to-bl from-rose-500 to-rose-700 shadow-[0_0_40px_rgba(244,63,94,0.4)] border border-rose-400/30 text-white mb-6 animate-pulse">
           <Hammer className="w-12 h-12" />
        </div>

        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight relative">
          System Update in Progress
        </h1>
        
        <p className="text-xl text-slate-400 font-medium relative max-w-lg mx-auto leading-relaxed">
          NoteFlow is currently in Maintenance Mode. We are performing scheduled upgrades to improve your experience.
        </p>

        <div className="relative mt-8 flex flex-col items-center gap-4">
           <div className="flex items-center gap-3 px-6 py-4 rounded-xl border border-rose-500/20 bg-rose-500/5 backdrop-blur-sm mx-auto max-w-sm">
              <ShieldAlert className="w-6 h-6 text-rose-500 shrink-0" />
              <p className="text-sm text-rose-200/80 text-left font-medium leading-relaxed">
                 Please check back shortly. No data will be lost during this maintenance window.
              </p>
           </div>
           <p className="text-xs text-slate-500 font-mono tracking-wider mt-4">
              STATUS CODE: 503_SERVICE_UNAVAILABLE
           </p>
        </div>
      </div>
    </div>
  );
}
