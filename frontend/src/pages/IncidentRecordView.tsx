import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Clock,
  Download,
  History,
  Link2,
  Lock,
  MessageSquare,
  Paperclip,
  Send,
} from 'lucide-react';
import { categoryApi, ticketApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { formatDateTime } from '../components/States';
import type {
  Category,
  TicketContactType,
  TicketDetail,
  TicketImpact,
  TicketPriority,
  TicketStatus,
  TicketUrgency,
  UserSummary,
} from '../types';

type IncidentTab = 'notes' | 'related' | 'resolution';

interface IncidentRecordViewProps {
  ticket: TicketDetail;
  employees: UserSummary[];
  isStaff: boolean;
  onTicketChange: (ticket: TicketDetail) => void;
  onReload: () => Promise<void>;
}

const IMPACT_OPTIONS: TicketImpact[] = ['HIGH', 'MEDIUM', 'LOW'];
const URGENCY_OPTIONS: TicketUrgency[] = ['HIGH', 'MEDIUM', 'LOW'];
const GROUP_OPTIONS = ['IT Support', 'Service Desk', 'Network Operations', 'End User Computing', 'Identity Services', 'Cloud Operations'];
const SERVICE_OPTIONS = ['End User Computing', 'Network Services', 'Identity and Access', 'Cloud Platform', 'Service Desk'];
const OFFERING_OPTIONS = ['Laptop Support', 'VPN Support', 'Account Access', 'Cloud Support', 'General Support'];

const calculatePriority = (impact: TicketImpact, urgency: TicketUrgency): TicketPriority => {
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

const label = (value: string) =>
  value.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export const IncidentRecordView: React.FC<IncidentRecordViewProps> = ({
  ticket,
  employees,
  isStaff,
  onTicketChange,
  onReload,
}) => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeTab, setActiveTab] = useState<IncidentTab>('notes');
  const [title, setTitle] = useState(ticket.title);
  const [description, setDescription] = useState(ticket.description);
  const [categoryId, setCategoryId] = useState(ticket.category.id);
  const [subcategory, setSubcategory] = useState(ticket.subcategory || '');
  const [service, setService] = useState(ticket.service || '');
  const [serviceOffering, setServiceOffering] = useState(ticket.serviceOffering || '');
  const [contactType, setContactType] = useState<TicketContactType>(ticket.contactType || 'SELF_SERVICE');
  const [impact, setImpact] = useState<TicketImpact>(ticket.impact || 'MEDIUM');
  const [urgency, setUrgency] = useState<TicketUrgency>(ticket.urgency || 'MEDIUM');
  const [assignmentGroup, setAssignmentGroup] = useState(ticket.assignmentGroup || 'IT Support');
  const [assignedToId, setAssignedToId] = useState(ticket.assignedTo ? String(ticket.assignedTo.id) : '');
  const [workNotes, setWorkNotes] = useState('');
  const [isCustomerVisible, setIsCustomerVisible] = useState(false);
  const [rootCause, setRootCause] = useState(ticket.rootCause || '');
  const [workaround, setWorkaround] = useState(ticket.workaround || '');
  const [permanentSolution, setPermanentSolution] = useState(ticket.permanentSolution || '');
  const [saving, setSaving] = useState(false);
  const [posting, setPosting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    setTitle(ticket.title);
    setDescription(ticket.description);
    setCategoryId(ticket.category.id);
    setSubcategory(ticket.subcategory || '');
    setService(ticket.service || '');
    setServiceOffering(ticket.serviceOffering || '');
    setContactType(ticket.contactType || 'SELF_SERVICE');
    setImpact(ticket.impact || 'MEDIUM');
    setUrgency(ticket.urgency || 'MEDIUM');
    setAssignmentGroup(ticket.assignmentGroup || 'IT Support');
    setAssignedToId(ticket.assignedTo ? String(ticket.assignedTo.id) : '');
    setRootCause(ticket.rootCause || '');
    setWorkaround(ticket.workaround || '');
    setPermanentSolution(ticket.permanentSolution || '');
  }, [ticket]);

  useEffect(() => {
    categoryApi.list().then(setCategories).catch((err) => {
      showToast(getApiErrorMessage(err, 'Could not load incident categories'), 'error');
    });
  }, [showToast]);

  const priority = calculatePriority(impact, urgency);
  const publicComments = ticket.comments.filter((comment) => !comment.internal);
  const workNotesHistory = ticket.comments.filter((comment) => comment.internal);
  const visibleNotes = [...publicComments, ...(isStaff ? workNotesHistory : [])]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const handleSave = async (event?: React.FormEvent) => {
    event?.preventDefault();
    setSaving(true);
    try {
      const updated = await ticketApi.update(ticket.id, {
        title,
        description,
        categoryId,
        contactType,
        impact,
        urgency,
        subcategory,
        service,
        serviceOffering,
        assignmentGroup,
        rootCause,
        workaround,
        permanentSolution,
      });
      onTicketChange(updated);
      showToast('Incident updated', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update incident'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (status: TicketStatus) => {
    if (!ticket.allowedTransitions.includes(status)) return;
    setUpdatingStatus(true);
    try {
      const updated = await ticketApi.updateStatus(ticket.id, status);
      onTicketChange(updated);
      showToast(`Incident moved to ${label(status)}`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not change incident state'), 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAssign = async (event: React.ChangeEvent<HTMLSelectElement>) => {
    const employeeId = event.target.value;
    if (!employeeId) {
      setAssignedToId(ticket.assignedTo ? String(ticket.assignedTo.id) : '');
      return;
    }
    setAssignedToId(employeeId);
    setAssigning(true);
    try {
      const updated = await ticketApi.assign(ticket.id, Number(employeeId));
      onTicketChange(updated);
      showToast('Assignment updated', 'success');
    } catch (err) {
      setAssignedToId(ticket.assignedTo ? String(ticket.assignedTo.id) : '');
      showToast(getApiErrorMessage(err, 'Could not assign incident'), 'error');
    } finally {
      setAssigning(false);
    }
  };

  const handleAddNote = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!workNotes.trim()) return;
    setPosting(true);
    try {
      await ticketApi.addComment(ticket.id, workNotes.trim(), isStaff && !isCustomerVisible);
      setWorkNotes('');
      showToast(isStaff && !isCustomerVisible ? 'Work note saved' : 'Comment posted', 'success');
      await onReload();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not add note'), 'error');
    } finally {
      setPosting(false);
    }
  };

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      await ticketApi.uploadAttachment(ticket.id, file);
      showToast(`Uploaded ${file.name}`, 'success');
      await onReload();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'File upload failed'), 'error');
    } finally {
      event.target.value = '';
    }
  };

  const selectClass = 'incident-control';
  const inputClass = 'incident-control';

  return (
    <div className="-mx-4 -my-4 min-h-[calc(100vh-4rem)] bg-white text-slate-800 lg:-mx-6">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-slate-300 bg-slate-100 px-4 py-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded border border-slate-300 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
            aria-label="Back to tickets"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">Incident</p>
            <p className="text-xs text-slate-600">{ticket.ticketNumber}</p>
          </div>
          <span className="hidden sm:inline-flex"><StatusBadge status={ticket.status} /></span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" form="incident-editor" disabled={saving} className="incident-action-primary">
            <Check className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Update'}
          </button>
          {ticket.allowedTransitions.includes('RESOLVED') && (
            <button type="button" disabled={updatingStatus} onClick={() => handleStatusChange('RESOLVED')} className="incident-action">
              Resolve
            </button>
          )}
          {ticket.allowedTransitions.length > 0 && (
            <select
              aria-label="Incident state"
              value={ticket.status}
              disabled={updatingStatus}
              onChange={(event) => handleStatusChange(event.target.value as TicketStatus)}
              className="incident-action"
            >
              <option value={ticket.status}>{label(ticket.status)}</option>
              {ticket.allowedTransitions.map((status) => <option key={status} value={status}>{label(status)}</option>)}
            </select>
          )}
        </div>
      </div>

      <form id="incident-editor" onSubmit={handleSave} className="mx-auto max-w-[1440px] px-4 py-5 sm:px-7">
        <div className="grid grid-cols-1 gap-x-10 gap-y-3 md:grid-cols-2">
          <IncidentField label="Number">
            <input value={ticket.ticketNumber} readOnly className={`${inputClass} bg-slate-100`} />
          </IncidentField>
          <IncidentField label="Contact type">
            <select value={contactType} onChange={(event) => setContactType(event.target.value as TicketContactType)} className={selectClass}>
              <option value="PHONE">Phone</option>
              <option value="EMAIL">Email</option>
              <option value="CHAT">Chat</option>
              <option value="SELF_SERVICE">Self-service</option>
            </select>
          </IncidentField>
          <IncidentField label="Caller">
            <input value={ticket.createdBy.fullName} readOnly className={`${inputClass} bg-slate-100`} />
          </IncidentField>
          <IncidentField label="State">
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1"><StatusBadge status={ticket.status} /></span>
              <span className="text-xs text-slate-500">{ticket.status === 'RESOLVED' ? formatDateTime(ticket.resolvedAt) : ''}</span>
            </div>
          </IncidentField>
          <IncidentField label="Category">
            <select value={categoryId} onChange={(event) => setCategoryId(Number(event.target.value))} className={selectClass}>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </IncidentField>
          <IncidentField label="Impact">
            <select disabled={!isStaff} value={impact} onChange={(event) => setImpact(event.target.value as TicketImpact)} className={selectClass}>
              {IMPACT_OPTIONS.map((value) => <option key={value} value={value}>{label(value)}</option>)}
            </select>
          </IncidentField>
          <IncidentField label="Subcategory">
            <input value={subcategory} onChange={(event) => setSubcategory(event.target.value)} className={inputClass} />
          </IncidentField>
          <IncidentField label="Urgency">
            <select disabled={!isStaff} value={urgency} onChange={(event) => setUrgency(event.target.value as TicketUrgency)} className={selectClass}>
              {URGENCY_OPTIONS.map((value) => <option key={value} value={value}>{label(value)}</option>)}
            </select>
          </IncidentField>
          <IncidentField label="Service">
            <input list="incident-services" value={service} onChange={(event) => setService(event.target.value)} placeholder="Select service" className={inputClass} />
            <datalist id="incident-services">{SERVICE_OPTIONS.map((value) => <option key={value} value={value} />)}</datalist>
          </IncidentField>
          <IncidentField label="Priority">
            <div className="flex h-9 items-center gap-2 rounded border border-slate-300 bg-slate-100 px-2.5">
              <PriorityBadge priority={priority} />
              <span className="text-xs text-slate-500">Based on impact and urgency</span>
            </div>
          </IncidentField>
          <IncidentField label="Service offering">
            <input list="incident-offerings" value={serviceOffering} onChange={(event) => setServiceOffering(event.target.value)} placeholder="Select service offering" className={inputClass} />
            <datalist id="incident-offerings">{OFFERING_OPTIONS.map((value) => <option key={value} value={value} />)}</datalist>
          </IncidentField>
          <IncidentField label="Assignment group">
            <select disabled={!isStaff} value={assignmentGroup} onChange={(event) => setAssignmentGroup(event.target.value)} className={selectClass}>
              {!GROUP_OPTIONS.includes(assignmentGroup) && <option value={assignmentGroup}>{assignmentGroup}</option>}
              {GROUP_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </IncidentField>
          <IncidentField label="Assigned to">
            <select disabled={!isStaff || assigning} value={assignedToId} onChange={handleAssign} className={selectClass}>
              <option value="">Unassigned</option>
              {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.fullName}</option>)}
            </select>
          </IncidentField>
        </div>

        <div className="mt-5 space-y-3">
          <IncidentField label="Short description" required>
            <input required minLength={4} maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} />
          </IncidentField>
          <IncidentField label="Description" required>
            <textarea required minLength={10} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} className={`${inputClass} resize-y`} />
          </IncidentField>
        </div>

        <section className="mt-5 overflow-hidden rounded border border-slate-300">
          <div role="tablist" aria-label="Incident information" className="flex overflow-x-auto border-b border-slate-300 bg-slate-100">
            <IncidentTabButton active={activeTab === 'notes'} onClick={() => setActiveTab('notes')}>Notes</IncidentTabButton>
            <IncidentTabButton active={activeTab === 'related'} onClick={() => setActiveTab('related')}>Related Records</IncidentTabButton>
            <IncidentTabButton active={activeTab === 'resolution'} onClick={() => setActiveTab('resolution')}>Resolution Information</IncidentTabButton>
          </div>

          {activeTab === 'notes' && (
            <div className="space-y-5 p-4">
              <div className="grid gap-4 lg:grid-cols-[150px_minmax(0,1fr)]">
                <h2 className="flex items-center gap-2 pt-2 text-xs font-semibold text-slate-700">
                  {isStaff && !isCustomerVisible ? <Lock className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
                  {isStaff && !isCustomerVisible ? 'Work notes' : 'Additional comments'}
                </h2>
                <form onSubmit={handleAddNote} className="space-y-2">
                  <textarea
                    rows={3}
                    value={workNotes}
                    onChange={(event) => setWorkNotes(event.target.value)}
                    className={`incident-note ${isStaff && !isCustomerVisible ? 'bg-amber-50' : ''}`}
                    aria-label={isStaff && !isCustomerVisible ? 'Work notes' : 'Additional comments'}
                  />
                  {isStaff && (
                    <label className="flex items-center gap-2 text-xs text-slate-600">
                      <input type="checkbox" checked={isCustomerVisible} onChange={(event) => setIsCustomerVisible(event.target.checked)} />
                      Additional comments (customer visible)
                    </label>
                  )}
                  <button disabled={posting || !workNotes.trim()} type="submit" className="incident-action">
                    <Send className="h-3.5 w-3.5" /> {posting ? 'Saving...' : isStaff && !isCustomerVisible ? 'Save work note' : 'Add comment'}
                  </button>
                </form>
              </div>
              <div>
                <h2 className="mb-2 text-xs font-semibold text-slate-700">Activity</h2>
                {visibleNotes.length === 0 ? (
                  <p className="rounded border border-dashed border-slate-300 px-3 py-5 text-center text-xs text-slate-500">No notes have been added.</p>
                ) : (
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {visibleNotes.map((comment) => (
                      <article key={comment.id} className={`rounded border px-3 py-2 ${comment.internal ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
                        <div className="flex flex-wrap justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-800">{comment.author.fullName}{comment.internal ? ' · Work note' : ' · Comment'}</span>
                          <time className="text-slate-500">{formatDateTime(comment.createdAt)}</time>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-700">{comment.body}</p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'related' && (
            <div className="grid gap-5 p-4 lg:grid-cols-2">
              <div>
                <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <Paperclip className="h-4 w-4" /> Attachments ({ticket.attachments.length})
                </h2>
                <label className="incident-action inline-flex cursor-pointer">
                  Upload attachment
                  <input type="file" onChange={handleUpload} className="sr-only" />
                </label>
                {ticket.attachments.length ? (
                  <ul className="mt-3 space-y-2">
                    {ticket.attachments.map((attachment) => (
                      <li key={attachment.id} className="flex items-center justify-between gap-3 border-b border-slate-200 py-2 text-xs">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-800">{attachment.originalFilename}</p>
                          <p className="text-slate-500">{(attachment.fileSize / 1024).toFixed(1)} KB, {attachment.uploadedBy.fullName}</p>
                        </div>
                        <button type="button" onClick={() => ticketApi.downloadAttachment(ticket.id, attachment.id, attachment.originalFilename)} className="incident-action shrink-0">
                          <Download className="h-3.5 w-3.5" /> Download
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-3 text-xs text-slate-500">No files attached.</p>}
              </div>
              <div>
                <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <History className="h-4 w-4" /> Record history
                </h2>
                {ticket.activityLogs.length ? (
                  <ol className="space-y-3">
                    {ticket.activityLogs.map((activity) => (
                      <li key={activity.id} className="border-l-2 border-teal-700 pl-3">
                        <p className="text-xs font-medium text-slate-800">{label(activity.action)}</p>
                        {activity.details && <p className="mt-0.5 text-xs text-slate-600">{activity.details}</p>}
                        <p className="mt-1 text-[11px] text-slate-500">{activity.actor.fullName}, {formatDateTime(activity.createdAt)}</p>
                      </li>
                    ))}
                  </ol>
                ) : <p className="text-xs text-slate-500">No history available.</p>}
              </div>
              {ticket.linkedIncidents.length > 0 && (
                <div className="lg:col-span-2">
                  <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700"><Link2 className="h-4 w-4" /> Linked incidents</h2>
                  {ticket.linkedIncidents.map((incident) => (
                    <Link key={incident.id} to={`/tickets/${incident.id}`} className="flex items-center justify-between border-b border-slate-200 py-2 text-xs hover:bg-slate-50">
                      <span className="font-medium text-teal-800">{incident.ticketNumber}: {incident.title}</span>
                      <StatusBadge status={incident.status} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'resolution' && (
            <div className="grid gap-4 p-4 md:grid-cols-2">
              <IncidentField label="Resolution code">
                <input value={ticket.status === 'RESOLVED' ? 'Resolved' : 'Not resolved'} readOnly className={`${inputClass} bg-slate-100`} />
              </IncidentField>
              <IncidentField label="Resolved at">
                <input value={formatDateTime(ticket.resolvedAt)} readOnly className={`${inputClass} bg-slate-100`} />
              </IncidentField>
              <IncidentField label="Root cause">
                <textarea rows={3} disabled={!isStaff} value={rootCause} onChange={(event) => setRootCause(event.target.value)} className="incident-control resize-y" />
              </IncidentField>
              <IncidentField label="Workaround">
                <textarea rows={3} disabled={!isStaff} value={workaround} onChange={(event) => setWorkaround(event.target.value)} className="incident-control resize-y" />
              </IncidentField>
              <IncidentField label="Permanent solution">
                <textarea rows={3} disabled={!isStaff} value={permanentSolution} onChange={(event) => setPermanentSolution(event.target.value)} className="incident-control resize-y" />
              </IncidentField>
              {isStaff && (
                <div className="flex items-end">
                  <button type="button" onClick={() => handleSave()} disabled={saving} className="incident-action-primary">
                    <Check className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save resolution'}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            {ticket.slaBreached ? <AlertTriangle className="h-3.5 w-3.5 text-rose-600" /> : <Clock className="h-3.5 w-3.5 text-teal-700" />}
            {ticket.slaBreached ? 'SLA breached' : 'SLA target'}: {formatDateTime(ticket.slaDeadline)}
          </p>
          <button type="submit" disabled={saving} className="incident-action-primary">
            <Check className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Update'}
          </button>
        </div>
      </form>
    </div>
  );
};

const IncidentField: React.FC<{ label: string; required?: boolean; children: React.ReactNode }> = ({ label, required, children }) => (
  <label className="grid min-w-0 grid-cols-1 gap-1.5 text-xs sm:grid-cols-[minmax(120px,0.8fr)_minmax(0,1.6fr)] sm:items-center sm:gap-3">
    <span className="text-slate-600">{label}{required && <span className="ml-1 text-rose-700">*</span>}</span>
    {children}
  </label>
);

const IncidentTabButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
  <button
    type="button"
    role="tab"
    aria-selected={active}
    onClick={onClick}
    className={`shrink-0 border-b-2 px-4 py-2.5 text-xs font-medium ${
      active ? 'border-teal-700 bg-white text-slate-900' : 'border-transparent text-slate-600 hover:bg-slate-50'
    }`}
  >
    {children}
  </button>
);
