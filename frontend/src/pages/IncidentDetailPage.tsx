import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Send, Clock, FileText, Brain, Edit2, CheckCircle } from 'lucide-react';
import { incidentService } from '../services/incidentService';
import { useIncidentWebSocket } from '../hooks/useWebSocket';
import SeverityBadge from '../components/Incident/SeverityBadge';
import StatusBadge from '../components/Incident/StatusBadge';
import AIPanel from '../components/AI/AIPanel';
import { IncidentSeverity, IncidentStatus, WebSocketMessage, Comment } from '../types';
import { formatDistanceToNow, format } from 'date-fns';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/authStore';

const STATUSES = ['OPEN', 'INVESTIGATING', 'IDENTIFIED', 'MONITORING', 'RESOLVED', 'CLOSED'];

export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [comment, setComment] = useState('');
  const [liveComments, setLiveComments] = useState<Comment[]>([]);
  const [statusEditing, setStatusEditing] = useState(false);
  const commentEndRef = useRef<HTMLDivElement>(null);

  const { data: incident, isLoading } = useQuery({
    queryKey: ['incident', id],
    queryFn: () => incidentService.getIncident(id!),
    enabled: !!id,
  });

  const { data: comments = [] } = useQuery({
    queryKey: ['comments', id],
    queryFn: () => incidentService.getComments(id!),
    enabled: !!id,
  });

  const { data: timeline = [] } = useQuery({
    queryKey: ['timeline', id],
    queryFn: () => incidentService.getTimeline(id!),
    enabled: !!id,
  });

  // WebSocket live updates
  useIncidentWebSocket(id!, (msg: WebSocketMessage) => {
    if (msg.action === 'NEW_COMMENT' && msg.comment) {
      setLiveComments((prev) => {
        if (prev.find((c) => c.id === msg.comment!.id)) return prev;
        return [...prev, msg.comment!];
      });
      setTimeout(() => commentEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
    if (msg.action === 'UPDATED') {
      queryClient.invalidateQueries({ queryKey: ['incident', id] });
    }
  });

  const commentMutation = useMutation({
    mutationFn: () => incidentService.addComment(id!, comment),
    onSuccess: (newComment) => {
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['comments', id] });
      toast.success('Comment added');
    },
    onError: () => toast.error('Failed to add comment'),
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => incidentService.updateIncident(id!, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incident', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
      setStatusEditing(false);
      toast.success('Status updated');
    },
    onError: () => toast.error('Failed to update status'),
  });

  const allComments = [...comments, ...liveComments.filter(
    (lc) => !comments.find((c) => c.id === lc.id)
  )].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  if (isLoading || !incident) {
    return <div className="spinner-container"><div className="spinner" /></div>;
  }

  return (
    <div className="page-container fade-in">
      <div style={{ marginBottom: '1rem' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/incidents')}>
          <ArrowLeft size={15} /> Incidents
        </button>
      </div>

      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.5rem' }}>{incident.title}</h1>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <SeverityBadge severity={incident.severity as IncidentSeverity} />
              {statusEditing ? (
                <select
                  className="form-select"
                  style={{ height: 28, padding: '0 0.5rem', fontSize: '0.8rem', width: 'auto' }}
                  defaultValue={incident.status}
                  onChange={(e) => statusMutation.mutate(e.target.value)}
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              ) : (
                <>
                  <StatusBadge status={incident.status as IncidentStatus} />
                  {(user?.role === 'ADMIN' || user?.role === 'RESPONDER') && (
                    <button className="btn btn-ghost btn-sm" style={{ padding: '0.2rem 0.5rem' }} onClick={() => setStatusEditing(true)}>
                      <Edit2 size={12} />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-ai btn-sm" onClick={() => navigate(`/incidents/${id}/postmortem`)}>
              <FileText size={14} /> View Postmortem
            </button>
          </div>
        </div>

        {/* Meta */}
        <div style={{ display: 'flex', gap: '2rem', marginTop: '1rem', flexWrap: 'wrap' }}>
          {[
            { label: 'Reporter', value: incident.reporter?.name },
            { label: 'Assignee', value: incident.assignee?.name ?? 'Unassigned' },
            { label: 'Team', value: incident.team?.name ?? 'None' },
            { label: 'Created', value: formatDistanceToNow(new Date(incident.createdAt), { addSuffix: true }) },
            { label: 'Updated', value: formatDistanceToNow(new Date(incident.updatedAt), { addSuffix: true }) },
          ].map(({ label, value }) => (
            <div key={label}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>{label}</div>
              <div style={{ fontSize: '0.875rem', fontWeight: 500 }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Tags & Services */}
        {(incident.tags?.length || incident.affectedServices?.length) && (
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.875rem', flexWrap: 'wrap' }}>
            {incident.tags?.map((tag) => <span key={tag} className="tag">#{tag}</span>)}
            {incident.affectedServices?.map((svc) => (
              <span key={svc} className="tag" style={{ background: 'rgba(239,68,68,0.08)', borderColor: 'rgba(239,68,68,0.2)', color: '#f87171' }}>⚡ {svc}</span>
            ))}
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1.25rem', alignItems: 'start' }}>
        {/* Main Content */}
        <div>
          {/* Description */}
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div className="card-header">
              <h3 className="card-title">Description</h3>
            </div>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.8, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
              {incident.description}
            </p>
          </div>

          {/* AI Root Cause & Mitigation */}
          <div style={{ marginBottom: '1.25rem' }}>
            <AIPanel incidentId={id!} type="root-cause" label="Root Cause Analysis" />
          </div>
          <div style={{ marginBottom: '1.25rem' }}>
            <AIPanel incidentId={id!} type="mitigation" label="Mitigation Plan" />
          </div>

          {/* Comments */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                Comments
                {allComments.length > 0 && (
                  <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>({allComments.length})</span>
                )}
              </h3>
              <div className="live-badge">
                <span className="live-dot" />
                Live
              </div>
            </div>

            {allComments.length === 0 && (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                No comments yet. Be the first to comment.
              </div>
            )}

            {allComments.map((c) => (
              <div key={c.id} className="comment slide-in">
                <div className="avatar" style={{ width: 34, height: 34, fontSize: '0.75rem', flexShrink: 0 }}>
                  {c.author.name[0]}
                </div>
                <div className="comment-body">
                  <div className="comment-header">
                    <span className="comment-author">{c.author.name}</span>
                    <span className="badge" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', background: 'rgba(99,102,241,0.1)', color: 'var(--brand-light)' }}>
                      {c.author.role}
                    </span>
                    <span className="comment-time">{formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</span>
                  </div>
                  <div className="comment-content">{c.content}</div>
                </div>
              </div>
            ))}
            <div ref={commentEndRef} />

            {(user?.role === 'ADMIN' || user?.role === 'RESPONDER') && (
              <form
                onSubmit={(e) => { e.preventDefault(); if (comment.trim()) commentMutation.mutate(); }}
                style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem' }}
              >
                <input
                  className="form-input"
                  placeholder="Write a comment..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={!comment.trim() || commentMutation.isPending}>
                  <Send size={14} />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Timeline Sidebar */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={16} /> Timeline
            </h3>
          </div>

          {timeline.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: '1rem' }}>
              No audit events yet
            </div>
          ) : (
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: 9, top: 0, bottom: 0, width: 2, background: 'var(--border)' }} />
              {timeline.map((log) => (
                <div key={log.id} style={{ display: 'flex', gap: '0.875rem', marginBottom: '1rem', position: 'relative' }}>
                  <div style={{
                    width: 20, height: 20, borderRadius: '50%',
                    background: 'var(--brand)',
                    flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.6rem', zIndex: 1,
                  }}>
                    <CheckCircle size={11} color="white" />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)' }}>{log.action}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {log.user?.name ?? 'System'} · {format(new Date(log.createdAt), 'MMM d, HH:mm')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
