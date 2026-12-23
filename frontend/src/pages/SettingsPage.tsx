import React, { useEffect, useState } from 'react';
import { Save, Plus } from 'lucide-react';
import { categoryApi, userApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Category } from '../types';

export const SettingsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      categoryApi.list(true).then(setCategories).catch(() => {});
    }
  }, [user?.role]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userApi.updateProfile({ fullName, department, jobTitle, phone });
      await refreshUser();
      showToast('Profile settings saved', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update profile'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await categoryApi.create({ name: newCatName, description: newCatDesc });
      setNewCatName('');
      setNewCatDesc('');
      showToast('Ticket category created', 'success');
      setCategories(await categoryApi.list(true));
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to add category'), 'error');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Account &amp; Workspace Settings</h1>
        <p className="text-sm text-slate-500">Manage your corporate profile and platform configurations.</p>
      </div>

      <div className="card p-6">
        <h2 className="text-sm font-bold text-slate-900 mb-4">My Profile</h2>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Full Name</label>
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-text">Email (Read-Only)</label>
              <input disabled value={user?.email || ''} className="input-field bg-slate-100 text-slate-500" />
            </div>
            <div>
              <label className="label-text">Department</label>
              <input value={department} onChange={(e) => setDepartment(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-text">Job Title</label>
              <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-text">Phone Number</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field" />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary text-xs">
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>

      {user?.role === 'ADMIN' && (
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Ticket Categories (Admin)</h2>
          <form onSubmit={handleCreateCategory} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Category name"
              className="input-field text-xs"
            />
            <input
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
              placeholder="Short description"
              className="input-field text-xs"
            />
            <button type="submit" className="btn-primary text-xs">
              <Plus className="w-3.5 h-3.5" /> Add Category
            </button>
          </form>
          <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
            {categories.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{c.name}</p>
                  <p className="text-slate-500">{c.description || '—'}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full font-semibold ${c.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {c.active ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
