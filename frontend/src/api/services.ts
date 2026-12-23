import { apiClient } from './client';
import type {
  AdminDashboardData,
  ApprovalStatus,
  AuditLog,
  AuthResponse,
  Category,
  ChangeApproval,
  EmployeeDashboardData,
  EmployeeWorkload,
  NotificationItem,
  PageResponse,
  RoleName,
  SlaPolicy,
  SlaReport,
  TicketAttachment,
  TicketComment,
  TicketDetail,
  TicketPriority,
  TicketReport,
  TicketStatus,
  TicketSummary,
  TicketType,
  UserDashboardData,
  UserSummary,
} from '../types';

export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post<AuthResponse>('/auth/login', { email, password }).then((r) => r.data),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data),
  me: () => apiClient.get<UserSummary>('/auth/me').then((r) => r.data),
};

export const userApi = {
  list: (params: { search?: string; role?: RoleName | ''; active?: string; page?: number; size?: number }) =>
    apiClient
      .get<PageResponse<UserSummary>>('/users', {
        params: {
          search: params.search || undefined,
          role: params.role || undefined,
          active: params.active === '' ? undefined : params.active,
          page: params.page ?? 0,
          size: params.size ?? 15,
        },
      })
      .then((r) => r.data),
  listEmployees: () => apiClient.get<UserSummary[]>('/users/employees').then((r) => r.data),
  create: (payload: {
    fullName: string;
    email: string;
    password: string;
    department?: string;
    jobTitle?: string;
    phone?: string;
    role: RoleName;
  }) => apiClient.post<UserSummary>('/users', payload).then((r) => r.data),
  update: (id: number, payload: Record<string, unknown>) =>
    apiClient.put<UserSummary>(`/users/${id}`, payload).then((r) => r.data),
  deactivate: (id: number) => apiClient.delete(`/users/${id}`).then((r) => r.data),
  updateProfile: (payload: { fullName: string; department?: string; jobTitle?: string; phone?: string }) =>
    apiClient.put<UserSummary>('/users/me/profile', payload).then((r) => r.data),
};

export const categoryApi = {
  list: (includeInactive = false) =>
    apiClient.get<Category[]>('/categories', { params: { includeInactive } }).then((r) => r.data),
  create: (payload: { name: string; description?: string; active?: boolean }) =>
    apiClient.post<Category>('/categories', { ...payload, active: true }).then((r) => r.data),
  update: (id: number, payload: { name: string; description?: string; active: boolean }) =>
    apiClient.put<Category>(`/categories/${id}`, payload).then((r) => r.data),
};

export const ticketApi = {
  list: (params: {
    scope?: string;
    search?: string;
    type?: TicketType | '';
    status?: TicketStatus | '';
    priority?: TicketPriority | '';
    categoryId?: number | '';
    page?: number;
    size?: number;
  }) =>
    apiClient
      .get<PageResponse<TicketSummary>>('/tickets', {
        params: {
          scope: params.scope || undefined,
          search: params.search || undefined,
          type: params.type || undefined,
          status: params.status || undefined,
          priority: params.priority || undefined,
          categoryId: params.categoryId || undefined,
          page: params.page ?? 0,
          size: params.size ?? 12,
        },
      })
      .then((r) => r.data),
  get: (id: number) => apiClient.get<TicketDetail>(`/tickets/${id}`).then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    apiClient.post<TicketDetail>('/tickets', payload).then((r) => r.data),
  update: (id: number, payload: Record<string, unknown>) =>
    apiClient.put<TicketDetail>(`/tickets/${id}`, payload).then((r) => r.data),
  updateStatus: (id: number, status: TicketStatus, note?: string) =>
    apiClient.patch<TicketDetail>(`/tickets/${id}/status`, { status, note }).then((r) => r.data),
  assign: (id: number, employeeId: number) =>
    apiClient.patch<TicketDetail>(`/tickets/${id}/assign`, { employeeId }).then((r) => r.data),
  addComment: (id: number, body: string, internal: boolean) =>
    apiClient.post<TicketComment>(`/tickets/${id}/comments`, { body, internal }).then((r) => r.data),
  uploadAttachment: (id: number, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient
      .post<TicketAttachment>(`/tickets/${id}/attachments`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  downloadAttachment: async (ticketId: number, attachmentId: number, filename: string) => {
    const res = await apiClient.get(`/tickets/${ticketId}/attachments/${attachmentId}`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
  recordApproval: (id: number, decision: ApprovalStatus, comments?: string) =>
    apiClient.post<ChangeApproval>(`/tickets/${id}/approvals`, { decision, comments }).then((r) => r.data),
  linkIncident: (problemId: number, incidentTicketId: number) =>
    apiClient.post<TicketDetail>(`/tickets/${problemId}/link-incident`, { incidentTicketId }).then((r) => r.data),
};

export const dashboardApi = {
  admin: () => apiClient.get<AdminDashboardData>('/dashboard/admin').then((r) => r.data),
  employee: () => apiClient.get<EmployeeDashboardData>('/dashboard/employee').then((r) => r.data),
  user: () => apiClient.get<UserDashboardData>('/dashboard/user').then((r) => r.data),
};

export const slaApi = {
  list: () => apiClient.get<SlaPolicy[]>('/sla/policies').then((r) => r.data),
  create: (payload: Omit<SlaPolicy, 'id'>) => apiClient.post<SlaPolicy>('/sla/policies', payload).then((r) => r.data),
  update: (id: number, payload: Omit<SlaPolicy, 'id'>) =>
    apiClient.put<SlaPolicy>(`/sla/policies/${id}`, payload).then((r) => r.data),
};

export const reportApi = {
  tickets: () => apiClient.get<TicketReport>('/reports/tickets').then((r) => r.data),
  employees: () => apiClient.get<EmployeeWorkload[]>('/reports/employees').then((r) => r.data),
  sla: () => apiClient.get<SlaReport>('/reports/sla').then((r) => r.data),
};

export const auditApi = {
  list: (params: { action?: string; entityType?: string; actorEmail?: string; page?: number; size?: number }) =>
    apiClient.get<PageResponse<AuditLog>>('/audit-logs', { params }).then((r) => r.data),
};

export const notificationApi = {
  list: () =>
    apiClient.get<{ items: NotificationItem[]; unreadCount: number }>('/notifications').then((r) => r.data),
  markRead: (id: number) => apiClient.patch(`/notifications/${id}/read`),
};
