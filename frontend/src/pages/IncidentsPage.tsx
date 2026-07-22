import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Filter } from 'lucide-react';
import { incidentService } from '../services/incidentService';
import SeverityBadge from '../components/Incident/SeverityBadge';
import StatusBadge from '../components/Incident/StatusBadge';
import { IncidentSeverity, IncidentStatus } from '../types';
import { formatDistanceToNow } from 'date-fns';

const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const STATUSES = ['OPEN', 'INVESTIGATING', 'IDENTIFIED', 'MONITORING', 'RESOLVED', 'CLOSED'];

export default function IncidentsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ['incidents', { search, severity, status, page }],
    queryFn: () => incidentService.getIncidents({ search, severity, status, page, size: 20 }),
  });

  const SEVERITY_LEFT_BORDER: Record<string, string> = {
    CRITICAL: '#ef4444',
    HIGH: '#f97316',
    MEDIUM: '#eab308',
    LOW: '#22c55e',
  };

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Incidents</h1>
          <p className="page-subtitle">
            {data ? `${data.totalElements} total incidents` : 'Loading...'}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/incidents/new')}>
          <Plus size={16} /> New Incident
        </button>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search className="search-icon" />
          <input
            className="form-input search-input"
            placeholder="Search incidents..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          />
        </div>

        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 130 }}
          value={severity}
          onChange={(e) => { setSeverity(e.target.value); setPage(0); }}
        >
          <option value="">All Severities</option>
          {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 140 }}
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(0); }}
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        {(search || severity || status) && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => { setSearch(''); setSeverity(''); setStatus(''); setPage(0); }}
          >
            Clear
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="spinner-container"><div className="spinner" /></div>
      ) : !data?.content.length ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <h3>No incidents found</h3>
          <p>Try adjusting your filters or create a new incident.</p>
          <button className="btn btn-primary" onClick={() => navigate('/incidents/new')}>
            <Plus size={16} /> Create First Incident
          </button>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {data.content.map((incident) => (
              <div
                key={incident.id}
                className="incident-card"
                onClick={() => navigate(`/incidents/${incident.id}`)}
                style={{ '--severity-color': SEVERITY_LEFT_BORDER[incident.severity] } as React.CSSProperties}
              >
                <div className="incident-card-header">
                  <div>
                    <div className="incident-title">{incident.title}</div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2, display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {incident.description}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                    <SeverityBadge severity={incident.severity as IncidentSeverity} />
                    <StatusBadge status={incident.status as IncidentStatus} />
                  </div>
                </div>

                <div className="incident-meta">
                  {incident.assignee && (
                    <div className="incident-meta-item">
                      <div className="avatar" style={{ width: 20, height: 20, fontSize: '0.6rem' }}>
                        {incident.assignee.name[0]}
                      </div>
                      {incident.assignee.name}
                    </div>
                  )}
                  {incident.team && (
                    <div className="incident-meta-item">
                      🏷️ {incident.team.name}
                    </div>
                  )}
                  <div className="incident-meta-item">
                    💬 {incident.commentCount}
                  </div>
                  <div className="incident-meta-item">
                    🕐 {formatDistanceToNow(new Date(incident.createdAt), { addSuffix: true })}
                  </div>
                  {incident.affectedServices?.slice(0, 2).map((svc) => (
                    <span key={svc} className="tag">{svc}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {data.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
              <button
                className="btn btn-secondary btn-sm"
                disabled={data.first}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span style={{ padding: '0.375rem 0.75rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                Page {data.number + 1} of {data.totalPages}
              </span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={data.last}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
