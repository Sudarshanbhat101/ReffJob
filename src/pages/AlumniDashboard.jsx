import React, { useContext, useState } from 'react';
import { ReferralContext } from '../context/ReferralContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, FileText, Clock, ShieldAlert, Sparkles, AlertTriangle } from 'lucide-react';

const OUTCOME_LABELS = {
  INTERVIEWING: 'Interviewing',
  OFFER: 'Offer received',
  HIRED: 'Hired',
  NOT_SELECTED: 'Not selected',
};

const AlumniDashboard = () => {
  const { currentUser, requests, updateRequestStatus, openProtectedPdf, setReferralOutcome } = useContext(ReferralContext);
  const [activeTab, setActiveTab] = useState('Pending'); // Pending | Actioned
  const [showToast, setShowToast] = useState(null); // null | { msg, type }
  const [feedbackById, setFeedbackById] = useState({});
  const [busyId, setBusyId] = useState(null);

  const pendingRequests = requests.filter((req) => req.status === 'Pending');
  const actionedRequests = requests.filter((req) => req.status !== 'Pending');
  const referredCount = requests.filter((r) => r.status === 'Referred').length;
  const declinedCount = requests.filter((r) => r.status === 'Declined').length;
  const scored = requests.filter((r) => typeof r.matchScore === 'number');
  const avgMatch = scored.length ? Math.round(scored.reduce((sum, r) => sum + r.matchScore, 0) / scored.length) : null;

  const toast = (msg, type) => {
    setShowToast({ msg, type });
    setTimeout(() => setShowToast(null), 3000);
  };

  const handleAction = async (id, actionType) => {
    const statusMap = { accept: 'Referred', decline: 'Declined', improvement: 'Improvement' };
    const feedback = (feedbackById[id] || '').trim();
    if ((actionType === 'decline' || actionType === 'improvement') && !feedback) {
      toast('Feedback is required.', 'error');
      return;
    }
    setBusyId(id);
    try {
      await updateRequestStatus(id, statusMap[actionType], feedback || undefined);
      toast(actionType === 'accept' ? 'Successfully referred student!' : 'Response sent to student.', actionType);
      setFeedbackById((prev) => ({ ...prev, [id]: '' }));
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleOutcome = async (id, outcome) => {
    setBusyId(id);
    try {
      await setReferralOutcome(id, outcome);
      toast(`Marked as ${OUTCOME_LABELS[outcome]}`, 'accept');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const getMatchColor = (score) => {
    if (score === null || score === undefined) return 'var(--text-muted)';
    if (score >= 80) return '#22c55e';
    if (score >= 60) return '#f59e0b';
    return 'var(--text-secondary)';
  };

  const statusBadge = (status) => {
    const map = {
      Referred: { bg: 'rgba(34, 197, 94, 0.1)', color: '#22c55e', icon: Check, label: 'Referred' },
      Declined: { bg: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', icon: X, label: 'Declined' },
      Improvement: { bg: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', icon: AlertTriangle, label: 'Improvement Requested' },
    };
    const s = map[status] || map.Declined;
    const Icon = s.icon;
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.8rem', borderRadius: '100px', fontSize: '0.8rem', fontWeight: '700', background: s.bg, color: s.color }}>
        <Icon size={14} /> {s.label}
      </span>
    );
  };

  return (
    <div className="dashboard-page" style={{ minHeight: '100vh', padding: '8rem 4rem 6rem', position: 'relative' }}>
      <div className="glowing-blob-container">
        <div className="glowing-blob blob-blue blob-float-1" style={{ top: '-10%', left: '-10%' }} />
        <div className="glowing-blob blob-violet blob-float-2" style={{ bottom: '-10%', right: '-10%' }} />
      </div>

      <div className="container" style={{ position: 'relative', zIndex: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '4rem' }}>
          <div>
            <span style={{ color: 'var(--accent)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.15em', fontSize: '0.85rem' }}>Alumni Workspace</span>
            <h2 style={{ fontSize: '2.5rem', fontWeight: '800', letterSpacing: '-0.03em', marginTop: '0.5rem' }}>Welcome, {currentUser?.name || 'Alumni'}!</h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>{currentUser?.companyOrCollege || '—'}</p>
          </div>
        </div>

        <div className="grid-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '2rem', marginBottom: '5rem' }}>
          {[
            { label: 'Pending Reviews', count: pendingRequests.length, desc: 'Needs action', icon: Clock, color: 'var(--accent)' },
            { label: 'Total Referred', count: referredCount, desc: 'Successfully submitted', icon: Check, color: '#22c55e' },
            { label: 'Declined Profiles', count: declinedCount, desc: 'Incompatible match', icon: X, color: '#ef4444' },
            { label: 'Avg AI Match Score', count: avgMatch !== null ? `${avgMatch}%` : '—', desc: avgMatch !== null ? 'Across scored requests' : 'No AI scores yet', icon: Sparkles, color: 'var(--accent-purple)' },
          ].map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="glass-card" style={{ padding: '2rem', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>{stat.label}</p>
                  <h4 style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--text-primary)', marginTop: '0.4rem' }}>{stat.count}</h4>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{stat.desc}</p>
                </div>
                <div style={{ padding: '0.8rem', borderRadius: '12px', background: 'rgba(15, 23, 42, 0.03)', color: stat.color }}>
                  <Icon size={24} />
                </div>
              </div>
            );
          })}
        </div>

        <div>
          <div style={{ display: 'flex', gap: '2.5rem', borderBottom: '1px solid var(--border)', marginBottom: '3rem', paddingBottom: '0.5rem' }}>
            <button onClick={() => setActiveTab('Pending')} style={{ fontSize: '1.2rem', fontWeight: '800', color: activeTab === 'Pending' ? 'var(--accent)' : 'var(--text-muted)', borderBottom: activeTab === 'Pending' ? '3px solid var(--accent)' : 'none', paddingBottom: '0.6rem', transition: 'all 0.2s', cursor: 'pointer', background: 'none', border: 'none' }}>
              Pending Candidate Queue ({pendingRequests.length})
            </button>
            <button onClick={() => setActiveTab('Actioned')} style={{ fontSize: '1.2rem', fontWeight: '800', color: activeTab === 'Actioned' ? 'var(--accent)' : 'var(--text-muted)', borderBottom: activeTab === 'Actioned' ? '3px solid var(--accent)' : 'none', paddingBottom: '0.6rem', transition: 'all 0.2s', cursor: 'pointer', background: 'none', border: 'none' }}>
              History Log ({actionedRequests.length})
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {activeTab === 'Pending' ? (
              pendingRequests.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '6rem 0', background: 'rgba(255, 255, 255, 0.65)', borderRadius: '24px', border: '1px solid var(--border)' }}>
                  <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)' }}>Inbox zero! All student profiles have been reviewed.</p>
                </div>
              ) : (
                pendingRequests.map((req) => (
                  <div key={req.id} className="glass-card grid-request-card" style={{ padding: '3rem', background: '#ffffff', display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '4rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: '800', padding: '0.35rem 0.8rem', background: 'var(--accent-glow)', color: 'var(--accent)', borderRadius: '6px' }}>{req.company} • {req.role}</span>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>Date: {req.date}</span>
                      </div>
                      <div>
                        <h4 style={{ fontSize: '1.6rem', fontWeight: '800', color: 'var(--text-primary)' }}>{req.studentName}</h4>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: '0.2rem' }}>
                          {req.college}
                          {req.studentBranch ? ` • ${req.studentBranch}` : ''}
                          {req.studentBatch ? ` • ${req.studentBatch}` : ''}
                        </p>
                      </div>
                      <div style={{ padding: '1.2rem', background: 'rgba(15, 23, 42, 0.03)', borderRadius: '14px', border: '1px solid var(--border)' }}>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>Candidate Pitch</p>
                        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: '1.6', fontStyle: 'italic' }}>"{req.studentNote || req.msg}"</p>
                      </div>
                      {req.matchedSkills?.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {req.matchedSkills.map((s) => (
                            <span key={s} style={{ fontSize: '0.75rem', fontWeight: '700', padding: '0.3rem 0.7rem', borderRadius: '100px', background: 'rgba(99,102,241,0.08)', color: 'var(--accent)' }}>{s}</span>
                          ))}
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: '1.5rem' }}>
                        <button type="button" onClick={() => openProtectedPdf(req.resume, 'resume.pdf').catch((err) => alert(err.message || 'Could not open resume'))} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: '700', color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer' }}>
                          <FileText size={18} /> View Candidate Resume
                        </button>
                      </div>
                    </div>

                    <div className="card-side-col" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', borderLeft: '1px solid var(--border)', paddingLeft: '4rem', gap: '1.5rem' }}>
                      <div style={{ textAlign: 'center' }}>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI Match Score</p>
                        <h3 style={{ fontSize: '3rem', fontWeight: '800', color: getMatchColor(req.matchScore), marginTop: '0.2rem' }}>
                          {req.matchScore !== null && req.matchScore !== undefined ? `${req.matchScore}%` : '—'}
                        </h3>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                          {req.matchScore === null || req.matchScore === undefined ? 'Student has not run the AI CV scorer yet' : 'Based on resume + role overlap'}
                        </p>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', width: '100%' }}>
                        <button
                          onClick={() => handleAction(req.id, 'accept')}
                          disabled={busyId === req.id}
                          className="btn-blue"
                          style={{ width: '100%', justifyContent: 'center', background: '#22c55e', color: 'white', border: 'none', boxShadow: 'none', cursor: busyId === req.id ? 'wait' : 'pointer', opacity: busyId === req.id ? 0.7 : 1 }}
                        >
                          <Check size={18} /> Accept
                        </button>
                        <textarea
                          className="form-input"
                          rows={3}
                          value={feedbackById[req.id] || ''}
                          onChange={(e) => setFeedbackById((prev) => ({ ...prev, [req.id]: e.target.value }))}
                          placeholder="Feedback (required for decline / improvement request)"
                          style={{ resize: 'vertical' }}
                        />
                        <button
                          onClick={() => handleAction(req.id, 'decline')}
                          disabled={busyId === req.id}
                          className="btn-outline-purple"
                          style={{ width: '100%', justifyContent: 'center', borderColor: 'rgba(239, 68, 68, 0.25)', color: '#ef4444', cursor: busyId === req.id ? 'wait' : 'pointer' }}
                        >
                          <X size={18} /> Decline
                        </button>
                        <button
                          onClick={() => handleAction(req.id, 'improvement')}
                          disabled={busyId === req.id}
                          className="btn-outline-purple"
                          style={{ width: '100%', justifyContent: 'center', borderColor: 'rgba(245, 158, 11, 0.35)', color: '#f59e0b', cursor: busyId === req.id ? 'wait' : 'pointer' }}
                        >
                          Request Improvement
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )
            ) : actionedRequests.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '6rem 0', background: 'rgba(255, 255, 255, 0.65)', borderRadius: '24px', border: '1px solid var(--border)' }}>
                <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)' }}>No history entries logged yet.</p>
              </div>
            ) : (
              actionedRequests.map((req) => (
                <div key={req.id} className="glass-card" style={{ padding: '2rem 3rem', background: 'rgba(255, 255, 255, 0.6)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
                  <div>
                    <span style={{ fontSize: '0.8rem', fontWeight: '700', padding: '0.3rem 0.6rem', background: 'rgba(15, 23, 42, 0.03)', color: 'var(--text-secondary)', borderRadius: '6px' }}>{req.company} • {req.role}</span>
                    <h4 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-primary)', marginTop: '0.5rem' }}>{req.studentName}</h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>{req.college}</p>
                    {req.outcome && (
                      <p style={{ fontSize: '0.8rem', color: 'var(--accent)', marginTop: '0.4rem', fontWeight: '700' }}>Outcome: {OUTCOME_LABELS[req.outcome] || req.outcome}</p>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-secondary)' }}>
                      AI Match: <strong style={{ color: getMatchColor(req.matchScore) }}>{req.matchScore !== null && req.matchScore !== undefined ? `${req.matchScore}%` : '—'}</strong>
                    </span>
                    {statusBadge(req.status)}
                    {req.status === 'Referred' && !req.outcome && (
                      <select
                        defaultValue=""
                        disabled={busyId === req.id}
                        onChange={(e) => e.target.value && handleOutcome(req.id, e.target.value)}
                        className="form-input"
                        style={{ padding: '0.5rem 0.8rem', fontSize: '0.85rem', width: 'auto' }}
                      >
                        <option value="" disabled>Record outcome…</option>
                        {Object.entries(OUTCOME_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>{label}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 3000, background: showToast.type === 'accept' ? '#22c55e' : '#ef4444', color: 'white', padding: '1.2rem 2.2rem', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '0.8rem', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
          >
            {showToast.type === 'accept' ? <Check size={20} /> : <ShieldAlert size={20} />}
            <span style={{ fontWeight: '700' }}>{showToast.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AlumniDashboard;
