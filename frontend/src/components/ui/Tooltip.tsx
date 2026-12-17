import { useId, useState, type ReactNode } from 'react';
import { cn } from '../../lib/utils';

export interface TooltipProps {
  content: string;
  children: ReactNode;
  placement?: 'top' | 'bottom';
  className?: string;
}

export function Tooltip({ content, children, placement = 'top', className = '' }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  return (
    <span
      className={cn('relative inline-flex items-center', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
    >
      <span aria-describedby={open ? tooltipId : undefined}>{children}</span>
      {open && content && (
        <span
          id={tooltipId}
          role="tooltip"
          className={cn(
            'sakuga-header-tip pointer-events-none absolute left-1/2 z-50 w-max max-w-xs -translate-x-1/2 rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] px-3 py-1.5 text-center text-xs font-bold text-[#211F1B]',
            placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
}
