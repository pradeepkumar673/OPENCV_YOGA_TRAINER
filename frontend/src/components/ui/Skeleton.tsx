import { cn } from '../../lib/utils';

export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('animate-pulse rounded bg-[#8A9C79]/25', className)} />
  );
}

export function CardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="space-y-3 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5"
    >
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
    </div>
  );
}
