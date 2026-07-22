import { IncidentSeverity } from '../../types';

const SEVERITY_MAP: Record<IncidentSeverity, string> = {
  CRITICAL: 'badge badge-critical',
  HIGH: 'badge badge-high',
  MEDIUM: 'badge badge-medium',
  LOW: 'badge badge-low',
};

const DOTS: Record<IncidentSeverity, string> = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#eab308',
  LOW: '#22c55e',
};

interface Props {
  severity: IncidentSeverity;
}

export default function SeverityBadge({ severity }: Props) {
  return (
    <span className={SEVERITY_MAP[severity] ?? 'badge'}>
      <span style={{
        width: 7,
        height: 7,
        borderRadius: '50%',
        background: DOTS[severity],
        display: 'inline-block',
        flexShrink: 0,
      }} />
      {severity}
    </span>
  );
}
