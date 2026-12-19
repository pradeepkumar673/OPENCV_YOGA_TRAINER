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
  forest: 'text-[#315C47]',
  gold: 'text-[#5C4011]',
  blossom: 'text-[#234730]',
  vermilion: 'text-[#63221F]',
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
    <div className={cn('rounded-xl border border-[#DCE5DE] bg-[#FFFFFF] p-5', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#58605B]">{label}</span>
        {Icon && <Icon className={cn('h-4 w-4', TONE_ACCENTS[tone])} aria-hidden="true" />}
      </div>
      <p className={cn('font-mono mt-1.5 text-2xl font-semibold tabular-nums', TONE_ACCENTS[tone])}>
        {value}
      </p>
      {subtext && <p className="mt-1 text-xs text-[#58605B]">{subtext}</p>}
      {footer && <div className="mt-3 border-t border-[#DCE5DE] pt-2.5">{footer}</div>}
    </div>
  );
}
