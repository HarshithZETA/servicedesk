import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { auditApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { ErrorState, LoadingState, formatDateTime } from '../components/States';
import type { AuditLog, PageResponse } from '../types';

export const AuditLogsPage: React.FC = () => {
  const [action, setAction] = useState('');
  const [actorEmail, setActorEmail] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<AuditLog> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await auditApi.list({ action: action || undefined, actorEmail: actorEmail || undefined, page, size: 20 }));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load audit logs'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [page]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Security &amp; Compliance Audit Logs</h1>
        <p className="text-sm text-slate-500">Immutable record of authentication, ticket transitions, user mutations, and SLA changes.</p>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); setPage(0); load(); }}
        className="card p-4 flex flex-wrap gap-3"
      >
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={action}
            onChange={(e) => setAction(e.target.value)}
            placeholder="Filter by action (e.g., USER_LOGIN, TICKET_CREATED)..."
            className="input-field pl-9"
          />
        </div>
        <input
          value={actorEmail}
          onChange={(e) => setActorEmail(e.target.value)}
          placeholder="Filter by actor email..."
          className="input-field max-w-xs"
        />
        <button type="submit" className="btn-primary text-xs">Apply Filters</button>
      </form>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-left">Timestamp</th>
                    <th className="px-4 py-3 text-left">Actor</th>
                    <th className="px-4 py-3 text-left">Action</th>
                    <th className="px-4 py-3 text-left">Entity</th>
                    <th className="px-4 py-3 text-left">Details</th>
                    <th className="px-4 py-3 text-left">IP Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.content.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDateTime(log.createdAt)}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{log.actorEmail}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px] text-slate-800">{log.action}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{log.entityType} {log.entityId ? `#${log.entityId}` : ''}</td>
                      <td className="px-4 py-3 text-slate-600 max-w-md truncate">{log.details || '—'}</td>
                      <td className="px-4 py-3 font-mono text-slate-500">{log.ipAddress || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data && (
              <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>Page {data.number + 1} of {Math.max(1, data.totalPages)} ({data.totalElements} events)</span>
                <div className="flex gap-2">
                  <button disabled={data.number === 0} onClick={() => setPage((p) => p - 1)} className="btn-secondary px-2 py-1 text-xs">
                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                  </button>
                  <button disabled={data.number + 1 >= data.totalPages} onClick={() => setPage((p) => p + 1)} className="btn-secondary px-2 py-1 text-xs">
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
