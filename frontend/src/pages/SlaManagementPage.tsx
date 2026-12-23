import React, { useEffect, useState } from 'react';
import { Save, Clock } from 'lucide-react';
import { slaApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PriorityBadge } from '../components/Badges';
import { ErrorState, LoadingState } from '../components/States';
import type { SlaPolicy } from '../types';

export const SlaManagementPage: React.FC = () => {
  const { showToast } = useToast();
  const [policies, setPolicies] = useState<SlaPolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setPolicies(await slaApi.list());
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load SLA policies'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateField = (id: number, field: keyof SlaPolicy, value: string | number | boolean) => {
    setPolicies((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const handleSave = async (policy: SlaPolicy) => {
    try {
      await slaApi.update(policy.id, {
        name: policy.name,
        priority: policy.priority,
        responseTimeMinutes: Number(policy.responseTimeMinutes),
        resolutionTimeMinutes: Number(policy.resolutionTimeMinutes),
        active: policy.active,
      });
      showToast(`Saved SLA policy for ${policy.priority}`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save SLA policy'), 'error');
    }
  };

  if (loading) return <LoadingState label="Loading SLA policies..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">SLA Policy Management</h1>
        <p className="text-sm text-slate-500">Configure first-response and resolution targets per ticket priority.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {policies.map((p) => (
          <div key={p.id} className="card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-brand-600" />
                <PriorityBadge priority={p.priority} />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={p.active}
                  onChange={(e) => updateField(p.id, 'active', e.target.checked)}
                  className="rounded border-slate-300 text-brand-600"
                />
                Active
              </label>
            </div>

            <div>
              <label className="label-text">Policy Name</label>
              <input
                value={p.name}
                onChange={(e) => updateField(p.id, 'name', e.target.value)}
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-text">Response Target (Minutes)</label>
                <input
                  type="number"
                  min={1}
                  value={p.responseTimeMinutes}
                  onChange={(e) => updateField(p.id, 'responseTimeMinutes', Number(e.target.value))}
                  className="input-field"
                />
                <p className="text-[11px] text-slate-400 mt-1">{(p.responseTimeMinutes / 60).toFixed(1)} hours</p>
              </div>
              <div>
                <label className="label-text">Resolution Target (Minutes)</label>
                <input
                  type="number"
                  min={1}
                  value={p.resolutionTimeMinutes}
                  onChange={(e) => updateField(p.id, 'resolutionTimeMinutes', Number(e.target.value))}
                  className="input-field"
                />
                <p className="text-[11px] text-slate-400 mt-1">{(p.resolutionTimeMinutes / 60).toFixed(1)} hours</p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button onClick={() => handleSave(p)} className="btn-primary text-xs">
                <Save className="w-3.5 h-3.5" /> Save Policy
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
