import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import ProtectedRoute from '../components/ProtectedRoute';
import StatusBadge from '../components/StatusBadge';
import ApplicationForm from '../components/ApplicationForm';
import { appsApi } from '../services/api';
import { useAuth } from '../services/auth';
import Link from 'next/link';

const STAT_CONFIG = [
  { key: 'total', label: 'Total Applications', icon: '', color: '#3b82f6' },
  { key: 'applied', label: 'Applied', icon: '', color: '#6366f1' },
  { key: 'interview', label: 'Interviews', icon: '', color: '#f59e0b' },
  { key: 'selected', label: 'Offers Received', icon: '', color: '#10b981' },
  { key: 'rejected', label: 'Rejected', icon: '', color: '#ef4444' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ total: 0, applied: 0, interview: 0, selected: 0, rejected: 0 });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    try {
      const data = await appsApi.list();
      setStats(data.stats);
      setRecent(data.applications.slice(0, 5));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <ProtectedRoute>
      <Layout title="Dashboard">
        {showForm && (
          <ApplicationForm
            onClose={() => setShowForm(false)}
            onSaved={() => { setShowForm(false); load(); }}
          />
        )}

        {}
        <div style={{
          background: 'linear-gradient(135deg, var(--brand-700), var(--brand-500))',
          borderRadius: 'var(--radius-lg)',
          padding: '28px 32px',
          marginBottom: 28,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}>
          <div>
            <h2 style={{ color: 'white', fontSize: 22, fontWeight: 700 }}>
              {greeting()}, {user?.name?.split(' ')[0]} 
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14, marginTop: 4 }}>
              {stats.total === 0
                ? "You haven't added any applications yet. Let's get started!"
                : `You have ${stats.total} application${stats.total !== 1 ? 's' : ''} tracked so far.`}
            </p>
          </div>
          <button className="btn" onClick={() => setShowForm(true)} style={{
            background: 'white', color: 'var(--brand-700)', fontWeight: 600,
            flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
          }}>
            + Add Application
          </button>
        </div>

        {}
        <div className="stats-grid">
          {STAT_CONFIG.map((s) => (
            <div key={s.key} className="stat-card">
              <div className="stat-card-accent" style={{ background: s.color }} />
              <div className="stat-icon">{s.icon}</div>
              <div className="stat-value">{loading ? '–' : stats[s.key]}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Recent Applications</div>
              <div className="card-subtitle">Your last 5 job applications</div>
            </div>
            <Link href="/applications" className="btn btn-secondary btn-sm">View all →</Link>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--gray-400)' }}>
              <span className="spinner spinner-dark" /> Loading…
            </div>
          ) : recent.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"></div>
              <div className="empty-title">No applications yet</div>
              <div className="empty-text">Add your first job application to get started tracking your career journey.</div>
              <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Add Application</button>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Role</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((app) => (
                    <tr key={app.applicationId}>
                      <td className="table-company">{app.company}</td>
                      <td className="table-role">{app.role}</td>
                      <td style={{ color: 'var(--gray-500)', fontSize: 13 }}>
                        {new Date(app.appliedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td><StatusBadge status={app.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {}
        {stats.total > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginTop: 16 }}>
            <Link href="/ai-analyzer" className="card" style={{ textDecoration: 'none', display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 28 }}></span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--gray-800)' }}>AI Resume Analyzer</div>
                <div style={{ fontSize: 13, color: 'var(--gray-500)' }}>Get match score & suggestions</div>
              </div>
            </Link>
            <Link href="/analytics" className="card" style={{ textDecoration: 'none', display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 28 }}></span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--gray-800)' }}>View Analytics</div>
                <div style={{ fontSize: 13, color: 'var(--gray-500)' }}>Track your success rate</div>
              </div>
            </Link>
            <Link href="/resume" className="card" style={{ textDecoration: 'none', display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 28 }}></span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--gray-800)' }}>Manage Resume</div>
                <div style={{ fontSize: 13, color: 'var(--gray-500)' }}>Upload & store your resume</div>
              </div>
            </Link>
          </div>
        )}
      </Layout>
    </ProtectedRoute>
  );
}
