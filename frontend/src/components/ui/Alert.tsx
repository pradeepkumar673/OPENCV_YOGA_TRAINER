import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

const ALERT_VARIANTS: Record<
  AlertVariant,
  { container: string; iconColor: string; Icon: LucideIcon; role: 'status' | 'alert' }
> = {
  info: {
    container: 'border-[#DCE5DE] bg-[#EFEFEB] text-[#202824]',
    iconColor: 'text-[#315C47]',
    Icon: Info,
    role: 'status',
  },
  success: {
    container: 'border-[#65A47B] bg-[#E3F0E7] text-[#234730]',
    iconColor: 'text-[#234730]',
    Icon: CheckCircle2,
    role: 'status',
  },
  warning: {
    container: 'border-[#E9B45B] bg-[#FBF1DE] text-[#5C4011]',
    iconColor: 'text-[#5C4011]',
    Icon: AlertTriangle,
    role: 'status',
  },
  error: {
    container: 'border-[#D96B65] bg-[#FAE5E3] text-[#63221F]',
    iconColor: 'text-[#63221F]',
    Icon: ShieldAlert,
    role: 'alert',
  },
};

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

export function Alert({
  variant = 'info',
  title,
  children,
  onDismiss,
  className = '',
}: AlertProps) {
  const cfg = ALERT_VARIANTS[variant];
  const Icon = cfg.Icon;

  return (
    <div
      role={cfg.role}
      className={cn(
        'flex items-start justify-between gap-3 rounded-xl border px-4 py-3.5 text-sm',
        cfg.container,
        className
      )}
    >
      <div className="flex items-start gap-3">
        <Icon aria-hidden="true" className={cn('mt-0.5 h-5 w-5 shrink-0', cfg.iconColor)} />
        <div className="min-w-0">
          {title && <p className="font-title text-sm font-semibold">{title}</p>}
          {children && <div className="mt-0.5 text-xs leading-relaxed opacity-95">{children}</div>}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          className="rounded p-1 opacity-75 transition hover:opacity-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
