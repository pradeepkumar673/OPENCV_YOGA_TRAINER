import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export type BadgeVariant =
  'gold' | 'forest' | 'moss' | 'blossom' | 'vermilion' | 'parchment' | 'stone' | 'outline';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  gold: 'border-[#E9B45B]/50 bg-[#FBF1DE] text-[#5C4011]',
  forest: 'border-[#315C47]/20 bg-[#DCE7DC] text-[#1B382A]',
  moss: 'border-[#65A47B]/35 bg-[#E3F0E7] text-[#234730]',
  blossom: 'border-[#779B83]/40 bg-[#DCE7DC] text-[#1B382A]',
  vermilion: 'border-[#D96B65]/50 bg-[#FAE5E3] text-[#63221F]',
  parchment: 'border-[#DCE5DE] bg-[#EFEFEB] text-[#202824]',
  stone: 'border-[#DCE5DE] bg-[#EFEFEB] text-[#58605B]',
  outline: 'border-[#DCE5DE] bg-[#FFFFFF] text-[#58605B]',
};

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  surface?: 'dark' | 'light';
  className?: string;
}

export function Badge({ children, variant = 'forest', className = '' }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight',
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
