'use client';

import { useEffect, useState } from 'react';
import Portal from '@/components/ui/Portal';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  showDurationInput?: boolean;
  defaultDuration?: number | null;
  onCancel: () => void;
  onConfirm: (durationDays?: number | undefined) => void;
}

export default function ConfirmModal({
  isOpen,
  title = 'Confirm',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  showDurationInput = false,
  defaultDuration,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  const [duration, setDuration] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    setDuration(defaultDuration != null ? String(defaultDuration) : '');
  }, [isOpen, defaultDuration]);

  if (!isOpen) return null;

  return (
    <Portal>
      <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />

        <div className="relative bg-(--card) w-full max-w-md rounded-2xl border border-(--border-color) p-6 shadow-2xl slide-up z-10">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold">{title}</h3>
              {description && <p className="text-sm text-(--muted-fg) mt-1">{description}</p>}
            </div>
            <button onClick={onCancel} className="p-1 rounded-full text-(--muted-fg) hover:bg-(--muted)">
              <X className="w-4 h-4" />
            </button>
          </div>

          {showDurationInput && (
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Suspend duration (days)</label>
              <input
                type="number"
                min={0}
                placeholder="Leave empty for indefinite"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-(--muted)/20 border border-(--border-color) text-sm outline-none"
              />
              <p className="text-xs text-(--muted-fg) mt-2">Leave empty to suspend indefinitely.</p>
            </div>
          )}

          <div className="flex gap-3 justify-end">
            <button onClick={onCancel} className="px-4 py-2 rounded-xl bg-(--muted)/10 text-sm">{cancelLabel}</button>
            <button
              onClick={() => onConfirm(duration === '' ? undefined : Number(duration))}
              className={`px-4 py-2 rounded-xl text-sm font-semibold ${danger ? 'bg-red-600 text-white' : 'bg-(--primary) text-white'}`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
