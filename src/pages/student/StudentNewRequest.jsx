import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { ReferralContext } from '../../context/ReferralContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, ShieldAlert, Check, AlertTriangle } from 'lucide-react';

const StudentNewRequest = () => {
  const { submitStudentRequest, fetchStudentResume } = useContext(ReferralContext);
  const navigate = useNavigate();

  const [company, setCompany] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobId, setJobId] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [studentNote, setStudentNote] = useState('');
  const [hasResume, setHasResume] = useState(true);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStudentResume()
      .then((r) => setHasResume(r.hasResume))
      .catch(() => setHasResume(false));
  }, [fetchStudentResume]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!company.trim() || !jobTitle.trim() || !jobId.trim()) {
      setToast({ msg: 'Company, job title, and job ID are required.', type: 'error' });
      return;
    }
    if (!hasResume) {
      setToast({ msg: 'Please upload your resume before requesting referral.', type: 'error' });
      return;
    }
    if (jobUrl && !/^https?:\/\/.+/i.test(jobUrl)) {
      setToast({ msg: 'Job URL must start with http:// or https://', type: 'error' });
      return;
    }
    if (studentNote.length > 1000) {
      setToast({ msg: 'Message must be under 1000 characters.', type: 'error' });
      return;
    }

    setLoading(true);
    try {
      await submitStudentRequest({
        company: company.trim(),
        jobTitle: jobTitle.trim(),
        jobId: jobId.trim(),
        jobUrl: jobUrl.trim() || undefined,
        studentNote: studentNote.trim() || undefined,
      });
      setToast({ msg: 'Referral request submitted successfully!', type: 'success' });
      setTimeout(() => navigate('/student'), 1500);
    } catch (err) {
      setToast({ msg: err.message || 'Submission failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div style={{ marginBottom: '2.5rem' }}>
        <span style={{ color: 'var(--accent)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.15em', fontSize: '0.85rem' }}>
          New Request
        </span>
        <h2 style={{ fontSize: '2rem', fontWeight: '800', marginTop: '0.5rem' }}>Submit referral application</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
          Provide job details. Your request will be reviewed by the placement team.
        </p>
      </div>

      {!hasResume && (
        <div style={{ padding: '1rem 1.25rem', background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.2)', borderRadius: '12px', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
          <AlertTriangle size={20} color="#f59e0b" style={{ flexShrink: 0, marginTop: '2px' }} />
          <p style={{ fontSize: '0.9rem', color: '#b45309', fontWeight: '600' }}>
            Please upload your resume on your dashboard before submitting a referral request.
          </p>
        </div>
      )}

      <div className="glass-card" style={{ padding: '3rem', background: '#ffffff', borderRadius: '32px' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Company *</label>
            <input className="form-input" required value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Google, Microsoft, Meta..." />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Job title *</label>
            <input className="form-input" required value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Software Engineer" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Job ID *</label>
              <input className="form-input" required value={jobId} onChange={(e) => setJobId(e.target.value)} placeholder="L3-SWE or posting ID" maxLength={120} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Job URL</label>
              <input className="form-input" type="url" value={jobUrl} onChange={(e) => setJobUrl(e.target.value)} placeholder="https://careers..." />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-secondary)' }}>
              Optional Notes (visible to admin and alumni)
            </label>
            <textarea
              className="form-input"
              rows={4}
              maxLength={1000}
              value={studentNote}
              onChange={(e) => setStudentNote(e.target.value)}
              placeholder="Brief note about your interest or fit..."
              style={{ resize: 'vertical', minHeight: '100px' }}
            />
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{studentNote.length}/1000</span>
          </div>
          <button
            type="submit"
            className="btn-blue"
            disabled={loading}
            style={{ width: '100%', justifyContent: 'center', padding: '1.1rem', marginTop: '0.5rem', background: 'linear-gradient(135deg, var(--accent), var(--accent-purple))', cursor: 'pointer' }}
          >
            {loading ? 'Submitting...' : 'Submit request'} <Send size={16} />
          </button>
        </form>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            style={{
              position: 'fixed',
              bottom: '2rem',
              right: '2rem',
              zIndex: 3000,
              background: toast.type === 'success' ? '#22c55e' : '#ef4444',
              color: 'white',
              padding: '1.2rem 2.2rem',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontWeight: '700',
            }}
          >
            {toast.type === 'success' ? <Check size={20} /> : <ShieldAlert size={20} />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default StudentNewRequest;
