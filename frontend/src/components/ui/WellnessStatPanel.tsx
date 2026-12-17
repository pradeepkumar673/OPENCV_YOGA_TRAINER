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
  forest: 'text-[#8fb474]',
  gold: 'text-[#e5c98f]',
  blossom: 'text-[#F4C8D2]',
  vermilion: 'text-[#f0a899]',
};

export function WellnessStatPanel({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'gold',
  footer,
  className = '',
}: WellnessStatPanelProps) {
  return (
    <div className={cn('codex-panel-border rounded-xl bg-[#1A2E23] p-5', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wider text-[#C9D2C4] uppercase">
          {label}
        </span>
        {Icon && <Icon className={cn('h-4 w-4', TONE_ACCENTS[tone])} aria-hidden="true" />}
      </div>
      <p className={cn('font-numeric mt-2 text-2xl font-bold', TONE_ACCENTS[tone])}>{value}</p>
      {subtext && <p className="mt-1 text-xs text-[#C9D2C4]">{subtext}</p>}
      {footer && <div className="mt-3 border-t border-[#AA8950]/20 pt-2.5">{footer}</div>}
    </div>
  );
}
