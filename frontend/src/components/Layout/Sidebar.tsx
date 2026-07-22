import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, AlertTriangle, Plus, Users, Settings, LogOut, Zap,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useIncidentStore } from '../../store/incidentStore';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/incidents', icon: AlertTriangle, label: 'Incidents' },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const liveUpdates = useIncidentStore((s) => s.liveUpdates);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">⚡</div>
        <span className="logo-text">IncidentAI</span>
      </div>

      <nav className="sidebar-nav">
        <span className="nav-section-label">Navigation</span>

        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <Icon className="nav-icon" />
            {label}
          </NavLink>
        ))}

        <button
          className="nav-item"
          onClick={() => navigate('/incidents/new')}
          style={{ cursor: 'pointer' }}
        >
          <Plus className="nav-icon" />
          New Incident
        </button>

        {liveUpdates.length > 0 && (
          <>
            <span className="nav-section-label" style={{ marginTop: '1rem' }}>
              Live Feed
              <span style={{ marginLeft: '0.5rem' }} className="live-badge">
                <span className="live-dot" />
                {liveUpdates.length}
              </span>
            </span>

            {liveUpdates.slice(0, 3).map((update, i) => (
              <div key={i} className="nav-item" style={{ fontSize: '0.78rem', gap: '0.5rem' }}>
                <Zap size={14} style={{ color: '#f59e0b', flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {update.action}: {update.incident?.title?.slice(0, 25) ?? 'incident'}
                </span>
              </div>
            ))}
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="avatar">{initials}</div>
          <div className="user-details">
            <div className="user-name">{user?.name ?? 'User'}</div>
            <div className="user-role">{user?.role ?? 'VIEWER'}</div>
          </div>
        </div>

        <button
          className="nav-item"
          onClick={handleLogout}
          style={{ marginTop: '0.5rem', color: '#ef4444' }}
        >
          <LogOut className="nav-icon" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
