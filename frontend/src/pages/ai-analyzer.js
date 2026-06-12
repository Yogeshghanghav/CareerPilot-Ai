import { useState } from 'react';
import Layout from '../components/Layout';
import ProtectedRoute from '../components/ProtectedRoute';
import { aiApi } from '../services/api';

const LEVEL_COLORS = {
  Excellent: '#10b981',
  Good: '#3b82f6',
  Fair: '#f59e0b',
  Poor: '#ef4444',
};

export default function AiAnalyzer() {
  const [resumeText, setResumeText] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    if (!resumeText.trim()) { setError('Please paste your resume text.'); return; }
    if (!jobDesc.trim()) { setError('Please paste the job description.'); return; }

    setError('');
    setLoading(true);
    setResult(null);
    try {
      const data = await aiApi.analyze(resumeText, jobDesc);
      setResult(data.analysis);
    } catch (e) {
      setError(e.message || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <Layout title="AI Resume Analyzer">
        <div className="page-header">
          <div>
            <h1 className="page-title">AI Resume Analyzer</h1>
            <p className="page-subtitle">Powered by Google Gemini — get instant match score, missing skills & improvements</p>
          </div>
        </div>

        {error && <div className="alert alert-error">⚠ {error}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
          <div className="card" style={{ padding: 20 }}>
            <div className="card-header" style={{ marginBottom: 12 }}>
              <div>
                <div className="card-title">📄 Your Resume</div>
                <div className="card-subtitle">Paste the text content of your resume</div>
              </div>
            </div>
            <textarea
              className="form-textarea"
              placeholder="Copy and paste your entire resume text here...

Name: Priya Sharma
Email: priya@example.com

EXPERIENCE
Software Engineer Intern – TechCorp (2024–Present)
• Built React components improving page load by 30%
• Implemented REST APIs using Node.js and Express

SKILLS
JavaScript, React, Node.js, Python, SQL, Git

EDUCATION
B.Tech Computer Science – Pune University (2022–2026)"
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              style={{ minHeight: 280, fontFamily: 'var(--font-mono)', fontSize: 13 }}
            />
            <div className="form-hint">{resumeText.length} / 8000 characters</div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <div className="card-header" style={{ marginBottom: 12 }}>
              <div>
                <div className="card-title">💼 Job Description</div>
                <div className="card-subtitle">Paste the full job description</div>
              </div>
            </div>
            <textarea
              className="form-textarea"
              placeholder="Paste the job description here...

Junior Software Developer – Cybernetics Software Pvt. Ltd.

We are looking for a passionate Junior Developer to join our team.

Requirements:
• Proficiency in Java, .NET, C#, or JavaScript
• Knowledge of web or mobile development
• Strong analytical and problem-solving skills
• Good communication skills
• Ability to work in a team"
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
              style={{ minHeight: 280, fontFamily: 'var(--font-mono)', fontSize: 13 }}
            />
            <div className="form-hint">{jobDesc.length} / 4000 characters</div>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <button
            className="btn btn-primary btn-lg"
            onClick={handleAnalyze}
            disabled={loading}
            style={{ minWidth: 220 }}
          >
            {loading ? (
              <><span className="spinner" /> Analyzing with Gemini AI…</>
            ) : (
              'Analyze Resume'
            )}
          </button>
          {loading && (
            <p style={{ color: 'var(--gray-400)', fontSize: 13, marginTop: 10 }}>
              This may take 10–20 seconds…
            </p>
          )}
        </div>

        {result && <AnalysisResult result={result} />}
      </Layout>
    </ProtectedRoute>
  );
}

function AnalysisResult({ result }) {
  const scoreColor = LEVEL_COLORS[result.matchLevel] || '#64748b';

  return (
    <div className="ai-result">
      {}
      <div className="match-score-ring">
        <div className="score-circle" style={{ borderColor: scoreColor + '30' }}>
          <div className="score-number" style={{ color: scoreColor }}>{result.matchPercentage}%</div>
          <div className="score-label">Match</div>
        </div>
        <div className="score-level" style={{ color: scoreColor }}>{result.matchLevel} Match</div>
        {result.summary && (
          <p style={{ fontSize: 14, color: 'var(--gray-600)', textAlign: 'center', maxWidth: 600, marginTop: 10, lineHeight: 1.6 }}>
            {result.summary}
          </p>
        )}
        <div style={{ display: 'flex', gap: 16, marginTop: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--brand-600)', fontFamily: 'var(--font-mono)' }}>{result.atsScore}%</div>
            <div style={{ fontSize: 12, color: 'var(--gray-400)' }}>ATS Score</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gray-700)' }}>{result.experienceMatch}</div>
            <div style={{ fontSize: 12, color: 'var(--gray-400)' }}>Experience Fit</div>
          </div>
        </div>
      </div>

      {}
      {result.topRecommendation && (
        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          <strong>💡 Top Action: </strong>{result.topRecommendation}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
        {}
        {result.strengths?.length > 0 && (
          <div className="ai-section">
            <div className="ai-section-title">✅ Your Strengths</div>
            {result.strengths.map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 8 }}>
                <span style={{ color: 'var(--selected-text)', marginTop: 2 }}>•</span>
                <span style={{ fontSize: 14, color: 'var(--gray-700)' }}>{s}</span>
              </div>
            ))}
          </div>
        )}

        {}
        {result.missingSkills?.length > 0 && (
          <div className="ai-section">
            <div className="ai-section-title">⚠ Missing Skills</div>
            {result.missingSkills.map((item, i) => (
              <div key={i} className="missing-skill-item">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--gray-800)' }}>{item.skill}</span>
                    <span className={`priority-badge priority-${item.importance}`}>{item.importance}</span>
                  </div>
                  {item.tip && <p style={{ fontSize: 13, color: 'var(--gray-500)' }}>{item.tip}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {}
      {result.improvements?.length > 0 && (
        <div className="ai-section" style={{ marginTop: 14 }}>
          <div className="ai-section-title">🔧 Improvement Suggestions</div>
          {result.improvements.map((item, i) => (
            <div key={i} className="improvement-item">
              <div>
                <span className={`priority-badge priority-${item.priority}`}>{item.priority}</span>
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gray-800)', marginBottom: 4 }}>{item.area}</div>
                <p style={{ fontSize: 13, color: 'var(--gray-600)' }}>{item.suggestion}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {}
      {result.keywords && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, marginTop: 14 }}>
          {result.keywords.present?.length > 0 && (
            <div className="ai-section">
              <div className="ai-section-title">✅ Keywords Found</div>
              <div>{result.keywords.present.map((k, i) => <span key={i} className="skill-tag skill-present">{k}</span>)}</div>
            </div>
          )}
          {result.keywords.missing?.length > 0 && (
            <div className="ai-section">
              <div className="ai-section-title">❌ Missing Keywords</div>
              <div>{result.keywords.missing.map((k, i) => <span key={i} className="skill-tag skill-missing">{k}</span>)}</div>
            </div>
          )}
          {result.keywords.recommended?.length > 0 && (
            <div className="ai-section">
              <div className="ai-section-title">💡 Recommended to Add</div>
              <div>{result.keywords.recommended.map((k, i) => <span key={i} className="skill-tag skill-recommended">{k}</span>)}</div>
            </div>
          )}
        </div>
      )}

      <p style={{ fontSize: 12, color: 'var(--gray-400)', textAlign: 'center', marginTop: 20 }}>
        Analysis generated by Google Gemini AI · {new Date(result.analyzedAt).toLocaleString()}
      </p>
    </div>
  );
}
