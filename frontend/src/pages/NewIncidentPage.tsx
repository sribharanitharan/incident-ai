import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { incidentService } from '../services/incidentService';
import toast from 'react-hot-toast';

const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export default function NewIncidentPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: teams = [] } = useQuery({
    queryKey: ['teams'],
    queryFn: () => incidentService.getTeams(),
  });

  const [form, setForm] = useState({
    title: '',
    description: '',
    severity: 'MEDIUM',
    teamId: '',
    tagsStr: '',
    servicesStr: '',
  });

  const { mutate, isPending } = useMutation({
    mutationFn: () =>
      incidentService.createIncident({
        title: form.title,
        description: form.description,
        severity: form.severity,
        teamId: form.teamId || undefined,
        tags: form.tagsStr.split(',').map((t) => t.trim()).filter(Boolean),
        affectedServices: form.servicesStr.split(',').map((s) => s.trim()).filter(Boolean),
      }),
    onSuccess: (incident) => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
      toast.success('Incident created successfully!');
      navigate(`/incidents/${incident.id}`);
    },
    onError: () => toast.error('Failed to create incident'),
  });

  return (
    <div className="page-container fade-in" style={{ maxWidth: 720 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>
          <ArrowLeft size={15} /> Back
        </button>
      </div>

      <div className="page-header" style={{ padding: 0, marginBottom: '1.5rem' }}>
        <div>
          <h1 className="page-title">New Incident</h1>
          <p className="page-subtitle">Report a new incident for tracking and resolution</p>
        </div>
      </div>

      <div className="card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutate();
          }}
        >
          <div className="form-group">
            <label className="form-label">Incident Title *</label>
            <input
              className="form-input"
              placeholder="Brief description of the incident"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea
              className="form-textarea"
              placeholder="Detailed description of what's happening, symptoms observed, steps to reproduce..."
              style={{ minHeight: 140 }}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Severity *</label>
              <select
                className="form-select"
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
              >
                {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Team</label>
              <select
                className="form-select"
                value={form.teamId}
                onChange={(e) => setForm({ ...form, teamId: e.target.value })}
              >
                <option value="">No Team</option>
                {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Affected Services <span style={{ color: 'var(--text-muted)' }}>(comma-separated)</span></label>
            <input
              className="form-input"
              placeholder="auth-service, payment-api, user-dashboard"
              value={form.servicesStr}
              onChange={(e) => setForm({ ...form, servicesStr: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Tags <span style={{ color: 'var(--text-muted)' }}>(comma-separated)</span></label>
            <input
              className="form-input"
              placeholder="database, performance, production"
              value={form.tagsStr}
              onChange={(e) => setForm({ ...form, tagsStr: e.target.value })}
            />
          </div>

          <hr className="divider" />

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isPending}>
              {isPending ? 'Creating...' : '🚨 Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
