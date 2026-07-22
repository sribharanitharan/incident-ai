export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'RESPONDER' | 'VIEWER';
  avatarUrl?: string;
  createdAt: string;
}

export type IncidentSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type IncidentStatus = 'OPEN' | 'INVESTIGATING' | 'IDENTIFIED' | 'MONITORING' | 'RESOLVED' | 'CLOSED';

export interface Team {
  id: string;
  name: string;
  description?: string;
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  reporter: User;
  assignee?: User;
  team?: Team;
  tags?: string[];
  affectedServices?: string[];
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  commentCount: number;
}

export interface Comment {
  id: string;
  incidentId: string;
  author: User;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Postmortem {
  id: string;
  incidentId: string;
  rootCause?: string;
  timeline?: string;
  impact?: string;
  mitigationSteps?: string;
  lessonsLearned?: string;
  actionItems?: string;
  aiGenerated: boolean;
  generatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  oldValue?: string;
  newValue?: string;
  user?: User;
  createdAt: string;
}

export interface DashboardMetrics {
  totalIncidents: number;
  openIncidents: number;
  resolvedIncidents: number;
  criticalIncidents: number;
  highIncidents: number;
  mediumIncidents: number;
  lowIncidents: number;
  bySeverity: Record<string, number>;
  byStatus: Record<string, number>;
  recentIncidents: Incident[];
  avgResolutionHours: number;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface WebSocketMessage {
  action: string;
  incident?: Incident;
  comment?: Comment;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: User;
}

export interface CreateIncidentDto {
  title: string;
  description: string;
  severity: string;
  teamId?: string;
  tags?: string[];
  affectedServices?: string[];
}

export interface UpdateIncidentDto {
  title?: string;
  description?: string;
  severity?: string;
  status?: string;
  assigneeId?: string;
  teamId?: string;
  tags?: string[];
  affectedServices?: string[];
}
