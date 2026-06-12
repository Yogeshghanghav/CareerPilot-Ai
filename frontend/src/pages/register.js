import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../services/auth';

export default function Register() {
  const [fields, setFields] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const { register } = useAuth();
  const router = useRouter();

  const set = (k, v) => {
    setFields((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => { const n = { ...e }; delete n[k]; return n; });
  };

  const validate = () => {
    const errs = {};
    if (!fields.name.trim()) errs.name = 'Full name is required.';
    if (!fields.email.trim()) errs.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) errs.email = 'Invalid email format.';
    if (!fields.password) errs.password = 'Password is required.';
    else if (fields.password.length < 6) errs.password = 'Password must be at least 6 characters.';
    if (fields.password !== fields.confirm) errs.confirm = 'Passwords do not match.';
    return errs;
  };

  const handleSubmit = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    setApiError('');
    try {
      await register(fields.name, fields.email, fields.password);
      router.push('/dashboard');
    } catch (err) {
      setApiError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon"></div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--gray-900)' }}>CareerPilot AI</div>
          </div>
        </div>

        <h1 className="auth-title">Create your account</h1>
        <p className="auth-subtitle">Start tracking your job applications for free</p>

        {apiError && <div className="alert alert-error">⚠ {apiError}</div>}

        <div className="form-group">
          <label className="form-label">Full Name <span className="required">*</span></label>
          <input
            className={`form-input${errors.name ? ' error' : ''}`}
            placeholder="Priya Sharma"
            value={fields.name}
            onChange={(e) => set('name', e.target.value)}
          />
          {errors.name && <p className="form-error">{errors.name}</p>}
        </div>

        <div className="form-group">
          <label className="form-label">Email address <span className="required">*</span></label>
          <input
            type="email"
            className={`form-input${errors.email ? ' error' : ''}`}
            placeholder="you@example.com"
            value={fields.email}
            onChange={(e) => set('email', e.target.value)}
          />
          {errors.email && <p className="form-error">{errors.email}</p>}
        </div>

        <div className="form-group">
          <label className="form-label">Password <span className="required">*</span></label>
          <input
            type="password"
            className={`form-input${errors.password ? ' error' : ''}`}
            placeholder="At least 6 characters"
            value={fields.password}
            onChange={(e) => set('password', e.target.value)}
          />
          {errors.password && <p className="form-error">{errors.password}</p>}
        </div>

        <div className="form-group">
          <label className="form-label">Confirm Password <span className="required">*</span></label>
          <input
            type="password"
            className={`form-input${errors.confirm ? ' error' : ''}`}
            placeholder="Repeat your password"
            value={fields.confirm}
            onChange={(e) => set('confirm', e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          />
          {errors.confirm && <p className="form-error">{errors.confirm}</p>}
        </div>

        <button className="btn btn-primary btn-full btn-lg" onClick={handleSubmit} disabled={loading} style={{ marginTop: 8 }}>
          {loading ? <><span className="spinner" /> Creating account…</> : 'Create Account'}
        </button>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'var(--gray-500)' }}>
          Already have an account?{' '}
          <Link href="/login" style={{ color: 'var(--brand-600)', fontWeight: 500 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
