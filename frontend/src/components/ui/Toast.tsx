import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ToastContext, type ToastTone } from './toastContext';

interface ToastRecord {
  id: number;
  message: string;
  tone: ToastTone;
}

const TONE_STYLES: Record<ToastTone, string> = {
  info: 'border-[#AA8950] bg-[#14231B] text-[#FAF6EC]',
  success: 'border-[#718A5D] bg-[#203B2B] text-[#FAF6EC]',
  warning: 'border-[#AA8950] bg-[#262115] text-[#FAF6EC]',
  error: 'border-[#A94C36] bg-[#2d1815] text-[#FAF6EC]',
};

export function ToastProvider({
  children,
  durationMs = 3400,
}: {
  children: ReactNode;
  durationMs?: number;
}) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, number>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = nextIdRef.current++;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [dismissToast, durationMs]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-4 left-4 z-[70] flex max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-2.5 rounded-lg border-2 px-3.5 py-2.5 text-xs font-medium shadow-[4px_5px_0_rgba(10,18,13,0.65)]',
              TONE_STYLES[toast.tone]
            )}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#8fb474]" aria-hidden="true" />
            ) : toast.tone === 'error' ? (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F4C8D2]" aria-hidden="true" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A6B7]" aria-hidden="true" />
            )}
            <span className="flex-1 leading-relaxed">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 opacity-75 transition hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
