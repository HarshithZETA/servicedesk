import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { categoryApi, ticketApi, userApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Category, TicketContactType, TicketImpact, TicketPriority, TicketType, TicketUrgency, UserSummary } from '../types';

const incidentPriority = (impact: TicketImpact, urgency: TicketUrgency): TicketPriority => {
  if (impact === 'HIGH') {
    if (urgency === 'HIGH') return 'CRITICAL';
    if (urgency === 'MEDIUM') return 'HIGH';
    return 'MEDIUM';
  }
  if (impact === 'MEDIUM') {
    if (urgency === 'HIGH') return 'HIGH';
    if (urgency === 'MEDIUM') return 'MEDIUM';
    return 'LOW';
  }
  return urgency === 'HIGH' ? 'MEDIUM' : 'LOW';
};

export const CreateTicketPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialType = (searchParams.get('type') as TicketType) || 'INCIDENT';
  const initialCatalog = searchParams.get('catalog') || '';
  const initialTitle = searchParams.get('title') || '';

  const [ticketType, setTicketType] = useState<TicketType>(initialType);
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [priority, setPriority] = useState<TicketPriority>('MEDIUM');
  const [contactType, setContactType] = useState<TicketContactType>('SELF_SERVICE');
  const [impact, setImpact] = useState<TicketImpact>('MEDIUM');
  const [urgency, setUrgency] = useState<TicketUrgency>('MEDIUM');
  const [assignedToId, setAssignedToId] = useState<number | ''>('');
  const [catalogItem, setCatalogItem] = useState(initialCatalog);
  const [implementationPlan, setImplementationPlan] = useState('');
  const [riskAssessment, setRiskAssessment] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [workaround, setWorkaround] = useState('');

  const [categories, setCategories] = useState<Category[]>([]);
  const [employees, setEmployees] = useState<UserSummary[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    categoryApi.list().then((list) => {
      setCategories(list);
      if (list.length > 0) setCategoryId(list[0].id);
    });
    if (user?.role !== 'USER') {
      userApi.listEmployees().then(setEmployees).catch(() => {});
    }
  }, [user?.role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) return;
    setSubmitting(true);
    try {
      const created = await ticketApi.create({
        title,
        description,
        ticketType,
        categoryId: Number(categoryId),
        priority: ticketType === 'INCIDENT' ? incidentPriority(impact, urgency) : priority,
        contactType,
        impact,
        urgency,
        assignedToId: assignedToId ? Number(assignedToId) : null,
        catalogItem: catalogItem || null,
        implementationPlan: implementationPlan || null,
        riskAssessment: riskAssessment || null,
        rootCause: rootCause || null,
        workaround: workaround || null,
      });
      showToast(`Ticket ${created.ticketNumber} created successfully`, 'success');
      navigate(`/tickets/${created.id}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create ticket'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </button>

      <div className="card p-6 sm:p-8">
        <h1 className="text-xl font-bold text-slate-900">Submit New ITSM Ticket</h1>
        <p className="text-sm text-slate-500 mt-1">
          SLA deadlines and routing policies are automatically applied based on ticket type and priority.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Ticket Type</label>
              <select
                value={ticketType}
                onChange={(e) => setTicketType(e.target.value as TicketType)}
                className="input-field"
              >
                <option value="INCIDENT">Incident (INC)</option>
                <option value="SERVICE_REQUEST">Service Request (SRQ)</option>
                {user?.role !== 'USER' && <option value="PROBLEM">Problem (PRB)</option>}
                {user?.role !== 'USER' && <option value="CHANGE_REQUEST">Change Request (CHG)</option>}
              </select>
            </div>

            <div>
              <label className="label-text">Category</label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="input-field"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {ticketType === 'INCIDENT' ? (
              <>
                <div>
                  <label className="label-text">Contact Type</label>
                  <select value={contactType} onChange={(e) => setContactType(e.target.value as TicketContactType)} className="input-field">
                    <option value="PHONE">Phone</option>
                    <option value="EMAIL">Email</option>
                    <option value="CHAT">Chat</option>
                    <option value="SELF_SERVICE">Self-service</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Impact</label>
                  <select value={impact} onChange={(e) => setImpact(e.target.value as TicketImpact)} className="input-field">
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Urgency</label>
                  <select value={urgency} onChange={(e) => setUrgency(e.target.value as TicketUrgency)} className="input-field">
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Priority</label>
                  <input value={incidentPriority(impact, urgency)} readOnly className="input-field bg-slate-100" />
                </div>
              </>
            ) : (
              <div>
                <label className="label-text">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TicketPriority)}
                  className="input-field"
                >
                  <option value="LOW">Low (72h SLA)</option>
                  <option value="MEDIUM">Medium (24h SLA)</option>
                  <option value="HIGH">High (8h SLA)</option>
                  <option value="CRITICAL">Critical (4h SLA)</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="label-text">Summary Title</label>
            <input
              type="text"
              required
              minLength={4}
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Concise description of the issue or request"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Detailed Description</label>
            <textarea
              required
              minLength={10}
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include impacted systems, error messages, reproduction steps, or business justification..."
              className="input-field"
            />
          </div>

          {ticketType === 'SERVICE_REQUEST' && (
            <div>
              <label className="label-text">Service Catalog Item (Optional)</label>
              <input
                type="text"
                value={catalogItem}
                onChange={(e) => setCatalogItem(e.target.value)}
                placeholder="e.g., Developer Workstation Bundle, VPN Access"
                className="input-field"
              />
            </div>
          )}

          {ticketType === 'PROBLEM' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="label-text">Initial Root Cause Hypothesis</label>
                <textarea rows={3} value={rootCause} onChange={(e) => setRootCause(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="label-text">Known Workaround</label>
                <textarea rows={3} value={workaround} onChange={(e) => setWorkaround(e.target.value)} className="input-field" />
              </div>
            </div>
          )}

          {ticketType === 'CHANGE_REQUEST' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="label-text">Implementation Plan</label>
                <textarea
                  rows={4}
                  required
                  value={implementationPlan}
                  onChange={(e) => setImplementationPlan(e.target.value)}
                  placeholder="Step-by-step rollout and rollback procedure..."
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Risk Assessment</label>
                <textarea
                  rows={4}
                  required
                  value={riskAssessment}
                  onChange={(e) => setRiskAssessment(e.target.value)}
                  placeholder="Blast radius, downtime expectation, and mitigation steps..."
                  className="input-field"
                />
              </div>
            </div>
          )}

          {user?.role !== 'USER' && (
            <div>
              <label className="label-text">Initial Assignee (Optional)</label>
              <select
                value={assignedToId}
                onChange={(e) => setAssignedToId(e.target.value ? Number(e.target.value) : '')}
                className="input-field"
              >
                <option value="">Leave Unassigned (Queue)</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.fullName} ({e.department || 'IT'})</option>
                ))}
              </select>
            </div>
          )}

          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
