import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Brain, FileText, RefreshCw, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { incidentService } from '../services/incidentService';
import { Postmortem } from '../types';
import { formatDistanceToNow, format } from 'date-fns';
import toast from 'react-hot-toast';
import SeverityBadge from '../components/Incident/SeverityBadge';
import StatusBadge from '../components/Incident/StatusBadge';
import { IncidentSeverity, IncidentStatus } from '../types';

interface PostmortemSection {
  key: keyof Omit<Postmortem, 'id' | 'incidentId' | 'aiGenerated' | 'generatedAt' | 'createdAt' | 'updatedAt'>;
  label: string;
  icon: string;
}

const SECTIONS: PostmortemSection[] = [
  { key: 'rootCause', label: 'Root Cause', icon: '🔍' },
  { key: 'timeline', label: 'Incident Timeline', icon: '📅' },
  { key: 'impact', label: 'Impact Assessment', icon: '📊' },
  { key: 'mitigationSteps', label: 'Mitigation Steps', icon: '🛠️' },
  { key: 'lessonsLearned', label: 'Lessons Learned', icon: '💡' },
  { key: 'actionItems', label: 'Action Items', icon: '✅' },
];

export default function PostmortemPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);
  const [postmortem, setPostmortem] = useState<Postmortem | null>(null);
  const [activeSection, setActiveSection] = useState<string>('rootCause');

  const { data: incident, isLoading: incidentLoading } = useQuery({
    queryKey: ['incident', id],
    queryFn: () => incidentService.getIncident(id!),
    enabled: !!id,
  });

  const generateMutation = useMutation({
    mutationFn: () => incidentService.generatePostmortem(id!),
    onMutate: () => setGenerating(true),
    onSuccess: (data) => {
      setPostmortem(data);
      setGenerating(false);
      toast.success('Postmortem generated successfully!');
      queryClient.invalidateQueries({ queryKey: ['incident', id] });
    },
    onError: () => {
      setGenerating(false);
      toast.error('AI generation failed. Check your API key configuration.');
    },
  });

  if (incidentLoading || !incident) {
    return (
      <div className="spinner-container">
        <div className="spinner" />
      </div>
    );
  }

  const activeContent = postmortem?.[activeSection as keyof Postmortem] as string | undefined;

  return (
    <div className="page-container fade-in">
      {/* Nav */}
      <div style={{ marginBottom: '1rem' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/incidents/${id}`)}>
          <ArrowLeft size={15} /> Back to Incident
        </button>
      </div>

      {/* Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(79,70,229,0.12), rgba(124,58,237,0.06))',
          border: '1px solid rgba(99,102,241,0.2)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          marginBottom: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div className="ai-icon">
                <FileText size={18} color="white" />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--brand-light)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  AI-Generated Postmortem
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Powered by Spring AI + OpenAI</div>
              </div>
            </div>

            <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.75rem' }}>
              {incident.title}
            </h1>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <SeverityBadge severity={incident.severity as IncidentSeverity} />
              <StatusBadge status={incident.status as IncidentStatus} />
              <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                · Created {formatDistanceToNow(new Date(incident.createdAt), { addSuffix: true })}
              </span>
              {incident.resolvedAt && (
                <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                  · Resolved {formatDistanceToNow(new Date(incident.resolvedAt), { addSuffix: true })}
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexShrink: 0 }}>
            {postmortem && (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => generateMutation.mutate()}
                disabled={generating}
              >
                <RefreshCw size={14} />
                Regenerate
              </button>
            )}
            <button
              className="btn btn-ai"
              onClick={() => generateMutation.mutate()}
              disabled={generating}
              style={{ minWidth: 180 }}
            >
              {generating ? (
                <>
                  <div className="ai-spinner" style={{ width: 16, height: 16 }} />
                  AI is analyzing...
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  {postmortem ? 'Regenerate with AI' : 'Generate with AI'}
                </>
              )}
            </button>
          </div>
        </div>

        {postmortem?.generatedAt && (
          <div
            style={{
              marginTop: '1rem',
              padding: '0.625rem 1rem',
              background: 'rgba(16,185,129,0.08)',
              border: '1px solid rgba(16,185,129,0.2)',
              borderRadius: 'var(--radius)',
              fontSize: '0.8rem',
              color: '#10b981',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            ✅ Postmortem generated on {format(new Date(postmortem.generatedAt), 'MMM d, yyyy HH:mm')}
          </div>
        )}
      </div>

      {/* Generating state */}
      {generating && (
        <div
          className="card"
          style={{
            textAlign: 'center',
            padding: '4rem 2rem',
          }}
        >
          <div style={{ marginBottom: '1.5rem' }}>
            <div
              style={{
                width: 72,
                height: 72,
                background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto',
                boxShadow: '0 0 40px rgba(99,102,241,0.4)',
                animation: 'pulse 2s ease-in-out infinite',
              }}
            >
              <Brain size={30} color="white" />
            </div>
          </div>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>AI is Analyzing the Incident...</h3>
          <p style={{ color: 'var(--text-muted)', maxWidth: 400, margin: '0 auto' }}>
            Generating root cause analysis, timeline reconstruction, mitigation steps, and action items.
            This may take 10–20 seconds.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.375rem', marginTop: '1.5rem' }}>
            {SECTIONS.map((_, i) => (
              <div
                key={i}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: 'var(--brand)',
                  animation: `pulse 1.4s ease-in-out ${i * 0.2}s infinite`,
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty state — not yet generated */}
      {!generating && !postmortem && (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">🤖</div>
            <h3>No Postmortem Generated Yet</h3>
            <p>
              Click "Generate with AI" to automatically create a comprehensive postmortem report including
              root cause analysis, timeline, impact assessment, and action items.
            </p>
            <button
              className="btn btn-ai btn-lg"
              onClick={() => generateMutation.mutate()}
            >
              <Sparkles size={18} />
              Generate AI Postmortem
            </button>
          </div>
        </div>
      )}

      {/* Postmortem content */}
      {!generating && postmortem && (
        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '1.25rem', alignItems: 'start' }}>
          {/* Section Navigation */}
          <div className="card" style={{ padding: '0.75rem', position: 'sticky', top: '1rem' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', padding: '0.5rem 0.75rem', marginBottom: '0.25rem' }}>
              Sections
            </div>
            {SECTIONS.map(({ key, label, icon }) => (
              <button
                key={key}
                onClick={() => setActiveSection(key)}
                className={`nav-item ${activeSection === key ? 'active' : ''}`}
                style={{ width: '100%', textAlign: 'left', gap: '0.625rem', fontSize: '0.82rem' }}
              >
                <span>{icon}</span>
                {label}
                {postmortem[key as keyof Postmortem] && (
                  <span style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%', background: '#10b981', flexShrink: 0 }} />
                )}
              </button>
            ))}
          </div>

          {/* Section Content */}
          <div className="fade-in" key={activeSection}>
            <div className="card" style={{ minHeight: 400 }}>
              <div className="card-header" style={{ marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                  {SECTIONS.find((s) => s.key === activeSection)?.icon}
                  {SECTIONS.find((s) => s.key === activeSection)?.label}
                </h2>
                {postmortem.aiGenerated && (
                  <span className="badge" style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--brand-light)', borderColor: 'rgba(99,102,241,0.2)' }}>
                    <Brain size={11} /> AI Generated
                  </span>
                )}
              </div>

              {activeContent ? (
                <div
                  className="ai-content"
                  style={{
                    background: 'rgba(255,255,255,0.02)',
                    borderRadius: 'var(--radius)',
                    padding: '1.25rem',
                    border: '1px solid var(--border)',
                  }}
                >
                  <ReactMarkdown>{activeContent}</ReactMarkdown>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                  No content for this section yet.
                </div>
              )}
            </div>

            {/* Section Navigation Buttons */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem' }}>
              {(() => {
                const currentIdx = SECTIONS.findIndex((s) => s.key === activeSection);
                const prev = SECTIONS[currentIdx - 1];
                const next = SECTIONS[currentIdx + 1];
                return (
                  <>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => prev && setActiveSection(prev.key)}
                      disabled={!prev}
                    >
                      ← {prev?.label ?? ''}
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => next && setActiveSection(next.key)}
                      disabled={!next}
                    >
                      {next?.label ?? ''} →
                    </button>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Incident context panel at bottom */}
      {!generating && postmortem && (
        <div className="card" style={{ marginTop: '1.25rem' }}>
          <div className="card-header">
            <h3 className="card-title">Incident Context</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Description</div>
              <p style={{ fontSize: '0.875rem' }}>{incident.description}</p>
            </div>
            {incident.affectedServices?.length && (
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Affected Services</div>
                <div className="tags">
                  {incident.affectedServices.map((s) => <span key={s} className="tag">{s}</span>)}
                </div>
              </div>
            )}
            {incident.tags?.length && (
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Tags</div>
                <div className="tags">
                  {incident.tags.map((t) => <span key={t} className="tag">#{t}</span>)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
