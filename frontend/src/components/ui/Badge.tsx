import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export type BadgeVariant =
  'gold' | 'forest' | 'moss' | 'blossom' | 'vermilion' | 'parchment' | 'stone' | 'outline';

const LIGHT_CLASSES: Record<BadgeVariant, string> = {
  gold: 'border-[#B9A16A]/60 bg-[#F3EBD8] text-[#5F4B1F]',
  forest: 'border-[#183629]/20 bg-[#183629] text-[#FAF7EF]',
  moss: 'border-[#8A9C79]/50 bg-[#E6ECE0] text-[#183629]',
  blossom: 'border-[#B9A16A]/45 bg-[#FAF7EF] text-[#242923]',
  vermilion: 'border-[#C96D61]/55 bg-[#F9EAE8] text-[#7D3228]',
  parchment: 'border-[#B9A16A]/45 bg-[#F3EBD8] text-[#242923]',
  stone: 'border-[#242923]/15 bg-[#E9E1CE] text-[#242923]',
  outline: 'border-[#242923]/20 bg-transparent text-[#242923]',
};

const DARK_CLASSES: Record<BadgeVariant, string> = {
  gold: 'border-[#B9A16A]/55 bg-[#B9A16A]/15 text-[#E5D3A3]',
  forest: 'border-[#8A9C79]/40 bg-[#183629] text-[#FAF7EF]',
  moss: 'border-[#8A9C79]/55 bg-[#8A9C79]/20 text-[#DCE7D2]',
  blossom: 'border-[#B9A16A]/45 bg-[#183629] text-[#F3EBD8]',
  vermilion: 'border-[#C96D61]/60 bg-[#C96D61]/20 text-[#F4B8B0]',
  parchment: 'border-[#B9A16A]/40 bg-[#F3EBD8] text-[#242923]',
  stone: 'border-[#FAF7EF]/20 bg-[#183629] text-[#FAF7EF]/85',
  outline: 'border-[#B9A16A]/40 bg-transparent text-[#FAF7EF]',
};

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  surface?: 'dark' | 'light';
  className?: string;
}

export function Badge({
  children,
  variant = 'forest',
  surface = 'light',
  className = '',
}: BadgeProps) {
  const palette = surface === 'dark' ? DARK_CLASSES : LIGHT_CLASSES;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-medium tracking-wider uppercase',
        palette[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
