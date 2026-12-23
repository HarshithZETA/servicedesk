import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  FolderOpen,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Clock,
  Plus,
  Inbox,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { StatCard } from '../components/StatCard';
import { PriorityBadge, StatusBadge, TypeBadge } from '../components/Badges';
import { ErrorState, LoadingState, formatDateTime } from '../components/States';
import type { AdminDashboardData, EmployeeDashboardData, UserDashboardData } from '../types';

const CHART_COLORS = ['#2563EB', '#0EA5E9', '#6366F1', '#F59E0B', '#10B981', '#EF4444'];

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adminData, setAdminData] = useState<AdminDashboardData | null>(null);
  const [empData, setEmpData] = useState<EmployeeDashboardData | null>(null);
  const [userData, setUserData] = useState<UserDashboardData | null>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      if (user.role === 'ADMIN') {
        setAdminData(await dashboardApi.admin());
      } else if (user.role === 'EMPLOYEE') {
        setEmpData(await dashboardApi.employee());
      } else {
        setUserData(await dashboardApi.user());
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard metrics'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user?.role]);

  if (loading) return <LoadingState label="Loading operational dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  // ADMIN DASHBOARD
  if (user?.role === 'ADMIN' && adminData) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Executive ITSM Overview</h1>
            <p className="text-sm text-slate-500">Live service desk metrics, SLA health, and workload distribution.</p>
          </div>
          <Link to="/tickets/new" className="btn-primary">
            <Plus className="w-4 h-4" />
            New Ticket
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
          <StatCard label="Total Tickets" value={adminData.totalTickets} icon={Ticket} tone="slate" />
          <StatCard label="Open Queue" value={adminData.openTickets} icon={FolderOpen} tone="blue" />
          <StatCard label="In Progress" value={adminData.inProgressTickets} icon={Activity} tone="blue" />
          <StatCard label="Resolved" value={adminData.resolvedTickets} icon={CheckCircle2} tone="emerald" />
          <StatCard label="SLA Breaches" value={adminData.slaBreaches} icon={AlertTriangle} tone="rose" />
          <StatCard label="Critical Incidents" value={adminData.criticalIncidents} icon={Flame} tone="amber" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card p-5 lg:col-span-2">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">Monthly Ticket Trends (Created vs Resolved)</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={adminData.monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="created" stroke="#2563EB" fill="#DBEAFE" name="Created" />
                  <Area type="monotone" dataKey="resolved" stroke="#10B981" fill="#D1FAE5" name="Resolved" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">Distribution by Ticket Type</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={adminData.distributionByType}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {adminData.distributionByType.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">Distribution by Priority</h2>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={adminData.distributionByPriority}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-900">Support Engineer Workload</h2>
              <Link to="/employees" className="text-xs font-medium text-brand-600 hover:underline">
                View all
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase text-slate-500 border-b border-slate-100">
                    <th className="pb-2">Engineer</th>
                    <th className="pb-2 text-right">Active</th>
                    <th className="pb-2 text-right">Resolved</th>
                    <th className="pb-2 text-right">SLA %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {adminData.employeeWorkloads.map((e) => (
                    <tr key={e.employeeId}>
                      <td className="py-2.5">
                        <p className="font-medium text-slate-900">{e.fullName}</p>
                        <p className="text-xs text-slate-500">{e.department || 'IT Support'}</p>
                      </td>
                      <td className="py-2.5 text-right font-semibold tabular-nums">{e.assignedActive}</td>
                      <td className="py-2.5 text-right text-emerald-700 font-medium tabular-nums">{e.resolvedTotal}</td>
                      <td className="py-2.5 text-right font-semibold tabular-nums">{e.slaComplianceRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Platform Tickets</h2>
            <Link to="/all-tickets" className="text-xs font-medium text-brand-600 hover:underline inline-flex items-center gap-1">
              Open All Tickets <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 text-left">Ticket</th>
                  <th className="px-5 py-3 text-left">Type</th>
                  <th className="px-5 py-3 text-left">Priority</th>
                  <th className="px-5 py-3 text-left">Status</th>
                  <th className="px-5 py-3 text-left">Assignee</th>
                  <th className="px-5 py-3 text-left">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adminData.recentTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <Link to={`/tickets/${t.id}`} className="font-semibold text-brand-700 hover:underline">
                        {t.ticketNumber}
                      </Link>
                      <p className="text-xs text-slate-600 truncate max-w-xs">{t.title}</p>
                    </td>
                    <td className="px-5 py-3"><TypeBadge type={t.ticketType} /></td>
                    <td className="px-5 py-3"><PriorityBadge priority={t.priority} /></td>
                    <td className="px-5 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-5 py-3 text-xs text-slate-600">{t.assignedTo?.fullName || 'Unassigned'}</td>
                    <td className="px-5 py-3 text-xs text-slate-500">{formatDateTime(t.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // EMPLOYEE DASHBOARD
  if (user?.role === 'EMPLOYEE' && empData) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Support Engineer Workspace</h1>
            <p className="text-sm text-slate-500">Track assigned tickets, claim unassigned queue items, and protect SLA targets.</p>
          </div>
          <div className="flex gap-2">
            <Link to="/all-tickets?scope=unassigned" className="btn-secondary">
              <Inbox className="w-4 h-4" />
              Unassigned Queue ({empData.unassignedQueueCount})
            </Link>
            <Link to="/tickets/new" className="btn-primary">
              <Plus className="w-4 h-4" />
              Create Ticket
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatCard label="My Assigned" value={empData.myAssignedTickets} icon={Ticket} tone="blue" />
          <StatCard label="Unassigned Queue" value={empData.unassignedQueueCount} icon={Inbox} tone="slate" />
          <StatCard label="Pending Action" value={empData.pendingTickets} icon={Clock} tone="amber" />
          <StatCard label="High / Critical" value={empData.highPriorityTickets} icon={Flame} tone="rose" />
          <StatCard label="Overdue SLA" value={empData.overdueTickets} icon={AlertTriangle} tone="rose" />
          <StatCard
            label="Resolved"
            value={empData.resolvedTickets}
            sublabel={`${empData.slaComplianceRate}% SLA compliance`}
            icon={CheckCircle2}
            tone="emerald"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">My Workload by Status</h2>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={empData.myTicketsByStatus}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card lg:col-span-2 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Recently Updated Assigned Tickets</h2>
              <Link to="/my-tickets" className="text-xs font-medium text-brand-600 hover:underline">
                View My Tickets
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {empData.recentAssignedTickets.map((t) => (
                <Link key={t.id} to={`/tickets/${t.id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50">
                  <div className="min-w-0 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-brand-700">{t.ticketNumber}</span>
                      <TypeBadge type={t.ticketType} />
                      {t.slaBreached && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">SLA BREACHED</span>}
                    </div>
                    <p className="text-sm font-medium text-slate-900 truncate mt-1">{t.title}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <PriorityBadge priority={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                </Link>
              ))}
              {empData.recentAssignedTickets.length === 0 && (
                <p className="p-8 text-center text-sm text-slate-500">No tickets assigned to you yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // USER DASHBOARD
  if (userData) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Welcome back, {user?.fullName}</h1>
            <p className="text-sm text-slate-500">Report IT issues, track request progress, and browse the Service Catalog.</p>
          </div>
          <div className="flex gap-2">
            <Link to="/service-catalog" className="btn-secondary">Service Catalog</Link>
            <Link to="/tickets/new" className="btn-primary">
              <Plus className="w-4 h-4" />
              Report Issue
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label="My Total Tickets" value={userData.myTotalTickets} icon={Ticket} tone="slate" />
          <StatCard label="Active / Open" value={userData.openTickets} icon={FolderOpen} tone="blue" />
          <StatCard label="Resolved / Closed" value={userData.resolvedTickets} icon={CheckCircle2} tone="emerald" />
        </div>

        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">My Recent Activity &amp; Status Tracking</h2>
            <Link to="/my-tickets" className="text-xs font-medium text-brand-600 hover:underline">
              View all my tickets
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {userData.recentTickets.map((t) => (
              <Link key={t.id} to={`/tickets/${t.id}`} className="flex items-center justify-between px-5 py-4 hover:bg-slate-50">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-brand-700">{t.ticketNumber}</span>
                    <TypeBadge type={t.ticketType} />
                    <span className="text-xs text-slate-400">Updated {formatDateTime(t.updatedAt)}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 mt-1">{t.title}</p>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={t.priority} />
                  <StatusBadge status={t.status} />
                </div>
              </Link>
            ))}
            {userData.recentTickets.length === 0 && (
              <div className="p-10 text-center">
                <p className="text-sm text-slate-600">You haven&apos;t submitted any IT tickets yet.</p>
                <Link to="/tickets/new" className="btn-primary mt-3">Submit Your First Ticket</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
