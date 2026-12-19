import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { TreeBranchDivider, type BranchPosition, type BranchVariant } from './TreeBranchDivider';

export type EditorialSurface = 'forest' | 'cream' | 'ivory';

const SURFACE_CLASSES: Record<EditorialSurface, string> = {
  forest: 'bg-traditional-forest text-[#FAF7EF]',
  cream: 'bg-traditional-cream text-[#242923]',
  ivory: 'bg-traditional-ivory text-[#242923]',
};

export interface EditorialSectionProps {
  id?: string;
  surface?: EditorialSurface;
  topBranch?: { position: BranchPosition; variant?: BranchVariant };
  bottomBranch?: { position: BranchPosition; variant?: BranchVariant };
  className?: string;
  containerClassName?: string;
  children: ReactNode;
}

export function EditorialSection({
  id,
  surface = 'forest',
  topBranch,
  bottomBranch,
  className = '',
  containerClassName = '',
  children,
}: EditorialSectionProps) {
  return (
    <section
      id={id}
      className={cn(
        'relative overflow-x-clip py-20 sm:py-24 lg:py-28',
        SURFACE_CLASSES[surface],
        className
      )}
    >
      {topBranch && (
        <TreeBranchDivider
          position={topBranch.position}
          variant={topBranch.variant ?? 'canopy'}
          placement="top-boundary"
        />
      )}

      <div
        className={cn('relative z-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8', containerClassName)}
      >
        {children}
      </div>

      {bottomBranch && (
        <TreeBranchDivider
          position={bottomBranch.position}
          variant={bottomBranch.variant ?? 'bough'}
          placement="bottom-boundary"
        />
      )}
    </section>
  );
}

export interface EditorialHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  surface?: EditorialSurface;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}

export function EditorialHeading({
  eyebrow,
  title,
  subtitle,
  surface = 'forest',
  as = 'h2',
  className = '',
}: EditorialHeadingProps) {
  const isDark = surface === 'forest';
  const Tag = as;

  return (
    <div className={cn('space-y-3', className)}>
      {eyebrow && (
        <p
          className={cn(
            'text-[11px] font-semibold tracking-[0.22em] uppercase',
            isDark ? 'text-[#B9A16A]' : 'text-[#556348]'
          )}
        >
          {eyebrow}
        </p>
      )}
      <Tag
        className={cn(
          'font-editorial leading-[1.06] font-semibold tracking-tight',
          as === 'h1' ? 'text-4xl sm:text-5xl lg:text-6xl' : 'text-3xl sm:text-4xl lg:text-5xl',
          isDark ? 'text-[#FAF7EF]' : 'text-[#10271D]'
        )}
      >
        {title}
      </Tag>
      {subtitle && (
        <p
          className={cn(
            'max-w-xl text-sm leading-relaxed sm:text-base',
            isDark ? 'text-[#FAF7EF]/80' : 'text-[#242923]/80'
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
