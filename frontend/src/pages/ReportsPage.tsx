import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { reportApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { ErrorState, LoadingState } from '../components/States';
import type { SlaReport, TicketReport } from '../types';

export const ReportsPage: React.FC = () => {
  const [ticketReport, setTicketReport] = useState<TicketReport | null>(null);
  const [slaReport, setSlaReport] = useState<SlaReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [tr, sr] = await Promise.all([reportApi.tickets(), reportApi.sla()]);
      setTicketReport(tr);
      setSlaReport(sr);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to generate reports'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const exportCsv = () => {
    if (!slaReport) return;
    const header = 'Priority,Total,Breached,Compliance %,Avg Resolution Hours\n';
    const rows = slaReport.byPriority
      .map((p) => `${p.priority},${p.total},${p.breached},${p.complianceRate},${p.avgResolutionHours}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexdesk-sla-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingState label="Compiling analytics reports..." />;
  if (error || !ticketReport || !slaReport) return <ErrorState message={error || 'Error loading reports'} onRetry={load} />;

  const categoryData = Object.entries(ticketReport.byCategory).map(([name, count]) => ({ name, count }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">ITSM Analytics &amp; SLA Compliance Reports</h1>
          <p className="text-sm text-slate-500">Operational breakdowns by category, priority, resolution time, and SLA adherence.</p>
        </div>
        <button onClick={exportCsv} className="btn-secondary">
          <Download className="w-4 h-4" /> Export SLA CSV
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Tickets Evaluated</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{slaReport.totalEvaluated}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Within SLA</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{slaReport.withinSla}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Breached SLA</p>
          <p className="text-2xl font-bold text-rose-700 mt-1">{slaReport.breached}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Overall Compliance</p>
          <p className="text-2xl font-bold text-brand-700 mt-1">{slaReport.overallComplianceRate}%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Tickets by IT Category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">SLA Performance by Priority</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 text-left">Priority</th>
                <th className="px-5 py-3 text-right">Total</th>
                <th className="px-5 py-3 text-right">Breached</th>
                <th className="px-5 py-3 text-right">Compliance</th>
                <th className="px-5 py-3 text-right">Avg Resolution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {slaReport.byPriority.map((p) => (
                <tr key={p.priority}>
                  <td className="px-5 py-3 font-semibold text-slate-900">{p.priority}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{p.total}</td>
                  <td className="px-5 py-3 text-right text-rose-700 tabular-nums">{p.breached}</td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums">{p.complianceRate}%</td>
                  <td className="px-5 py-3 text-right text-slate-600 tabular-nums">{p.avgResolutionHours}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
