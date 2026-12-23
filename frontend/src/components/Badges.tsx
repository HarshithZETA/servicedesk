import React from 'react';
import type { ApprovalStatus, TicketPriority, TicketStatus, TicketType } from '../types';

const STATUS_STYLES: Record<TicketStatus, string> = {
  NEW: 'bg-sky-50 text-sky-700 border-sky-200',
  OPEN: 'bg-blue-50 text-blue-700 border-blue-200',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  ON_HOLD: 'bg-amber-50 text-amber-800 border-amber-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
  REOPENED: 'bg-purple-50 text-purple-700 border-purple-200',
};

const PRIORITY_STYLES: Record<TicketPriority, { badge: string; dot: string }> = {
  CRITICAL: { badge: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-600' },
  HIGH: { badge: 'bg-orange-50 text-orange-700 border-orange-200', dot: 'bg-orange-500' },
  MEDIUM: { badge: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  LOW: { badge: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
};

export const StatusBadge: React.FC<{ status: TicketStatus }> = ({ status }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_STYLES[status]}`}>
    {status.replace('_', ' ')}
  </span>
);

export const PriorityBadge: React.FC<{ priority: TicketPriority }> = ({ priority }) => {
  const s = PRIORITY_STYLES[priority];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${s.badge}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {priority}
    </span>
  );
};

export const TypeBadge: React.FC<{ type: TicketType }> = ({ type }) => (
  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
    {type.replace('_', ' ')}
  </span>
);

export const ApprovalBadge: React.FC<{ status?: ApprovalStatus | null }> = ({ status }) => {
  if (!status) return null;
  const cls =
    status === 'APPROVED'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === 'REJECTED'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : 'bg-amber-50 text-amber-800 border-amber-200';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {status}
    </span>
  );
};
