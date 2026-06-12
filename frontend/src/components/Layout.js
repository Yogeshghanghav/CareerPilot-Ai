import { useRouter } from 'next/router';
import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '../services/auth';

const NAV = [
  { href: '/dashboard', icon: '⊞', label: 'Dashboard' },
  { href: '/applications', icon: '📋', label: 'Applications' },
  { href: '/resume', icon: '📄', label: 'Resume' },
  { href: '/ai-analyzer', icon: '', label: 'AI Analyzer' },
  { href: '/analytics', icon: '📊', label: 'Analytics' },
];

export default function Layout({ children, title = '' }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = user?.name
    ? user.name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  return (
    <div className="layout">
      {}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99 }}
        />
      )}

      {}
      <aside className={`layout-sidebar${mobileOpen ? ' open' : ''}`}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-inner">
            <div className="sidebar-logo-icon">🚀</div>
            <div>
              <div className="sidebar-logo-text">CareerPilot</div>
              <div className="sidebar-logo-sub">AI Job Tracker</div>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Menu</div>
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-link${router.pathname.startsWith(item.href) ? ' active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              {item.label}
            </Link>
          ))}

          <div className="sidebar-section-label" style={{ marginTop: 16 }}>Account</div>
          <Link
            href="/profile"
            className={`sidebar-link${router.pathname === '/profile' ? ' active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <span className="sidebar-link-icon">👤</span>
            Profile
          </Link>
          <button className="sidebar-link" onClick={logout} style={{ width: '100%', textAlign: 'left' }}>
            <span className="sidebar-link-icon">↩</span>
            Sign Out
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{initials}</div>
            <div style={{ overflow: 'hidden' }}>
              <div className="sidebar-user-name">{user?.name || 'User'}</div>
              <div className="sidebar-user-email">{user?.email || ''}</div>
            </div>
          </div>
        </div>
      </aside>

      {}
      <div className="layout-main">
        {}
        <header className="layout-header">
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => setMobileOpen(!mobileOpen)}
            style={{ display: 'none' }}
            id="mobile-menu-btn"
          >
            ☰
          </button>
          <div style={{ flex: 1 }}>
            {title && (
              <h1 style={{ fontSize: 17, fontWeight: 600, color: 'var(--gray-800)' }}>{title}</h1>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="sidebar-avatar" style={{ width: 32, height: 32 }}>{initials}</div>
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--gray-700)' }}>
              {user?.name?.split(' ')[0] || 'User'}
            </span>
          </div>
        </header>

        {}
        <main className="layout-content">{children}</main>
      </div>

      <style>{`
        @media (max-width: 900px) {
          #mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </div>
  );
}
