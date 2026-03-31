export default function SkeletonCard() {
  return (
    <div className="glass-card rounded-3xl p-6 shadow-sm border border-(--border-color) relative overflow-hidden bg-(--card)/50">
      {/* Optional Shimmer gradient overlay */}
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-linear-to-r from-transparent via-white/5 to-transparent z-10" />
      
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex gap-4 w-full">
          <div className="w-10 h-10 rounded-full bg-(--muted) shrink-0 animate-pulse" />
          <div className="space-y-2.5 w-full pt-1">
            <div className="h-3.5 bg-(--muted) rounded-md w-1/3 animate-pulse" />
            <div className="h-2.5 bg-(--muted) rounded-md w-1/4 animate-pulse" />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="space-y-3 mb-6">
        <div className="h-3.5 bg-(--muted) rounded-md w-[90%] animate-pulse" />
        <div className="h-3.5 bg-(--muted) rounded-md w-[80%] animate-pulse" />
        <div className="h-3.5 bg-(--muted) rounded-md w-[60%] animate-pulse" />
      </div>

      {/* Footer */}
      <div className="pt-4 border-t border-(--border-color) flex gap-3">
        <div className="h-4 bg-(--muted) rounded-md w-20 animate-pulse" />
      </div>
    </div>
  );
}
