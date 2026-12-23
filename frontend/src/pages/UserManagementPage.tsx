import React, { useEffect, useState } from 'react';
import { UserPlus, Search, X, Shield, Power } from 'lucide-react';
import { userApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { ErrorState, LoadingState, formatDateTime } from '../components/States';
import type { PageResponse, RoleName, UserSummary } from '../types';

export const UserManagementPage: React.FC = () => {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleName | ''>('');
  const [data, setData] = useState<PageResponse<UserSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserSummary | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    department: '',
    jobTitle: '',
    phone: '',
    role: 'USER' as RoleName,
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await userApi.list({ search, role: roleFilter }));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load users'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [roleFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({ fullName: '', email: '', password: '', department: '', jobTitle: '', phone: '', role: 'USER' });
    setModalOpen(true);
  };

  const openEdit = (u: UserSummary) => {
    setEditing(u);
    setForm({
      fullName: u.fullName,
      email: u.email,
      password: '',
      department: u.department || '',
      jobTitle: u.jobTitle || '',
      phone: u.phone || '',
      role: u.role,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await userApi.update(editing.id, {
          fullName: form.fullName,
          department: form.department,
          jobTitle: form.jobTitle,
          phone: form.phone,
          role: form.role,
          password: form.password || undefined,
        });
        showToast('User account updated', 'success');
      } else {
        await userApi.create(form);
        showToast('User account created', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save user'), 'error');
    }
  };

  const handleToggleActive = async (u: UserSummary) => {
    try {
      if (u.active) {
        await userApi.deactivate(u.id);
        showToast(`Deactivated ${u.email}`, 'info');
      } else {
        await userApi.update(u.id, { active: true });
        showToast(`Reactivated ${u.email}`, 'success');
      }
      load();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Action failed'), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">User &amp; Role Management</h1>
          <p className="text-sm text-slate-500">Provision enterprise accounts, assign RBAC roles, and manage access lifecycle.</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <UserPlus className="w-4 h-4" /> Provision User
        </button>
      </div>

      <div className="card p-4 flex flex-wrap gap-3">
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or department..."
            className="input-field pl-9"
          />
        </form>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as RoleName | '')} className="input-field w-auto">
          <option value="">All Roles</option>
          <option value="ADMIN">Admin</option>
          <option value="EMPLOYEE">Employee</option>
          <option value="USER">User</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 text-left">User</th>
                  <th className="px-5 py-3 text-left">Department / Title</th>
                  <th className="px-5 py-3 text-left">Role</th>
                  <th className="px-5 py-3 text-left">Status</th>
                  <th className="px-5 py-3 text-left">Created</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.content.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      <p>{u.department || '—'}</p>
                      <p className="text-slate-400">{u.jobTitle || ''}</p>
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-100">
                        <Shield className="w-3 h-3" /> {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                        u.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {u.active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">{formatDateTime(u.createdAt)}</td>
                    <td className="px-5 py-3 text-right space-x-2">
                      <button onClick={() => openEdit(u)} className="btn-secondary px-2.5 py-1 text-xs">Edit</button>
                      <button onClick={() => handleToggleActive(u)} className="btn-secondary px-2.5 py-1 text-xs">
                        <Power className="w-3.5 h-3.5" /> {u.active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Form */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="card w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">{editing ? 'Edit User Account' : 'Provision New User'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Full Name</label>
                  <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="label-text">Role</label>
                  <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as RoleName })} className="input-field">
                    <option value="USER">USER</option>
                    <option value="EMPLOYEE">EMPLOYEE</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label-text">Corporate Email</label>
                <input
                  type="email"
                  required
                  disabled={!!editing}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input-field disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="label-text">{editing ? 'New Password (Leave blank to keep current)' : 'Initial Password (min 8 chars)'}</label>
                <input
                  type="password"
                  required={!editing}
                  minLength={editing ? 0 : 8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Department</label>
                  <input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="label-text">Job Title</label>
                  <input value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} className="input-field" />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">{editing ? 'Save Changes' : 'Create Account'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
