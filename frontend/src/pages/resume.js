import { useEffect, useState, useRef } from 'react';
import Layout from '../components/Layout';
import ProtectedRoute from '../components/ProtectedRoute';
import { resumeApi } from '../services/api';
import { useAuth } from '../services/auth';

export default function ResumePage() {
  const { updateUser } = useAuth();
  const [resumeInfo, setResumeInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef(null);

  const load = async () => {
    try {
      const data = await resumeApi.getUrl();
      setResumeInfo(data);
    } catch (e) {
      if (!e.message.includes('No resume')) setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleFile = async (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setError('Only PDF files are accepted.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be under 5 MB.');
      return;
    }

    setError('');
    setSuccess('');
    setUploading(true);
    setUploadProgress(10);

    try {
      setUploadProgress(30);
      const data = await resumeApi.upload(file);
      setUploadProgress(90);
      setResumeInfo({ resumeURL: data.resumeURL, viewUrl: data.viewUrl, uploadedAt: new Date().toISOString() });
      updateUser({ resumeURL: data.resumeURL });
      setSuccess('Resume uploaded successfully!');
      setUploadProgress(100);
    } catch (e) {
      setError(e.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await resumeApi.delete();
      setResumeInfo(null);
      setSuccess('Resume deleted.');
    } catch (e) {
      setError(e.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <ProtectedRoute>
      <Layout title="Resume">
        <div className="page-header">
          <div>
            <h1 className="page-title">Resume Management</h1>
            <p className="page-subtitle">Upload and manage your resume PDF stored securely in AWS S3</p>
          </div>
        </div>

        {error && <div className="alert alert-error">⚠ {error}</div>}
        {success && <div className="alert alert-success">✓ {success}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
          {}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Upload Resume</div>
                <div className="card-subtitle">PDF only · Max 5 MB</div>
              </div>
            </div>

            <div
              className={`upload-zone${dragOver ? ' drag-over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => !uploading && fileInputRef.current?.click()}
              style={{ cursor: uploading ? 'default' : 'pointer' }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                style={{ display: 'none' }}
                onChange={(e) => handleFile(e.target.files[0])}
              />
              {uploading ? (
                <>
                  <div className="upload-icon">⬆</div>
                  <div className="upload-title">Uploading…</div>
                  <div style={{ marginTop: 14, width: '80%', margin: '14px auto 0' }}>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${uploadProgress}%`, background: 'var(--brand-500)' }} />
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--gray-400)', textAlign: 'center', marginTop: 6 }}>{uploadProgress}%</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="upload-icon">📎</div>
                  <div className="upload-title">Drop your PDF here</div>
                  <div className="upload-hint">or click to browse</div>
                  <button className="btn btn-primary btn-sm" style={{ marginTop: 16 }} onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                    Browse File
                  </button>
                </>
              )}
            </div>

            <div className="alert alert-info" style={{ marginTop: 16, marginBottom: 0 }}>
               Your resume is stored securely in AWS S3. Only you can access it.
            </div>
          </div>

          {}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Current Resume</div>
                <div className="card-subtitle">Your uploaded resume file</div>
              </div>
            </div>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--gray-400)' }}>
                <span className="spinner spinner-dark" />
              </div>
            ) : !resumeInfo ? (
              <div className="empty-state" style={{ padding: '32px 0' }}>
                <div className="empty-icon"></div>
                <div className="empty-title">No resume uploaded</div>
                <div className="empty-text">Upload your PDF resume to get started.</div>
              </div>
            ) : (
              <div>
                <div style={{
                  border: '1px solid var(--gray-200)',
                  borderRadius: 'var(--radius-md)',
                  padding: 20,
                  background: 'var(--gray-50)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  marginBottom: 16,
                }}>
                  <div style={{ fontSize: 36 }}></div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: 'var(--gray-800)', marginBottom: 4 }}>resume.pdf</div>
                    {resumeInfo.uploadedAt && (
                      <div style={{ fontSize: 12, color: 'var(--gray-400)' }}>
                        Uploaded {new Date(resumeInfo.uploadedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <a
                    href={resumeInfo.viewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1, textAlign: 'center' }}
                  >
                    📥 View / Download
                  </a>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    {deleting ? <><span className="spinner" /></> : '🗑 Delete'}
                  </button>
                </div>

                <div style={{ marginTop: 14 }}>
                  <p style={{ fontSize: 13, color: 'var(--gray-500)', fontWeight: 500, marginBottom: 8 }}>Want to use your resume in the AI Analyzer?</p>
                  <a href="/ai-analyzer" className="btn btn-secondary btn-sm btn-full" style={{ textAlign: 'center', display: 'block' }}>
                    Go to AI Analyzer
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>

        {}
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-title" style={{ marginBottom: 14 }}>Resume Tips</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            {[
              { icon: '', tip: 'Tailor your resume for each job role using the AI Analyzer.' },
              { icon: '', tip: 'Keep your resume to 1-2 pages for most tech roles.' },
              { icon: '', tip: 'Include keywords from the job description to pass ATS filters.' },
              { icon: '', tip: 'Quantify achievements: "Improved performance by 40%".' },
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, padding: '12px 14px', background: 'var(--gray-50)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--gray-100)' }}>
                <span style={{ fontSize: 20 }}>{item.icon}</span>
                <span style={{ fontSize: 13, color: 'var(--gray-600)', lineHeight: 1.5 }}>{item.tip}</span>
              </div>
            ))}
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
