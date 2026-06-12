import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="auth-page">
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>🚀</div>
        <h1 style={{ fontSize: 32, fontWeight: 800, color: 'var(--gray-900)', marginBottom: 8 }}>404</h1>
        <p style={{ fontSize: 16, color: 'var(--gray-500)', marginBottom: 28 }}>
          This page doesn't exist. Let's get you back on track.
        </p>
        <Link href="/dashboard" className="btn btn-primary btn-lg">Go to Dashboard</Link>
      </div>
    </div>
  );
}
