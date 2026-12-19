import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  title = 'Unable to load wellness data',
  message = 'An error occurred while contacting the SanaMotion AI service.',
  onRetry,
  retryLabel = 'Try Again',
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#C96D61] bg-[#F9EAE8] p-6 text-left text-[#6E2A22]"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#C96D61]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h3 className="font-editorial text-xl font-semibold">{title}</h3>
          <p className="mt-1 text-sm opacity-90">{message}</p>
          {onRetry && (
            <div className="mt-3">
              <Button variant="outline" surface="light" size="sm" onClick={onRetry}>
                {retryLabel}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
