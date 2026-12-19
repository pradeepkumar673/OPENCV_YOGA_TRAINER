import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';

export interface DialogProps {
  open: boolean;
  heading: string;
  description?: string;
  cancelLabel?: string;
  confirmLabel?: string;
  confirmVariant?: 'primary' | 'destructive';
  size?: 'md' | 'lg';
  autoCloseOnConfirm?: boolean;
  onConfirm?: () => void;
  onClose: () => void;
  children?: ReactNode;
}

export function Dialog({
  open,
  heading,
  description,
  cancelLabel = 'Cancel',
  confirmLabel = 'Confirm',
  confirmVariant = 'primary',
  size = 'md',
  autoCloseOnConfirm = true,
  onConfirm,
  onClose,
  children,
}: DialogProps) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#10271D]/75 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={`w-full ${size === 'lg' ? 'max-w-2xl max-h-[85vh] overflow-y-auto' : 'max-w-md'} rounded-xl border border-[#B9A16A]/45 bg-[#FAF7EF] p-6 text-[#242923] shadow-2xl outline-none`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="font-editorial text-2xl font-semibold text-[#10271D]">
              {heading}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-xs text-[#242923]/75">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#242923]/15 text-[#242923] transition hover:bg-[#F3EBD8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {children && <div className="mt-4 text-sm leading-relaxed text-[#242923]">{children}</div>}

        <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-[#242923]/10 pt-4">
          <Button variant="outline" surface="light" size="sm" onClick={onClose}>
            {cancelLabel}
          </Button>
          {onConfirm && (
            <Button
              variant={confirmVariant}
              size="sm"
              onClick={() => {
                onConfirm();
                if (autoCloseOnConfirm) {
                  onClose();
                }
              }}
            >
              {confirmLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
