import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import {
  AlertTriangle, CheckCircle, Zap, TrendingUp, Clock, ArrowRight,
} from 'lucide-react';
import { incidentService } from '../services/incidentService';
import SeverityBadge from '../components/Incident/SeverityBadge';
import StatusBadge from '../components/Incident/StatusBadge';
import { formatDistanceToNow } from 'date-fns';
import { IncidentSeverity, IncidentStatus } from '../types';

const SEVERITY_COLORS: Record<string, string> = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#eab308',
  LOW: '#22c55e',
};

const STATUS_COLORS: Record<string, string> = {
  OPEN: '#3b82f6',
  INVESTIGATING: '#f59e0b',
  IDENTIFIED: '#8b5cf6',
  MONITORING: '#14b8a6',
  RESOLVED: '#10b981',
  CLOSED: '#64748b',
};

export default function DashboardPage() {
  const navigate = useNavigate();

  const { data: metrics, isLoading } = useQuery({
    queryKey: ['dashboard-metrics'],
    queryFn: () => incidentService.getDashboardMetrics(),
    refetchInterval: 60_000,
  });

  if (isLoading || !metrics) {
    return (
      <div className="page-container">
        <div className="spinner-container">
          <div className="spinner" />
        </div>
      </div>
    );
  }

  const severityData = Object.entries(metrics.bySeverity).map(([name, count]) => ({ name, count }));
  const statusData = Object.entries(metrics.byStatus)
    .filter(([, v]) => v > 0)
    .map(([name, count]) => ({ name, count }));

  const metricCards = [
    {
      label: 'Total Incidents',
      value: metrics.totalIncidents,
      icon: AlertTriangle,
      color: '#6366f1',
      bg: 'rgba(99,102,241,0.1)',
    },
    {
      label: 'Active Incidents',
      value: metrics.openIncidents,
      icon: Zap,
      color: '#ef4444',
      bg: 'rgba(239,68,68,0.1)',
    },
    {
      label: 'Resolved',
      value: metrics.resolvedIncidents,
      icon: CheckCircle,
      color: '#10b981',
      bg: 'rgba(16,185,129,0.1)',
    },
    {
      label: 'Critical',
      value: metrics.criticalIncidents,
      icon: TrendingUp,
      color: '#ef4444',
      bg: 'rgba(239,68,68,0.1)',
    },
    {
      label: 'Avg Resolution',
      value: `${metrics.avgResolutionHours}h`,
      icon: Clock,
      color: '#f59e0b',
      bg: 'rgba(245,158,11,0.1)',
    },
  ];

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Real-time incident operations overview</p>
        </div>
        <div className="live-badge">
          <span className="live-dot" />
          LIVE
        </div>
      </div>

      {/* Metrics */}
      <div className="metrics-grid">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="metric-card"
              style={{ '--metric-color': card.color, '--metric-bg': card.bg } as React.CSSProperties}
            >
              <div className="metric-icon">
                <Icon size={20} />
              </div>
              <div className="metric-value">{card.value}</div>
              <div className="metric-label">{card.label}</div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
        {/* Bar Chart */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Incidents by Severity</h3>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={severityData} barSize={36}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
              <Tooltip
                contentStyle={{ background: '#141928', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8 }}
                labelStyle={{ color: '#f1f5f9' }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {severityData.map((entry) => (
                  <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name] ?? '#6366f1'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Incidents by Status</h3>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={statusData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="count" paddingAngle={3}>
                {statusData.map((entry) => (
                  <Cell key={entry.name} fill={STATUS_COLORS[entry.name] ?? '#6366f1'} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#141928', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8 }}
                labelStyle={{ color: '#f1f5f9' }}
              />
              <Legend
                formatter={(value) => <span style={{ color: '#94a3b8', fontSize: 12 }}>{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Incidents */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Incidents</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/incidents')}>
            View All <ArrowRight size={14} />
          </button>
        </div>

        {metrics.recentIncidents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🎉</div>
            <h3>No incidents yet</h3>
            <p>Your systems are healthy! Create an incident to get started.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Incident</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Reporter</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {metrics.recentIncidents.map((incident) => (
                  <tr key={incident.id} onClick={() => navigate(`/incidents/${incident.id}`)} style={{ cursor: 'pointer' }}>
                    <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{incident.title}</td>
                    <td><SeverityBadge severity={incident.severity as IncidentSeverity} /></td>
                    <td><StatusBadge status={incident.status as IncidentStatus} /></td>
                    <td>{incident.reporter?.name ?? '—'}</td>
                    <td>{formatDistanceToNow(new Date(incident.createdAt), { addSuffix: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
