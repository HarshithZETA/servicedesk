import React from 'react';
import { AlertTriangle, Inbox } from 'lucide-react';

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Loading records...' }) => (
  <div className="flex flex-col items-center justify-center py-16 text-slate-500">
    <div className="h-7 w-7 rounded-full border-2 border-brand-600 border-t-transparent animate-spin mb-3" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="card p-8 flex flex-col items-center justify-center text-center">
    <AlertTriangle className="w-8 h-8 text-rose-500 mb-2" />
    <p className="text-sm font-semibold text-slate-900 mb-1">Unable to load data</p>
    <p className="text-xs text-slate-500 mb-4 max-w-md">{message}</p>
    {onRetry && (
      <button onClick={onRetry} className="btn-secondary text-xs">
        Retry Request
      </button>
    )}
  </div>
);

export const EmptyState: React.FC<{ title: string; description: string; action?: React.ReactNode }> = ({
  title,
  description,
  action,
}) => (
  <div className="py-14 px-6 flex flex-col items-center justify-center text-center">
    <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center mb-3">
      <Inbox className="w-5 h-5 text-slate-400" />
    </div>
    <p className="text-sm font-semibold text-slate-900">{title}</p>
    <p className="text-xs text-slate-500 mt-1 max-w-sm">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
