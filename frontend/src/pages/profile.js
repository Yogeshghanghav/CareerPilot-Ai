import { useState } from 'react';
import Layout from '../components/Layout';
import ProtectedRoute from '../components/ProtectedRoute';
import { useAuth } from '../services/auth';
import { authApi } from '../services/api';

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [nameError, setNameError] = useState('');

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const handleSave = async () => {
    if (!name.trim()) { setNameError('Name is required.'); return; }
    setSaving(true); setError(''); setSuccess('');
    try {
      await authApi.updateProfile(name);
      updateUser({ name: name.trim() });
      setSuccess('Profile updated successfully.');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute>
      <Layout title="Profile">
        <div className="page-header">
          <div>
            <h1 className="page-title">Profile</h1>
            <p className="page-subtitle">Manage your account information</p>
          </div>
        </div>

        <div style={{ maxWidth: 600 }}>
          {}
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 20 }}>
            <div style={{
              width: 72, height: 72, borderRadius: '50%',
              background: 'var(--brand-600)', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              fontSize: 28, fontWeight: 700, color: 'white', flexShrink: 0,
            }}>
              {initials}
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--gray-900)' }}>{user?.name}</div>
              <div style={{ fontSize: 14, color: 'var(--gray-500)', marginTop: 2 }}>{user?.email}</div>
              <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 4 }}>
                Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}
              </div>
            </div>
          </div>

          {}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-title" style={{ marginBottom: 20 }}>Edit Profile</div>

            {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>⚠ {error}</div>}
            {success && <div className="alert alert-success" style={{ marginBottom: 16 }}>✓ {success}</div>}

            <div className="form-group">
              <label className="form-label">Full Name <span className="required">*</span></label>
              <input
                className={`form-input${nameError ? ' error' : ''}`}
                value={name}
                onChange={e => { setName(e.target.value); setNameError(''); }}
                placeholder="Your full name"
              />
              {nameError && <p className="form-error">{nameError}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Email address</label>
              <input
                className="form-input"
                value={user?.email || ''}
                disabled
                style={{ background: 'var(--gray-50)', cursor: 'not-allowed' }}
              />
              <p className="form-hint">Email address cannot be changed.</p>
            </div>

            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <><span className="spinner" /> Saving…</> : 'Save Changes'}
            </button>
          </div>

          {}
          <div className="card">
            <div className="card-title" style={{ marginBottom: 16 }}>Account</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--gray-100)' }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--gray-800)' }}>Sign Out</div>
                  <div style={{ fontSize: 13, color: 'var(--gray-500)' }}>Sign out of your CareerPilot account</div>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={logout}>Sign Out</button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0' }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--gray-800)' }}>Resume</div>
                  <div style={{ fontSize: 13, color: 'var(--gray-500)' }}>
                    {user?.resumeURL ? 'Resume uploaded ✓' : 'No resume uploaded yet'}
                  </div>
                </div>
                <a href="/resume" className="btn btn-secondary btn-sm">Manage</a>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
