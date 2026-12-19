import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface WellnessStatPanelProps {
  label: string;
  value: string;
  subtext?: string;
  icon?: LucideIcon;
  tone?: 'forest' | 'gold' | 'blossom' | 'vermilion';
  footer?: ReactNode;
  className?: string;
}

const TONE_ACCENTS = {
  forest: 'text-[#183629]',
  gold: 'text-[#8C6D2B]',
  blossom: 'text-[#556348]',
  vermilion: 'text-[#C96D61]',
};

export function WellnessStatPanel({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'forest',
  footer,
  className = '',
}: WellnessStatPanelProps) {
  return (
    <div className={cn('rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-[#242923]/70 uppercase">
          {label}
        </span>
        {Icon && <Icon className={cn('h-4 w-4', TONE_ACCENTS[tone])} aria-hidden="true" />}
      </div>
      <p className={cn('font-mono mt-1.5 text-2xl font-semibold tabular-nums', TONE_ACCENTS[tone])}>
        {value}
      </p>
      {subtext && <p className="mt-1 text-xs text-[#242923]/70">{subtext}</p>}
      {footer && <div className="mt-3 border-t border-[#242923]/10 pt-2.5">{footer}</div>}
    </div>
  );
}
