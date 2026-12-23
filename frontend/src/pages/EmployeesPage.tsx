import React, { useEffect, useState } from 'react';
import { reportApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { ErrorState, LoadingState } from '../components/States';
import type { EmployeeWorkload } from '../types';

export const EmployeesPage: React.FC = () => {
  const [rows, setRows] = useState<EmployeeWorkload[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await reportApi.employees());
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load employee workload'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState label="Loading support team workload..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Support Engineers &amp; Workload</h1>
        <p className="text-sm text-slate-500">Live ticket assignments, throughput, and SLA compliance per support engineer.</p>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 text-left">Support Engineer</th>
                <th className="px-5 py-3 text-left">Department</th>
                <th className="px-5 py-3 text-right">Active Assigned</th>
                <th className="px-5 py-3 text-right">In Progress</th>
                <th className="px-5 py-3 text-right">Total Resolved</th>
                <th className="px-5 py-3 text-right">SLA Breaches</th>
                <th className="px-5 py-3 text-right">SLA Compliance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((e) => (
                <tr key={e.employeeId} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{e.fullName}</p>
                    <p className="text-xs text-slate-500">{e.email}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">{e.department || 'IT Support'}</td>
                  <td className="px-5 py-3.5 text-right font-semibold tabular-nums">{e.assignedActive}</td>
                  <td className="px-5 py-3.5 text-right text-brand-700 font-medium tabular-nums">{e.inProgress}</td>
                  <td className="px-5 py-3.5 text-right text-emerald-700 font-medium tabular-nums">{e.resolvedTotal}</td>
                  <td className="px-5 py-3.5 text-right text-rose-700 font-medium tabular-nums">{e.slaBreached}</td>
                  <td className="px-5 py-3.5 text-right">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      e.slaComplianceRate >= 90 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                    }`}>
                      {e.slaComplianceRate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
