import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { categoryApi, ticketApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { PriorityBadge, StatusBadge, TypeBadge } from '../components/Badges';
import { EmptyState, ErrorState, LoadingState, formatDateTime } from '../components/States';
import type { Category, PageResponse, TicketPriority, TicketStatus, TicketSummary, TicketType } from '../types';

interface TicketsPageProps {
  title: string;
  subtitle: string;
  defaultScope?: 'mine' | 'all' | 'unassigned';
  lockedType?: TicketType;
}

export const TicketsPage: React.FC<TicketsPageProps> = ({ title, subtitle, defaultScope = 'all', lockedType }) => {
  const [searchParams] = useSearchParams();
  const [scope, setScope] = useState<string>(searchParams.get('scope') || defaultScope);
  const [search, setSearch] = useState<string>(searchParams.get('search') || '');
  const [type, setType] = useState<TicketType | ''>(lockedType || (searchParams.get('type') as TicketType | '') || '');
  const [status, setStatus] = useState<TicketStatus | ''>((searchParams.get('status') as TicketStatus | '') || '');
  const [priority, setPriority] = useState<TicketPriority | ''>('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [page, setPage] = useState(0);

  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<PageResponse<TicketSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setScope(searchParams.get('scope') || defaultScope);
    if (lockedType) setType(lockedType);
    else setType((searchParams.get('type') as TicketType | '') || '');
    setStatus((searchParams.get('status') as TicketStatus | '') || '');
  }, [defaultScope, lockedType, searchParams]);

  useEffect(() => {
    categoryApi.list().then(setCategories).catch(() => {});
  }, []);

  const loadTickets = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await ticketApi.list({
        scope: scope === 'all' ? undefined : scope,
        search,
        type: lockedType || type,
        status,
        priority,
        categoryId,
        page,
        size: 12,
      });
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to fetch tickets'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [scope, type, status, priority, categoryId, page, lockedType]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadTickets();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
        <Link to={lockedType ? `/tickets/new?type=${lockedType}` : '/tickets/new'} className="btn-primary">
          <Plus className="w-4 h-4" />
          New {lockedType ? lockedType.replace('_', ' ') : 'Ticket'}
        </Link>
      </div>

      {/* Filters Toolbar */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticket #, title, or description..."
              className="input-field pl-9"
            />
          </form>

          {!lockedType && (
            <select
              value={type}
              onChange={(e) => { setType(e.target.value as TicketType | ''); setPage(0); }}
              className="input-field w-auto"
            >
              <option value="">All Types</option>
              <option value="INCIDENT">Incident</option>
              <option value="SERVICE_REQUEST">Service Request</option>
              <option value="PROBLEM">Problem</option>
              <option value="CHANGE_REQUEST">Change Request</option>
            </select>
          )}

          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value as TicketStatus | ''); setPage(0); }}
            className="input-field w-auto"
          >
            <option value="">All Statuses</option>
            <option value="NEW">New</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
            <option value="REOPENED">Reopened</option>
          </select>

          <select
            value={priority}
            onChange={(e) => { setPriority(e.target.value as TicketPriority | ''); setPage(0); }}
            className="input-field w-auto"
          >
            <option value="">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            value={categoryId}
            onChange={(e) => { setCategoryId(e.target.value ? Number(e.target.value) : ''); setPage(0); }}
            className="input-field w-auto"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {defaultScope === 'all' && !lockedType && (
            <select
              value={scope}
              onChange={(e) => { setScope(e.target.value); setPage(0); }}
              className="input-field w-auto"
            >
              <option value="all">All Permitted</option>
              <option value="unassigned">Unassigned Only</option>
              <option value="mine">Assigned to Me</option>
            </select>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={loadTickets} />
        ) : !data || data.content.length === 0 ? (
          <EmptyState
            title="No matching tickets found"
            description="Adjust your active filters or create a new ticket to start tracking."
            action={<Link to="/tickets/new" className="btn-primary text-xs">Create Ticket</Link>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-left">Number &amp; Title</th>
                    <th className="px-4 py-3 text-left">Type</th>
                    <th className="px-4 py-3 text-left">Category</th>
                    <th className="px-4 py-3 text-left">Priority</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-left">Assignee</th>
                    <th className="px-4 py-3 text-left">SLA Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.content.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <Link to={`/tickets/${t.id}`} className="font-semibold text-brand-700 hover:underline">
                          {t.ticketNumber}
                        </Link>
                        <p className="text-slate-900 font-medium text-xs mt-0.5 max-w-sm truncate">{t.title}</p>
                      </td>
                      <td className="px-4 py-3"><TypeBadge type={t.ticketType} /></td>
                      <td className="px-4 py-3 text-xs text-slate-600">{t.category.name}</td>
                      <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                      <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {t.assignedTo ? t.assignedTo.fullName : <span className="text-slate-400 italic">Unassigned</span>}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {t.slaBreached ? (
                          <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5" /> Breached
                          </span>
                        ) : (
                          <span className="text-slate-600">{formatDateTime(t.slaDeadline)}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>
                Showing page <strong>{data.number + 1}</strong> of <strong>{Math.max(1, data.totalPages)}</strong> ({data.totalElements} tickets)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={data.number === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  disabled={data.number + 1 >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
