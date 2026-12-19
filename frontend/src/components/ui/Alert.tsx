import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

const ALERT_VARIANTS: Record<
  AlertVariant,
  { container: string; iconColor: string; Icon: LucideIcon; role: 'status' | 'alert' }
> = {
  info: {
    container: 'border-[#8A9C79]/45 bg-[#FAF7EF] text-[#242923]',
    iconColor: 'text-[#183629]',
    Icon: Info,
    role: 'status',
  },
  success: {
    container: 'border-[#8A9C79] bg-[#E8EFE2] text-[#10271D]',
    iconColor: 'text-[#183629]',
    Icon: CheckCircle2,
    role: 'status',
  },
  warning: {
    container: 'border-[#B9A16A] bg-[#F7EEDB] text-[#4C3B16]',
    iconColor: 'text-[#8C6D2B]',
    Icon: AlertTriangle,
    role: 'status',
  },
  error: {
    container: 'border-[#C96D61] bg-[#F9EAE8] text-[#6E2A22]',
    iconColor: 'text-[#C96D61]',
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
          {title && <p className="font-editorial text-lg leading-snug font-semibold">{title}</p>}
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
