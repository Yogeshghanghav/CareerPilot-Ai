import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../services/auth';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      router.replace(user ? '/dashboard' : '/login');
    }
  }, [user, loading, router]);

  return (
    <div className="loading-page">
      <span className="spinner spinner-dark" />
      <span>Loading CareerPilot AI…</span>
    </div>
  );
}
