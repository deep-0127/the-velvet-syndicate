'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';

export interface ToastOptions {
  id?: string;
  message: string;
  detail?: string;
  tone?: 'gold' | 'crimson' | 'emerald';
  durationMs?: number;
  undoLabel?: string;
  onUndo?: () => void;
}

interface ActiveToast extends ToastOptions {
  id: string;
  createdAt: number;
  durationMs: number;
}

interface ToastContextValue {
  showToast: (opts: ToastOptions) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
  dismissToast: () => {},
});

export function useUndoToast() {
  return useContext(ToastContext);
}

export function UndoToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ActiveToast[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (opts: ToastOptions) => {
      const id = opts.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const durationMs = opts.durationMs ?? (opts.onUndo ? 5500 : 3500);
      const toast: ActiveToast = {
        ...opts,
        id,
        createdAt: Date.now(),
        durationMs,
      };

      setToasts((prev) => [...prev.filter((t) => t.id !== id).slice(-2), toast]);

      const existing = timersRef.current.get(id);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => dismissToast(id), durationMs);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-2rem)] max-w-md flex flex-col gap-2 pointer-events-none pb-safe"
      >
        {toasts.map((t) => {
          const borderCls =
            t.tone === 'crimson'
              ? 'border-[#8F2426]/80 bg-[#170c0d]/95'
              : t.tone === 'emerald'
              ? 'border-[#2D6A4F]/80 bg-[#0d1712]/95'
              : 'border-[#E0C097]/45 bg-[#14110f]/95';

          return (
            <div
              key={t.id}
              className={`pointer-events-auto relative overflow-hidden rounded-2xl border px-4 py-3 shadow-[0_18px_45px_rgba(0,0,0,0.75)] backdrop-blur-md flex items-center justify-between gap-3 animate-reveal-pop ${borderCls}`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-medium text-[#F2DAB5] leading-snug">
                  {t.message}
                </p>
                {t.detail && (
                  <p className="text-[11px] text-[#A88B64] truncate mt-0.5">{t.detail}</p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {t.onUndo && (
                  <button
                    type="button"
                    onClick={() => {
                      t.onUndo?.();
                      dismissToast(t.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-[#E0C097] hover:bg-[#f2dab5] text-[#080707] text-xs font-semibold uppercase tracking-wider active:scale-[0.97] transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t.undoLabel ?? 'Undo'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  className="p-2 min-w-[36px] min-h-[36px] rounded-xl text-[#A88B64] hover:text-[#F2DAB5] hover:bg-white/5 flex items-center justify-center transition"
                  aria-label="Dismiss notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
