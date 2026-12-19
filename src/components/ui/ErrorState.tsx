import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  compact?: boolean;
}

export function ErrorState({
  title = 'Unable to load weather data',
  message,
  onRetry,
  compact = false,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-start justify-between gap-4 rounded-lg border border-line-strong bg-surface ${
        compact ? 'p-4' : 'p-6'
      }`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[var(--warn)]" strokeWidth={1.75} />
        <div className="space-y-1">
          <h3 className="text-sm font-medium text-ink">{title}</h3>
          <p className="text-sm leading-relaxed text-ink-secondary">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-md border border-line-strong bg-surface-subtle px-3.5 py-2 text-xs font-medium text-ink transition hover:bg-surface-hover"
        >
          <RefreshCw size={13} />
          Retry
        </button>
      )}
    </div>
  );
}
