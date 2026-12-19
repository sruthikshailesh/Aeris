import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  compact?: boolean;
}

export function ErrorState({
  title = 'Unable to load live data',
  message,
  onRetry,
  compact = false,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={`glass-card flex flex-col items-start justify-between gap-4 rounded-2xl border-amber-300/20 ${
        compact ? 'p-5' : 'p-7'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-300/10 text-[#F2B879]">
          <AlertTriangle size={18} strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-medium text-[#F4F6F7]">{title}</h3>
          <p className="text-sm leading-relaxed text-[#AAB5BA]">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-medium text-[#F4F6F7] transition hover:bg-white/15"
        >
          <RefreshCw size={13} />
          Retry live request
        </button>
      )}
    </div>
  );
}
