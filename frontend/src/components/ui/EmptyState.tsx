import type { ReactNode } from 'react';
import { Flower2 } from 'lucide-react';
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
  surface = 'dark',
  action,
}: EmptyStateProps) {
  const isLight = surface === 'light';

  return (
    <div
      className={cn(
        'rounded-xl border border-dashed p-8 text-center',
        isLight
          ? 'border-[#AA8950]/60 bg-[#FAF6EC] text-[#211F1B]'
          : 'border-[#AA8950]/40 bg-[#14231B]/80 text-[#FAF6EC]'
      )}
    >
      <Flower2 className="mx-auto h-9 w-9 text-[#E9A6B7]/85" aria-hidden="true" />
      <h3 className="font-display mt-3 text-lg font-bold">{title}</h3>
      <p
        className={cn(
          'mx-auto mt-1 max-w-md text-sm',
          isLight ? 'text-[#5A5244]' : 'text-[#C9D2C4]'
        )}
      >
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
