export type RoleName = 'ADMIN' | 'EMPLOYEE' | 'USER';
export type TicketType = 'INCIDENT' | 'SERVICE_REQUEST' | 'PROBLEM' | 'CHANGE_REQUEST';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TicketStatus = 'NEW' | 'OPEN' | 'IN_PROGRESS' | 'ON_HOLD' | 'RESOLVED' | 'CLOSED' | 'REOPENED';
export type TicketContactType = 'PHONE' | 'EMAIL' | 'CHAT' | 'SELF_SERVICE';
export type TicketImpact = 'HIGH' | 'MEDIUM' | 'LOW';
export type TicketUrgency = 'HIGH' | 'MEDIUM' | 'LOW';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface UserSummary {
  id: number;
  fullName: string;
  email: string;
  department?: string;
  jobTitle?: string;
  phone?: string;
  role: RoleName;
  active: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresInMs: number;
  user: UserSummary;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  active: boolean;
}

export interface SlaPolicy {
  id: number;
  name: string;
  priority: TicketPriority;
  responseTimeMinutes: number;
  resolutionTimeMinutes: number;
  active: boolean;
}

export interface TicketSummary {
  id: number;
  ticketNumber: string;
  title: string;
  ticketType: TicketType;
  category: Category;
  priority: TicketPriority;
  status: TicketStatus;
  createdBy: UserSummary;
  assignedTo?: UserSummary | null;
  slaDeadline?: string;
  slaBreached: boolean;
  approvalStatus?: ApprovalStatus | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
}

export interface TicketComment {
  id: number;
  body: string;
  internal: boolean;
  author: UserSummary;
  createdAt: string;
}

export interface TicketAttachment {
  id: number;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  uploadedBy: UserSummary;
  createdAt: string;
}

export interface TicketActivity {
  id: number;
  action: string;
  fieldName?: string;
  oldValue?: string;
  newValue?: string;
  details?: string;
  actor: UserSummary;
  createdAt: string;
}

export interface ChangeApproval {
  id: number;
  decision: ApprovalStatus;
  comments?: string;
  approver: UserSummary;
  decidedAt: string;
}

export interface TicketDetail extends TicketSummary {
  description: string;
  contactType: TicketContactType;
  impact: TicketImpact;
  urgency: TicketUrgency;
  subcategory?: string | null;
  service?: string | null;
  serviceOffering?: string | null;
  assignmentGroup?: string | null;
  allowedTransitions: TicketStatus[];
  slaPolicy?: SlaPolicy | null;
  firstResponseAt?: string | null;
  slaResponseDeadline?: string | null;
  closedAt?: string | null;
  catalogItem?: string | null;
  rootCause?: string | null;
  workaround?: string | null;
  permanentSolution?: string | null;
  implementationPlan?: string | null;
  riskAssessment?: string | null;
  scheduledStart?: string | null;
  scheduledEnd?: string | null;
  implementationOutcome?: string | null;
  comments: TicketComment[];
  attachments: TicketAttachment[];
  activityLogs: TicketActivity[];
  approvals: ChangeApproval[];
  linkedIncidents: TicketSummary[];
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface NameCount {
  name: string;
  count: number;
}

export interface MonthlyTrend {
  month: string;
  created: number;
  resolved: number;
}

export interface EmployeeWorkload {
  employeeId: number;
  fullName: string;
  email: string;
  department?: string;
  assignedActive: number;
  inProgress: number;
  resolvedTotal: number;
  slaBreached: number;
  slaComplianceRate: number;
}

export interface AdminDashboardData {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  slaBreaches: number;
  criticalIncidents: number;
  employeeWorkloads: EmployeeWorkload[];
  distributionByType: NameCount[];
  distributionByPriority: NameCount[];
  monthlyTrends: MonthlyTrend[];
  recentTickets: TicketSummary[];
}

export interface EmployeeDashboardData {
  myAssignedTickets: number;
  unassignedQueueCount: number;
  pendingTickets: number;
  highPriorityTickets: number;
  overdueTickets: number;
  resolvedTickets: number;
  slaComplianceRate: number;
  myTicketsByStatus: NameCount[];
  recentAssignedTickets: TicketSummary[];
}

export interface UserDashboardData {
  myTotalTickets: number;
  openTickets: number;
  resolvedTickets: number;
  ticketsByStatus: NameCount[];
  recentTickets: TicketSummary[];
}

export interface TicketReport {
  totalTickets: number;
  byStatus: Record<string, number>;
  byType: Record<string, number>;
  byPriority: Record<string, number>;
  byCategory: Record<string, number>;
  monthlyTrends: MonthlyTrend[];
}

export interface SlaReport {
  totalEvaluated: number;
  withinSla: number;
  breached: number;
  overallComplianceRate: number;
  byPriority: Array<{
    priority: string;
    total: number;
    breached: number;
    complianceRate: number;
    avgResolutionHours: number;
  }>;
}

export interface AuditLog {
  id: number;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  ticketId?: number | null;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}
