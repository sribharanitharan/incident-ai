import { IncidentStatus } from '../../types';

const STATUS_MAP: Record<IncidentStatus, string> = {
  OPEN: 'badge badge-open',
  INVESTIGATING: 'badge badge-investigating',
  IDENTIFIED: 'badge badge-identified',
  MONITORING: 'badge badge-monitoring',
  RESOLVED: 'badge badge-resolved',
  CLOSED: 'badge badge-closed',
};

interface Props {
  status: IncidentStatus;
}

export default function StatusBadge({ status }: Props) {
  return <span className={STATUS_MAP[status] ?? 'badge'}>{status}</span>;
}
