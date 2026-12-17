import { cn } from '../../lib/utils';

export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded bg-[#203B2B]', className)} />;
}

export function CardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="rounded-xl border border-[#AA8950]/30 bg-[#192D21] p-5 space-y-3"
    >
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
    </div>
  );
}
