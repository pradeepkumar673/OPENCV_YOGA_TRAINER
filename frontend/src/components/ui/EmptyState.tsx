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
  action,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-dashed border-[#DCE5DE] bg-[#FFFFFF] p-8 text-center text-[#202824]'
      )}
    >
      <Sparkles className="mx-auto h-8 w-8 text-[#779B83]" aria-hidden="true" />
      <h3 className="font-title mt-3 text-base font-semibold text-[#202824]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#58605B]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
