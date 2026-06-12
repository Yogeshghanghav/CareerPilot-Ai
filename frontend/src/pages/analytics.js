import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import ProtectedRoute from '../components/ProtectedRoute';
import { appsApi } from '../services/api';

const STATUS_COLORS = {
  Applied: '#6366f1',
  Interview: '#f59e0b',
  Selected: '#10b981',
  Rejected: '#ef4444',
};

function DonutChart({ data, size = 140 }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return <div style={{ textAlign: 'center', color: 'var(--gray-300)', fontSize: 13 }}>No data yet</div>;

  let offset = 0;
  const cx = size / 2, cy = size / 2, r = size * 0.38, stroke = size * 0.18;
  const circumference = 2 * Math.PI * r;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
      <svg width={size} height={size} style={{ flexShrink: 0 }}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--gray-100)" strokeWidth={stroke} />
        {data.filter(d => d.value > 0).map((d, i) => {
          const pct = d.value / total;
          const dash = pct * circumference;
          const gap = circumference - dash;
          const el = (
            <circle
              key={i}
              cx={cx} cy={cy} r={r}
              fill="none"
              stroke={d.color}
              strokeWidth={stroke}
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={-offset * circumference}
              style={{ transform: 'rotate(-90deg)', transformOrigin: `${cx}px ${cy}px` }}
            />
          );
          offset += pct;
          return el;
        })}
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize={size * 0.18} fontWeight="700" fill="var(--gray-900)" fontFamily="var(--font-mono)">{total}</text>
        <text x={cx} y={cy + size * 0.11} textAnchor="middle" fontSize={size * 0.1} fill="var(--gray-400)">total</text>
      </svg>
      <div>
        {data.map((d, i) => (
          <div key={i} className="donut-label">
            <span className="donut-dot" style={{ background: d.color }} />
            <span style={{ fontSize: 13, color: 'var(--gray-600)' }}>{d.label}</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--gray-800)', marginLeft: 'auto', paddingLeft: 16 }}>{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function BarChart({ data, maxVal }) {
  if (!data.length) return <div style={{ color: 'var(--gray-300)', fontSize: 13 }}>No data yet</div>;
  const max = maxVal || Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {data.map((d, i) => (
        <div key={i}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 13, color: 'var(--gray-600)' }}>{d.label}</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--gray-800)', fontFamily: 'var(--font-mono)' }}>{d.value}</span>
          </div>
          <div className="progress-bar" style={{ height: 8 }}>
            <div className="progress-fill" style={{ width: `${(d.value / max) * 100}%`, background: d.color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Analytics() {
  const [apps, setApps] = useState([]);
  const [stats, setStats] = useState({ total: 0, applied: 0, interview: 0, selected: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    appsApi.list().then(d => {
      setApps(d.applications);
      setStats(d.stats);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  
  const monthlyData = (() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      const count = apps.filter(a => {
        const ad = new Date(a.appliedDate || a.createdAt);
        return ad.getFullYear() === d.getFullYear() && ad.getMonth() === d.getMonth();
      }).length;
      return { label, value: count, color: 'var(--brand-500)' };
    });
  })();

  const donutData = [
    { label: 'Applied', value: stats.applied, color: STATUS_COLORS.Applied },
    { label: 'Interview', value: stats.interview, color: STATUS_COLORS.Interview },
    { label: 'Selected', value: stats.selected, color: STATUS_COLORS.Selected },
    { label: 'Rejected', value: stats.rejected, color: STATUS_COLORS.Rejected },
  ];

  const successRate = stats.total > 0 ? Math.round((stats.selected / stats.total) * 100) : 0;
  const interviewRate = stats.total > 0 ? Math.round(((stats.interview + stats.selected) / stats.total) * 100) : 0;
  const responseRate = stats.total > 0 ? Math.round(((stats.total - stats.applied) / stats.total) * 100) : 0;

  
  const companyCounts = apps.reduce((acc, a) => { acc[a.company] = (acc[a.company] || 0) + 1; return acc; }, {});
  const topCompanies = Object.entries(companyCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([label, value]) => ({ label, value, color: 'var(--brand-400)' }));

  if (loading) return (
    <ProtectedRoute>
      <Layout title="Analytics">
        <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--gray-400)' }}>
          <span className="spinner spinner-dark" />
        </div>
      </Layout>
    </ProtectedRoute>
  );

  return (
    <ProtectedRoute>
      <Layout title="Analytics">
        <div className="page-header">
          <div>
            <h1 className="page-title">Analytics</h1>
            <p className="page-subtitle">Insights from your {stats.total} tracked application{stats.total !== 1 ? 's' : ''}</p>
          </div>
        </div>

        {stats.total === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📊</div>
            <div className="empty-title">No data to analyze yet</div>
            <div className="empty-text">Add some job applications and come back here to see your stats.</div>
            <a href="/applications" className="btn btn-primary">+ Add Applications</a>
          </div>
        ) : (
          <>
            {}
            <div className="stats-grid" style={{ marginBottom: 24 }}>
              {[
                { label: 'Success Rate', value: `${successRate}%`, icon: '🎯', color: '#10b981', sub: `${stats.selected} offers from ${stats.total} apps` },
                { label: 'Interview Rate', value: `${interviewRate}%`, icon: '🗓', color: '#f59e0b', sub: `${stats.interview + stats.selected} interviews` },
                { label: 'Response Rate', value: `${responseRate}%`, icon: '📬', color: '#6366f1', sub: `Heard back from companies` },
                { label: 'Still Active', value: stats.applied, icon: '⏳', color: '#3b82f6', sub: `Applications pending response` },
              ].map((s, i) => (
                <div key={i} className="stat-card">
                  <div className="stat-card-accent" style={{ background: s.color }} />
                  <div className="stat-icon">{s.icon}</div>
                  <div className="stat-value" style={{ fontSize: 26 }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 4 }}>{s.sub}</div>
                </div>
              ))}
            </div>

            <div className="analytics-grid">
              {}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Status Distribution</div>
                </div>
                <DonutChart data={donutData} size={150} />
              </div>

              {}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Applications per Month</div>
                  <div className="card-subtitle">Last 6 months</div>
                </div>
                <BarChart data={monthlyData} />
              </div>

              {}
              {topCompanies.length > 0 && (
                <div className="card">
                  <div className="card-header">
                    <div className="card-title">Top Companies Applied</div>
                  </div>
                  <BarChart data={topCompanies} />
                </div>
              )}

              {}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Application Funnel</div>
                </div>
                {[
                  { label: 'Total Applied', value: stats.total, color: '#6366f1' },
                  { label: 'Got Response', value: stats.total - stats.applied, color: '#3b82f6' },
                  { label: 'Reached Interview', value: stats.interview + stats.selected, color: '#f59e0b' },
                  { label: 'Got Selected', value: stats.selected, color: '#10b981' },
                ].map((d, i) => (
                  <div key={i} style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 13, color: 'var(--gray-600)' }}>{d.label}</span>
                      <span style={{ fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{d.value}</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{
                        width: `${stats.total > 0 ? (d.value / stats.total) * 100 : 0}%`,
                        background: d.color,
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {}
            <div className="card" style={{ marginTop: 4 }}>
              <div className="card-title" style={{ marginBottom: 16 }}>💡 Insights</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
                {[
                  successRate >= 20 && { icon: '🎉', text: `Strong offer rate of ${successRate}%! You're doing great.`, bg: 'var(--selected-bg)', color: 'var(--selected-text)' },
                  successRate < 5 && stats.total >= 5 && { icon: '💡', text: 'Try using the AI Analyzer to improve your resume match score.', bg: 'var(--applied-bg)', color: 'var(--applied-text)' },
                  interviewRate < 20 && stats.total >= 5 && { icon: '🎯', text: 'Low interview conversion. Consider tailoring your resume per role.', bg: 'var(--interview-bg)', color: 'var(--interview-text)' },
                  stats.applied > stats.total * 0.6 && { icon: '⏳', text: `${stats.applied} applications still pending. Follow up with recruiters!`, bg: 'var(--applied-bg)', color: 'var(--applied-text)' },
                  stats.total >= 10 && { icon: '📈', text: `You've tracked ${stats.total} applications — great consistency!`, bg: 'var(--selected-bg)', color: 'var(--selected-text)' },
                ].filter(Boolean).slice(0, 3).map((item, i) => (
                  <div key={i} style={{ padding: '12px 14px', background: item.bg, borderRadius: 'var(--radius-sm)', display: 'flex', gap: 10, color: item.color }}>
                    <span style={{ fontSize: 18 }}>{item.icon}</span>
                    <span style={{ fontSize: 13, lineHeight: 1.5 }}>{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </Layout>
    </ProtectedRoute>
  );
}
