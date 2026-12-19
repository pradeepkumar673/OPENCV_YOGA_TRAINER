import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface EmptyStateProps {
  title?: string;
  description?: string;
  surface?: 'dark' | 'light';
  action?: ReactNode;
}

export function EmptyState({
  title = 'No matching wellness records',
  description = 'Try clearing filters or updating your wellness profile preferences.',
  surface = 'light',
  action,
}: EmptyStateProps) {
  const isDark = surface === 'dark';
  return (
    <div
      className={cn(
        'rounded-xl border border-dashed p-8 text-center',
        isDark
          ? 'border-[#B9A16A]/35 bg-[#183629]/70 text-[#FAF7EF]'
          : 'border-[#242923]/20 bg-[#FAF7EF] text-[#242923]'
      )}
    >
      <Sparkles className="mx-auto h-7 w-7 text-[#8A9C79]" aria-hidden="true" />
      <h3 className="font-editorial mt-3 text-xl font-semibold">{title}</h3>
      <p
        className={cn(
          'mx-auto mt-1 max-w-md text-sm',
          isDark ? 'text-[#FAF7EF]/75' : 'text-[#242923]/75'
        )}
      >
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
