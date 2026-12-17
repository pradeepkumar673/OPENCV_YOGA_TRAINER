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
  message = 'An error occurred while contacting the Yoga Therapy API.',
  onRetry,
  retryLabel = 'Try Again',
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#A94C36]/75 bg-[#291714] p-6 text-left shadow-lg"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#F4C8D2]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-bold text-[#FAF6EC]">{title}</h3>
          <p className="mt-1 text-sm text-[#f0c0b6]">{message}</p>
          {onRetry && (
            <div className="mt-3">
              <Button variant="outline" size="sm" onClick={onRetry}>
                {retryLabel}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
