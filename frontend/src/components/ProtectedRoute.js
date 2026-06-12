import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../services/auth';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="loading-page">
        <span className="spinner spinner-dark" />
        <span>Loading CareerPilot…</span>
      </div>
    );
  }

  if (!user) return null;

  return children;
}
