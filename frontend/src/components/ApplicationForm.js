import { useState, useEffect } from 'react';
import { appsApi } from '../services/api';

const STATUSES = ['Applied', 'Interview', 'Selected', 'Rejected'];

const EMPTY = {
  company: '', role: '', description: '', jobUrl: '',
  appliedDate: new Date().toISOString().split('T')[0],
  status: 'Applied', notes: '',
};

function validate(fields) {
  const errs = {};
  if (!fields.company.trim()) errs.company = 'Company name is required.';
  if (!fields.role.trim()) errs.role = 'Job role is required.';
  if (!fields.status) errs.status = 'Status is required.';
  if (fields.jobUrl && !/^https?:\/\/.+/.test(fields.jobUrl)) errs.jobUrl = 'Enter a valid URL (https://…)';
  return errs;
}

export default function ApplicationForm({ onClose, onSaved, existing }) {
  const [fields, setFields] = useState(existing ? { ...existing } : { ...EMPTY });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState('');

  const set = (key, val) => {
    setFields((f) => ({ ...f, [key]: val }));
    if (errors[key]) setErrors((e) => { const n = { ...e }; delete n[key]; return n; });
  };

  const handleSubmit = async () => {
    const errs = validate(fields);
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSaving(true);
    setApiError('');
    try {
      if (existing) {
        await appsApi.update(existing.applicationId, fields);
      } else {
        await appsApi.create(fields);
      }
      onSaved();
    } catch (e) {
      setApiError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">{existing ? 'Edit Application' : 'Add New Application'}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>

        {apiError && <div className="alert alert-error">{apiError}</div>}

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Company <span className="required">*</span></label>
            <input
              className={`form-input${errors.company ? ' error' : ''}`}
              placeholder="e.g. Google"
              value={fields.company}
              onChange={(e) => set('company', e.target.value)}
            />
            {errors.company && <p className="form-error">{errors.company}</p>}
          </div>
          <div className="form-group">
            <label className="form-label">Job Role <span className="required">*</span></label>
            <input
              className={`form-input${errors.role ? ' error' : ''}`}
              placeholder="e.g. Frontend Developer"
              value={fields.role}
              onChange={(e) => set('role', e.target.value)}
            />
            {errors.role && <p className="form-error">{errors.role}</p>}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Job Description</label>
          <textarea
            className="form-textarea"
            placeholder="Paste the job description here…"
            value={fields.description}
            onChange={(e) => set('description', e.target.value)}
            style={{ minHeight: 80 }}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Job URL</label>
          <input
            className={`form-input${errors.jobUrl ? ' error' : ''}`}
            placeholder="https://careers.example.com/job/123"
            value={fields.jobUrl}
            onChange={(e) => set('jobUrl', e.target.value)}
          />
          {errors.jobUrl && <p className="form-error">{errors.jobUrl}</p>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Applied Date</label>
            <input
              type="date"
              className="form-input"
              value={fields.appliedDate}
              onChange={(e) => set('appliedDate', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status <span className="required">*</span></label>
            <select
              className={`form-select${errors.status ? ' error' : ''}`}
              value={fields.status}
              onChange={(e) => set('status', e.target.value)}
            >
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            {errors.status && <p className="form-error">{errors.status}</p>}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Notes</label>
          <textarea
            className="form-textarea"
            placeholder="Recruiter name, interview tips, follow-up dates…"
            value={fields.notes}
            onChange={(e) => set('notes', e.target.value)}
            style={{ minHeight: 70 }}
          />
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? <><span className="spinner" /> Saving…</> : (existing ? 'Save Changes' : 'Add Application')}
          </button>
        </div>
      </div>
    </div>
  );
}
