import api from './api';
import {
  Comment,
  CreateIncidentDto,
  DashboardMetrics,
  Incident,
  PageResponse,
  Postmortem,
  Team,
  UpdateIncidentDto,
  AuditLog,
} from '../types';

export const incidentService = {
  // Incidents
  async getIncidents(params?: {
    status?: string;
    severity?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<Incident>> {
    const { data } = await api.get<PageResponse<Incident>>('/incidents', { params });
    return data;
  },

  async getIncident(id: string): Promise<Incident> {
    const { data } = await api.get<Incident>(`/incidents/${id}`);
    return data;
  },

  async createIncident(dto: CreateIncidentDto): Promise<Incident> {
    const { data } = await api.post<Incident>('/incidents', dto);
    return data;
  },

  async updateIncident(id: string, dto: UpdateIncidentDto): Promise<Incident> {
    const { data } = await api.put<Incident>(`/incidents/${id}`, dto);
    return data;
  },

  async deleteIncident(id: string): Promise<void> {
    await api.delete(`/incidents/${id}`);
  },

  async assignIncident(id: string, assigneeId: string): Promise<Incident> {
    const { data } = await api.post<Incident>(`/incidents/${id}/assign`, { assigneeId });
    return data;
  },

  // Comments
  async getComments(incidentId: string): Promise<Comment[]> {
    const { data } = await api.get<Comment[]>(`/incidents/${incidentId}/comments`);
    return data;
  },

  async addComment(incidentId: string, content: string): Promise<Comment> {
    const { data } = await api.post<Comment>(`/incidents/${incidentId}/comments`, { content });
    return data;
  },

  // Timeline
  async getTimeline(incidentId: string): Promise<AuditLog[]> {
    const { data } = await api.get<AuditLog[]>(`/incidents/${incidentId}/timeline`);
    return data;
  },

  // AI
  async generatePostmortem(incidentId: string): Promise<Postmortem> {
    const { data } = await api.post<Postmortem>(`/incidents/${incidentId}/postmortem/generate`);
    return data;
  },

  async getRootCause(incidentId: string): Promise<string> {
    const { data } = await api.post<{ analysis: string }>(`/incidents/${incidentId}/root-cause`);
    return data.analysis;
  },

  async getMitigation(incidentId: string): Promise<string> {
    const { data } = await api.post<{ plan: string }>(`/incidents/${incidentId}/mitigation`);
    return data.plan;
  },

  // Dashboard
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const { data } = await api.get<DashboardMetrics>('/dashboard/metrics');
    return data;
  },

  // Teams
  async getTeams(): Promise<Team[]> {
    const { data } = await api.get<Team[]>('/teams');
    return data;
  },
};
