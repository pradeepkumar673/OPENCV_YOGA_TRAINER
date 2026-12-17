import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export type BadgeVariant =
  'gold' | 'forest' | 'moss' | 'blossom' | 'vermilion' | 'parchment' | 'stone' | 'outline';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  gold: 'border-[#AA8950]/60 bg-[#AA8950]/15 text-[#e5c98f]',
  forest: 'border-[#294C36] bg-[#203B2B] text-[#FAF6EC]',
  moss: 'border-[#718A5D]/60 bg-[#718A5D]/20 text-[#cfe0c0]',
  blossom: 'border-[#E9A6B7]/60 bg-[#E9A6B7]/18 text-[#F4C8D2]',
  vermilion: 'border-[#A94C36]/65 bg-[#A94C36]/20 text-[#f0a899]',
  parchment: 'border-[#AA8950]/55 bg-[#F1E8D2] text-[#211F1B]',
  stone: 'border-[#8F9B8A]/45 bg-[#192D21] text-[#C9D2C4]',
  outline: 'border-[#AA8950]/45 bg-transparent text-[#FAF6EC]',
};

const LIGHT_SURFACE_OVERRIDES: Partial<Record<BadgeVariant, string>> = {
  moss: 'border-[#294C36]/60 bg-[#718A5D]/20 text-[#203B2B]',
  blossom: 'border-[#A94C36]/45 bg-[#E9A6B7]/35 text-[#211F1B]',
  gold: 'border-[#AA8950]/70 bg-[#F1E8D2] text-[#211F1B]',
  stone: 'border-[#211F1B]/30 bg-[#E5D7B9] text-[#211F1B]',
};

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  surface?: 'dark' | 'light';
  className?: string;
}

export function Badge({
  children,
  variant = 'gold',
  surface = 'dark',
  className = '',
}: BadgeProps) {
  const variantClass =
    surface === 'light' && LIGHT_SURFACE_OVERRIDES[variant]
      ? LIGHT_SURFACE_OVERRIDES[variant]
      : VARIANT_CLASSES[variant];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded border-[1.5px] px-2.5 py-0.5 text-xs font-bold tracking-wide shadow-[2px_2px_0_rgba(33,31,27,0.55)]',
        variantClass,
        className
      )}
    >
      {children}
    </span>
  );
}
