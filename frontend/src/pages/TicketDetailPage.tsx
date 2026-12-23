import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Paperclip,
  Download,
  Send,
  Lock,
  MessageSquare,
  CheckCircle,
  XCircle,
  Link2,
  UserCheck,
  AlertTriangle,
  History,
} from 'lucide-react';
import { ticketApi, userApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApprovalBadge, PriorityBadge, StatusBadge, TypeBadge } from '../components/Badges';
import { ErrorState, LoadingState, formatDateTime } from '../components/States';
import type { TicketDetail, TicketStatus, UserSummary } from '../types';
import { IncidentRecordView } from './IncidentRecordView';

export const TicketDetailPage: React.FC = () => {
  const { id } = useParams();
  const ticketId = Number(id);
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [employees, setEmployees] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [commentTab, setCommentTab] = useState<'public' | 'internal'>('public');
  const [commentBody, setCommentBody] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');
  const [approvalNote, setApprovalNote] = useState('');
  const [incidentIdToLink, setIncidentIdToLink] = useState('');

  // Editable Problem/Change workflow fields
  const [rootCause, setRootCause] = useState('');
  const [workaround, setWorkaround] = useState('');
  const [permanentSolution, setPermanentSolution] = useState('');
  const [implementationOutcome, setImplementationOutcome] = useState('');

  const isStaff = user?.role === 'ADMIN' || user?.role === 'EMPLOYEE';

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const detail = await ticketApi.get(ticketId);
      setTicket(detail);
      setSelectedAssignee(detail.assignedTo ? String(detail.assignedTo.id) : '');
      setRootCause(detail.rootCause || '');
      setWorkaround(detail.workaround || '');
      setPermanentSolution(detail.permanentSolution || '');
      setImplementationOutcome(detail.implementationOutcome || '');
      if (isStaff) {
        userApi.listEmployees().then(setEmployees).catch(() => {});
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load ticket'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ticketId) load();
  }, [ticketId]);

  const handleStatusChange = async (nextStatus: TicketStatus) => {
    try {
      const updated = await ticketApi.updateStatus(ticketId, nextStatus, statusNote || undefined);
      setTicket(updated);
      setStatusNote('');
      showToast(`Status updated to ${nextStatus.replace('_', ' ')}`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Transition rejected'), 'error');
    }
  };

  const handleAssign = async (empId: number) => {
    try {
      const updated = await ticketApi.assign(ticketId, empId);
      setTicket(updated);
      showToast('Ticket assignment updated', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to assign ticket'), 'error');
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    try {
      await ticketApi.addComment(ticketId, commentBody, commentTab === 'internal');
      setCommentBody('');
      showToast(commentTab === 'internal' ? 'Internal note saved' : 'Comment posted', 'success');
      load();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to post comment'), 'error');
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await ticketApi.uploadAttachment(ticketId, file);
      showToast(`Uploaded ${file.name}`, 'success');
      load();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'File upload failed'), 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveWorkflowFields = async () => {
    try {
      const updated = await ticketApi.update(ticketId, {
        rootCause,
        workaround,
        permanentSolution,
        implementationOutcome,
      });
      setTicket(updated);
      showToast('Workflow documentation saved', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save workflow fields'), 'error');
    }
  };

  const handleApproval = async (decision: 'APPROVED' | 'REJECTED') => {
    try {
      await ticketApi.recordApproval(ticketId, decision, approvalNote || undefined);
      setApprovalNote('');
      showToast(`Request marked as ${decision}`, 'success');
      load();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Approval failed'), 'error');
    }
  };

  const handleLinkIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentIdToLink) return;
    try {
      const updated = await ticketApi.linkIncident(ticketId, Number(incidentIdToLink));
      setTicket(updated);
      setIncidentIdToLink('');
      showToast('Incident linked to Problem record', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to link incident'), 'error');
    }
  };

  if (loading) return <LoadingState label="Loading ticket workbench..." />;
  if (error || !ticket) return <ErrorState message={error || 'Ticket not found'} onRetry={load} />;

  const publicComments = ticket.comments.filter((c) => !c.internal);
  const internalNotes = ticket.comments.filter((c) => c.internal);
  const activeComments = commentTab === 'internal' ? internalNotes : publicComments;

  if (ticket.ticketType === 'INCIDENT') {
    return (
      <IncidentRecordView
        ticket={ticket}
        employees={employees}
        isStaff={isStaff}
        onTicketChange={setTicket}
        onReload={load}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="btn-secondary px-2.5 py-1.5 text-xs">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-brand-700">{ticket.ticketNumber}</span>
              <TypeBadge type={ticket.ticketType} />
              <PriorityBadge priority={ticket.priority} />
              <StatusBadge status={ticket.status} />
              <ApprovalBadge status={ticket.approvalStatus} />
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 mt-1">{ticket.title}</h1>
          </div>
        </div>

        {user?.role === 'EMPLOYEE' && !ticket.assignedTo && (
          <button onClick={() => handleAssign(user.id)} className="btn-primary">
            <UserCheck className="w-4 h-4" />
            Claim &amp; Assign to Me
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="card p-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Description</h2>
            <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{ticket.description}</p>
            {ticket.catalogItem && (
              <p className="mt-4 text-xs text-slate-500">
                Catalog Item: <span className="font-semibold text-slate-800">{ticket.catalogItem}</span>
              </p>
            )}
          </div>

          {/* PROBLEM WORKFLOW PANEL */}
          {ticket.ticketType === 'PROBLEM' && (
            <div className="card p-6 space-y-4">
              <h2 className="text-sm font-bold text-slate-900">Problem Analysis &amp; Linked Incidents</h2>
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="label-text">Root Cause Analysis (RCA)</label>
                  <textarea
                    rows={3}
                    disabled={!isStaff}
                    value={rootCause}
                    onChange={(e) => setRootCause(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Temporary Workaround</label>
                  <textarea
                    rows={2}
                    disabled={!isStaff}
                    value={workaround}
                    onChange={(e) => setWorkaround(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Permanent Solution</label>
                  <textarea
                    rows={2}
                    disabled={!isStaff}
                    value={permanentSolution}
                    onChange={(e) => setPermanentSolution(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>
              {isStaff && (
                <div className="flex justify-end">
                  <button onClick={handleSaveWorkflowFields} className="btn-primary text-xs">
                    Save RCA Documentation
                  </button>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100">
                <p className="label-text">Linked Incidents ({ticket.linkedIncidents.length})</p>
                <div className="space-y-2 mb-3">
                  {ticket.linkedIncidents.map((inc) => (
                    <Link
                      key={inc.id}
                      to={`/tickets/${inc.id}`}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs"
                    >
                      <span>
                        <strong className="text-brand-700">{inc.ticketNumber}</strong> — {inc.title}
                      </span>
                      <StatusBadge status={inc.status} />
                    </Link>
                  ))}
                  {ticket.linkedIncidents.length === 0 && (
                    <p className="text-xs text-slate-400">No incidents linked yet.</p>
                  )}
                </div>
                {isStaff && (
                  <form onSubmit={handleLinkIncident} className="flex gap-2">
                    <input
                      type="number"
                      placeholder="Incident numeric ID (e.g., 1)"
                      value={incidentIdToLink}
                      onChange={(e) => setIncidentIdToLink(e.target.value)}
                      className="input-field text-xs max-w-xs"
                    />
                    <button type="submit" className="btn-secondary text-xs">
                      <Link2 className="w-3.5 h-3.5" /> Link Incident
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* CHANGE REQUEST / SERVICE REQUEST APPROVAL & PLAN PANEL */}
          {(ticket.ticketType === 'CHANGE_REQUEST' || ticket.ticketType === 'SERVICE_REQUEST') && (
            <div className="card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  {ticket.ticketType === 'CHANGE_REQUEST' ? 'Change Governance & Implementation Plan' : 'Service Request Approval'}
                </h2>
                <ApprovalBadge status={ticket.approvalStatus} />
              </div>

              {ticket.ticketType === 'CHANGE_REQUEST' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Implementation Plan</p>
                    <p className="whitespace-pre-wrap text-xs text-slate-800">{ticket.implementationPlan || 'Not provided'}</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Risk Assessment</p>
                    <p className="whitespace-pre-wrap text-xs text-slate-800">{ticket.riskAssessment || 'Not provided'}</p>
                  </div>
                  <div className="md:col-span-2">
                    <label className="label-text">Implementation Outcome</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        disabled={!isStaff}
                        value={implementationOutcome}
                        onChange={(e) => setImplementationOutcome(e.target.value)}
                        placeholder="Record rollout verification result..."
                        className="input-field text-xs"
                      />
                      {isStaff && (
                        <button onClick={handleSaveWorkflowFields} className="btn-secondary text-xs shrink-0">
                          Save Outcome
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {user?.role === 'ADMIN' && (
                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <label className="label-text">CAB / Admin Approval Decision</label>
                  <input
                    type="text"
                    value={approvalNote}
                    onChange={(e) => setApprovalNote(e.target.value)}
                    placeholder="Approval rationale or conditions..."
                    className="input-field text-xs"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => handleApproval('APPROVED')} className="btn-primary text-xs bg-emerald-600 hover:bg-emerald-700">
                      <CheckCircle className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button onClick={() => handleApproval('REJECTED')} className="btn-danger text-xs">
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              )}

              {ticket.approvals.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-semibold text-slate-500 uppercase">Approval History</p>
                  {ticket.approvals.map((a) => (
                    <div key={a.id} className="text-xs p-2.5 rounded-lg bg-slate-50 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-slate-900">{a.approver.fullName}</span>
                        {a.comments && <p className="text-slate-600 mt-0.5">{a.comments}</p>}
                      </div>
                      <div className="text-right">
                        <ApprovalBadge status={a.decision} />
                        <p className="text-[11px] text-slate-400 mt-0.5">{formatDateTime(a.decidedAt)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Attachments */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-slate-500" />
                Attachments ({ticket.attachments.length})
              </h2>
              <label className="btn-secondary text-xs cursor-pointer">
                Upload File
                <input type="file" onChange={handleUpload} className="hidden" />
              </label>
            </div>
            {ticket.attachments.length === 0 ? (
              <p className="text-xs text-slate-400">No files attached. Supported: PNG, JPG, PDF, TXT, LOG, CSV, DOCX, XLSX (max 10MB).</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {ticket.attachments.map((att) => (
                  <div key={att.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-medium text-slate-800">{att.originalFilename}</p>
                      <p className="text-slate-400">
                        {(att.fileSize / 1024).toFixed(1)} KB &middot; Uploaded by {att.uploadedBy.fullName}
                      </p>
                    </div>
                    <button
                      onClick={() => ticketApi.downloadAttachment(ticket.id, att.id, att.originalFilename)}
                      className="btn-secondary px-2.5 py-1.5 text-xs"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Comments & Internal Notes */}
          <div className="card overflow-hidden">
            <div className="border-b border-slate-200 px-5 pt-4 flex items-center gap-4">
              <button
                onClick={() => setCommentTab('public')}
                className={`pb-3 text-xs font-semibold border-b-2 inline-flex items-center gap-1.5 transition-colors ${
                  commentTab === 'public'
                    ? 'border-brand-600 text-brand-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Public Comments ({publicComments.length})
              </button>
              {isStaff && (
                <button
                  onClick={() => setCommentTab('internal')}
                  className={`pb-3 text-xs font-semibold border-b-2 inline-flex items-center gap-1.5 transition-colors ${
                    commentTab === 'internal'
                      ? 'border-amber-500 text-amber-800'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  Internal Notes ({internalNotes.length})
                </button>
              )}
            </div>

            <div className="p-5 space-y-4">
              {activeComments.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  {commentTab === 'internal' ? 'No internal staff notes yet.' : 'No comments posted yet.'}
                </p>
              ) : (
                activeComments.map((c) => (
                  <div
                    key={c.id}
                    className={`p-4 rounded-lg border text-sm ${
                      c.internal ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-semibold text-xs text-slate-900">
                        {c.author.fullName}{' '}
                        <span className="text-slate-400 font-normal">({c.author.role})</span>
                      </span>
                      <span className="text-[11px] text-slate-400">{formatDateTime(c.createdAt)}</span>
                    </div>
                    <p className="text-slate-800 whitespace-pre-wrap text-xs leading-relaxed">{c.body}</p>
                  </div>
                ))
              )}

              <form onSubmit={handleAddComment} className="pt-2 space-y-2.5">
                <textarea
                  rows={3}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder={
                    commentTab === 'internal'
                      ? 'Add private technical notes visible only to IT Employees and Admins...'
                      : 'Write a reply visible to the requester...'
                  }
                  className="input-field text-xs"
                />
                <div className="flex justify-end">
                  <button type="submit" className="btn-primary text-xs">
                    <Send className="w-3.5 h-3.5" />
                    {commentTab === 'internal' ? 'Save Internal Note' : 'Post Comment'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Right Metadata & Controls Sidebar */}
        <div className="space-y-6">
          {/* Status Transitions */}
          <div className="card p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Workflow Transitions</h2>
            {ticket.allowedTransitions.length > 0 ? (
              <>
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional transition note..."
                  className="input-field text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  {ticket.allowedTransitions.map((next) => (
                    <button
                      key={next}
                      onClick={() => handleStatusChange(next)}
                      className="btn-secondary text-xs flex-1"
                    >
                      Move to {next.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-400">No further transitions available for your role in status {ticket.status}.</p>
            )}
          </div>

          {/* Assignment Control (Admin) */}
          {user?.role === 'ADMIN' && (
            <div className="card p-5 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Assign Support Engineer</h2>
              <div className="flex gap-2">
                <select
                  value={selectedAssignee}
                  onChange={(e) => setSelectedAssignee(e.target.value)}
                  className="input-field text-xs"
                >
                  <option value="">Select Employee...</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.fullName}</option>
                  ))}
                </select>
                <button
                  disabled={!selectedAssignee}
                  onClick={() => handleAssign(Number(selectedAssignee))}
                  className="btn-primary text-xs shrink-0"
                >
                  Assign
                </button>
              </div>
            </div>
          )}

          {/* SLA & Metadata Card */}
          <div className="card p-5 space-y-3 text-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Ticket &amp; SLA Details</h2>
            <div className={`p-3 rounded-lg border flex items-center gap-2 ${
              ticket.slaBreached ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}>
              {ticket.slaBreached ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <Clock className="w-4 h-4 shrink-0" />}
              <div>
                <p className="font-semibold">{ticket.slaBreached ? 'SLA Breached' : 'Within SLA Target'}</p>
                <p className="text-[11px] opacity-90">Due: {formatDateTime(ticket.slaDeadline)}</p>
              </div>
            </div>

            <dl className="divide-y divide-slate-100">
              <div className="py-2 flex justify-between">
                <dt className="text-slate-500">Requester</dt>
                <dd className="font-medium text-slate-900">{ticket.createdBy.fullName}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-slate-500">Assigned To</dt>
                <dd className="font-medium text-slate-900">{ticket.assignedTo?.fullName || 'Unassigned'}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-slate-500">Category</dt>
                <dd className="font-medium text-slate-900">{ticket.category.name}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-slate-500">Created</dt>
                <dd className="text-slate-700">{formatDateTime(ticket.createdAt)}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-slate-500">First Response</dt>
                <dd className="text-slate-700">{formatDateTime(ticket.firstResponseAt)}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-slate-500">Resolved</dt>
                <dd className="text-slate-700">{formatDateTime(ticket.resolvedAt)}</dd>
              </div>
            </dl>
          </div>

          {/* Activity Timeline */}
          <div className="card p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" /> Activity Timeline
            </h2>
            <ol className="relative border-l border-slate-200 ml-2 space-y-4">
              {ticket.activityLogs.map((log) => (
                <li key={log.id} className="pl-4 relative">
                  <span className="w-2 h-2 rounded-full bg-brand-600 absolute -left-[4.5px] top-1.5" />
                  <p className="text-xs font-semibold text-slate-900">{log.action.replace(/_/g, ' ')}</p>
                  {log.details && <p className="text-xs text-slate-600 mt-0.5">{log.details}</p>}
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {log.actor.fullName} &middot; {formatDateTime(log.createdAt)}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
