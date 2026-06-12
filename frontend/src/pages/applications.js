import { useEffect, useState, useCallback } from 'react';
import Layout from '../components/Layout';
import ProtectedRoute from '../components/ProtectedRoute';
import StatusBadge from '../components/StatusBadge';
import ApplicationForm from '../components/ApplicationForm';
import { appsApi } from '../services/api';

const STATUSES = ['All', 'Applied', 'Interview', 'Selected', 'Rejected'];

export default function Applications() {
  const [apps, setApps] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editApp, setEditApp] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [viewApp, setViewApp] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStatus !== 'All') params.status = filterStatus;
      if (search.trim()) params.search = search.trim();
      const data = await appsApi.list(params);
      setApps(data.applications);
      setStats(data.stats);
    } catch (e) {
      setApiError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filterStatus, search]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await appsApi.delete(deleteId);
      setDeleteId(null);
      load();
    } catch (e) {
      setApiError(e.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleStatusChange = async (app, newStatus) => {
    try {
      await appsApi.update(app.applicationId, { status: newStatus });
      load();
    } catch (e) {
      setApiError(e.message);
    }
  };

  return (
    <ProtectedRoute>
      <Layout title="Applications">
        {(showForm || editApp) && (
          <ApplicationForm
            existing={editApp}
            onClose={() => { setShowForm(false); setEditApp(null); }}
            onSaved={() => { setShowForm(false); setEditApp(null); load(); }}
          />
        )}

        {}
        {deleteId && (
          <div className="modal-overlay">
            <div className="modal" style={{ maxWidth: 420 }}>
              <div className="modal-header">
                <h2 className="modal-title">Delete Application?</h2>
                <button className="btn btn-ghost btn-icon" onClick={() => setDeleteId(null)}>✕</button>
              </div>
              <p style={{ color: 'var(--gray-600)', fontSize: 14 }}>
                This will permanently remove this job application. This action cannot be undone.
              </p>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setDeleteId(null)} disabled={deleting}>Cancel</button>
                <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
                  {deleting ? <><span className="spinner" /> Deleting…</> : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}

        {}
        {viewApp && (
          <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setViewApp(null)}>
            <div className="modal">
              <div className="modal-header">
                <div>
                  <h2 className="modal-title">{viewApp.company}</h2>
                  <p style={{ color: 'var(--gray-500)', fontSize: 14, marginTop: 2 }}>{viewApp.role}</p>
                </div>
                <button className="btn btn-ghost btn-icon" onClick={() => setViewApp(null)}>✕</button>
              </div>
              <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
                <StatusBadge status={viewApp.status} />
                <span style={{ fontSize: 13, color: 'var(--gray-500)' }}>
                  Applied {new Date(viewApp.appliedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
              {viewApp.jobUrl && (
                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Job URL</div>
                  <a href={viewApp.jobUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--brand-600)', fontSize: 14 }}>{viewApp.jobUrl}</a>
                </div>
              )}
              {viewApp.description && (
                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Job Description</div>
                  <p style={{ fontSize: 14, color: 'var(--gray-700)', whiteSpace: 'pre-wrap', background: 'var(--gray-50)', padding: 12, borderRadius: 'var(--radius-sm)', border: '1px solid var(--gray-200)', maxHeight: 200, overflowY: 'auto' }}>
                    {viewApp.description}
                  </p>
                </div>
              )}
              {viewApp.notes && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Notes</div>
                  <p style={{ fontSize: 14, color: 'var(--gray-700)', whiteSpace: 'pre-wrap' }}>{viewApp.notes}</p>
                </div>
              )}
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setViewApp(null)}>Close</button>
                <button className="btn btn-primary" onClick={() => { setEditApp(viewApp); setViewApp(null); }}>Edit</button>
              </div>
            </div>
          </div>
        )}

        <div className="page-header">
          <div>
            <h1 className="page-title">Job Applications</h1>
            <p className="page-subtitle">
              {stats.total ?? 0} application{stats.total !== 1 ? 's' : ''} tracked
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Add Application</button>
        </div>

        {apiError && <div className="alert alert-error">⚠ {apiError}</div>}

        {}
        <div className="filters-bar">
          <div className="search-input-wrap">
            <span className="search-icon">🔍</span>
            <input
              className="search-input"
              placeholder="Search company, role, notes…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          {(search || filterStatus !== 'All') && (
            <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setFilterStatus('All'); }}>
              Clear filters
            </button>
          )}
        </div>

        {}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--gray-400)' }}>
            <span className="spinner spinner-dark" />
          </div>
        ) : apps.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">{search || filterStatus !== 'All' ? '🔍' : '📋'}</div>
            <div className="empty-title">
              {search || filterStatus !== 'All' ? 'No applications match your filters' : 'No applications yet'}
            </div>
            <div className="empty-text">
              {search || filterStatus !== 'All'
                ? 'Try changing your search or filter settings.'
                : 'Track your first job application and stay organised.'}
            </div>
            {!search && filterStatus === 'All' && (
              <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Add Application</button>
            )}
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Applied</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {apps.map((app) => (
                  <tr key={app.applicationId}>
                    <td>
                      <button
                        className="table-company"
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--brand-600)', fontWeight: 600, padding: 0, textAlign: 'left' }}
                        onClick={() => setViewApp(app)}
                      >
                        {app.company}
                      </button>
                    </td>
                    <td className="table-role">{app.role}</td>
                    <td style={{ color: 'var(--gray-500)', fontSize: 13, whiteSpace: 'nowrap' }}>
                      {new Date(app.appliedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </td>
                    <td>
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app, e.target.value)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          fontFamily: 'inherit',
                          fontSize: 13,
                          cursor: 'pointer',
                          fontWeight: 600,
                          color: app.status === 'Selected' ? 'var(--selected-text)'
                            : app.status === 'Rejected' ? 'var(--rejected-text)'
                            : app.status === 'Interview' ? 'var(--interview-text)'
                            : 'var(--applied-text)',
                        }}
                      >
                        {['Applied','Interview','Selected','Rejected'].map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--gray-500)', maxWidth: 180 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {app.notes || <span style={{ color: 'var(--gray-300)' }}>—</span>}
                      </div>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setViewApp(app)} title="View">👁</button>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setEditApp(app)} title="Edit">✏</button>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setDeleteId(app.applicationId)} title="Delete" style={{ color: 'var(--error)' }}>🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Layout>
    </ProtectedRoute>
  );
}
