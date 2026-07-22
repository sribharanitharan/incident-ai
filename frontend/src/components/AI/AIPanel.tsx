import { useState } from 'react';
import { Brain, Loader2, RefreshCw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { incidentService } from '../../services/incidentService';
import toast from 'react-hot-toast';

interface Props {
  incidentId: string;
  type: 'root-cause' | 'mitigation';
  label: string;
}

export default function AIPanel({ incidentId, type, label }: Props) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const result = type === 'root-cause'
        ? await incidentService.getRootCause(incidentId)
        : await incidentService.getMitigation(incidentId);
      setContent(result);
    } catch {
      toast.error('AI generation failed. Check your API key configuration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ai-panel">
      <div className="ai-panel-header">
        <div className="ai-icon">
          <Brain size={18} color="white" />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>{label}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Powered by Spring AI</div>
        </div>
        {!loading && (
          <button className="btn btn-ai btn-sm" onClick={generate}>
            {content ? <RefreshCw size={14} /> : <Brain size={14} />}
            {content ? 'Regenerate' : 'Generate'}
          </button>
        )}
      </div>

      {loading && (
        <div className="ai-generating">
          <div className="ai-spinner" />
          AI is analyzing the incident...
        </div>
      )}

      {!loading && !content && (
        <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '1.5rem 0' }}>
          Click Generate to get AI-powered {label.toLowerCase()}
        </div>
      )}

      {!loading && content && (
        <div className="ai-content">
          <ReactMarkdown>{content}</ReactMarkdown>
        </div>
      )}
    </div>
  );
}
