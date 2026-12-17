import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

const ALERT_VARIANTS: Record<
  AlertVariant,
  { container: string; iconColor: string; Icon: LucideIcon; role: 'status' | 'alert' }
> = {
  info: {
    container: 'border-[#AA8950]/45 bg-[#203B2B]/85 text-[#FAF6EC]',
    iconColor: 'text-[#AA8950]',
    Icon: Info,
    role: 'status',
  },
  success: {
    container: 'border-[#718A5D]/60 bg-[#203B2B]/90 text-[#e7f1df]',
    iconColor: 'text-[#8fb474]',
    Icon: CheckCircle2,
    role: 'status',
  },
  warning: {
    container: 'border-[#AA8950]/75 bg-[#262115] text-[#FAF6EC]',
    iconColor: 'text-[#e5c98f]',
    Icon: AlertTriangle,
    role: 'status',
  },
  error: {
    container: 'border-[#A94C36]/75 bg-[#2d1815] text-[#FAF6EC]',
    iconColor: 'text-[#e89888]',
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
        'flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm',
        cfg.container,
        className
      )}
    >
      <div className="flex items-start gap-3">
        <Icon aria-hidden="true" className={cn('mt-0.5 h-4 w-4 shrink-0', cfg.iconColor)} />
        <div className="min-w-0">
          {title && <p className="font-display text-base font-bold">{title}</p>}
          {children && <div className="mt-0.5 text-xs leading-relaxed opacity-90">{children}</div>}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          className="rounded p-1 opacity-75 transition hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
