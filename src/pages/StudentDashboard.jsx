import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { ReferralContext } from '../context/ReferralContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Clock,
  ShieldAlert,
  ArrowRight,
  FileText,
  Database,
  Search,
  Upload,
  Eye,
  Briefcase,
  Sparkles,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';
import { displayStatus } from '../utils/studentHelpers';

const StatusBadge = ({ status }) => {
  const { label, tone } = displayStatus(status);
  if (tone === 'success') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.8rem', borderRadius: '100px', fontSize: '0.8rem', fontWeight: '700', background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
        <Check size={14} /> {label}
      </span>
    );
  }
  if (tone === 'danger') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.8rem', borderRadius: '100px', fontSize: '0.8rem', fontWeight: '700', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}>
        <ShieldAlert size={14} /> {label}
      </span>
    );
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.8rem', borderRadius: '100px', fontSize: '0.8rem', fontWeight: '700', background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
      <Clock size={14} /> {label}
    </span>
  );
};

const StudentDashboard = () => {
  const {
    currentUser,
    authToken,
    fetchStudentDashboard,
    fetchStudentRequests,
    fetchStudentResume,
    uploadStudentResume,
    openProtectedPdf,
    resubmitStudentRequest,
  } = useContext(ReferralContext);

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, inReview: 0, referred: 0, rejected: 0 });
  const [ai, setAi] = useState(null);
  const [requestList, setRequestList] = useState([]);
  const [resume, setResume] = useState(null);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);
  const [resubmitOpenId, setResubmitOpenId] = useState(null);
  const [resubmitNote, setResubmitNote] = useState('');
  const [resubmitting, setResubmitting] = useState(false);

  const load = async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const [dash, reqs, cv] = await Promise.all([
        fetchStudentDashboard(),
        fetchStudentRequests({ limit: 50, q: search || undefined }),
        fetchStudentResume(),
      ]);
      setStats(dash.stats || { total: 0, inReview: 0, referred: 0, rejected: 0 });
      setAi(dash.ai || null);
      setRequestList(reqs.items || []);
      setResume(cv.resume);
    } catch (err) {
      setToast({ msg: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleResubmit = async (id) => {
    setResubmitting(true);
    try {
      await resubmitStudentRequest(id, resubmitNote);
      setToast({ msg: 'Request resubmitted for admin review.', type: 'success' });
      setResubmitOpenId(null);
      setResubmitNote('');
      await load();
    } catch (err) {
      setToast({ msg: err.message, type: 'error' });
    } finally {
      setResubmitting(false);
    }
  };

  useEffect(() => {
    load();
  }, [authToken]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (authToken) load();
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const handleOpenPdf = async (url, fileName) => {
    try {
      await openProtectedPdf(url, fileName);
    } catch (err) {
      setToast({ msg: err.message || 'Could not open resume.', type: 'error' });
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setToast({ msg: 'Please upload a PDF file only.', type: 'error' });
      return;
    }
    try {
      const result = await uploadStudentResume(file);
      setResume(result.resume);
      setToast({ msg: 'Resume uploaded successfully.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err.message, type: 'error' });
    }
  };

  const statCards = [
    { label: 'Total Requests', count: stats.total, desc: 'All time', icon: Briefcase, color: 'var(--accent)' },
    { label: 'In Review', count: stats.inReview, desc: 'Pending', icon: Clock, color: '#f59e0b' },
    { label: 'Referred', count: stats.referred, desc: 'Successful', icon: Check, color: '#22c55e' },
    { label: 'Rejected', count: stats.rejected, desc: 'Not selected', icon: ShieldAlert, color: '#ef4444' },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '3rem', flexWrap: 'wrap', gap: '1.5rem' }}>
        <div>
          <span style={{ color: 'var(--accent)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.15em', fontSize: '0.85rem' }}>
            Student Center
          </span>
          <h2 style={{ fontSize: '2.5rem', fontWeight: '800', letterSpacing: '-0.03em', marginTop: '0.5rem' }}>
            Welcome, {currentUser?.name || 'Student'}!
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            Track your referral requests and feedback. College: <strong>{currentUser?.companyOrCollege || '—'}</strong>
          </p>
        </div>
        <Link to="/student/new" className="btn-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
          New request <ArrowRight size={18} />
        </Link>
      </div>

      <div style={{ position: 'relative', marginBottom: '3rem' }}>
        <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
        <input
          type="search"
          className="form-input"
          placeholder="Search requests, companies, job titles..."
          style={{ paddingLeft: '3rem' }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="glass-card" style={{ padding: '4rem', textAlign: 'center', background: '#ffffff' }}>
          <p style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>Loading your workspace...</p>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
            {statCards.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="glass-card" style={{ padding: '2rem', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>{stat.label}</p>
                    <h4 style={{ fontSize: '2rem', fontWeight: '800', marginTop: '0.4rem' }}>{stat.count}</h4>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{stat.desc}</p>
                  </div>
                  <div style={{ padding: '0.8rem', borderRadius: '12px', background: 'rgba(15, 23, 42, 0.03)', color: stat.color }}>
                    <Icon size={24} />
                  </div>
                </div>
              );
            })}
          </div>

          {ai && (
            <div className="glass-card" style={{ padding: '2rem', background: '#ffffff', marginBottom: '2.5rem', display: 'flex', flexWrap: 'wrap', gap: '2rem', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ padding: '0.8rem', borderRadius: '12px', background: 'rgba(99,102,241,0.08)', color: 'var(--accent)' }}>
                  <Sparkles size={22} />
                </div>
                <div>
                  <p style={{ fontWeight: '800' }}>AI CV score: {ai.cvScore !== null ? `${ai.cvScore}/100` : 'Not analyzed yet'}</p>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Mock interviews: {ai.interviews.remaining}/{ai.interviews.quota} remaining
                    {ai.interviews.lastScore !== null ? ` · Last score: ${ai.interviews.lastScore}/100` : ''}
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
                <Link to="/student/cv-scorer" className="btn-outline-purple" style={{ textDecoration: 'none', cursor: 'pointer' }}>
                  {ai.cvScore !== null ? 'View CV analysis' : 'Run AI CV scorer'}
                </Link>
                <Link to="/student/interview" className="btn-blue" style={{ textDecoration: 'none', cursor: 'pointer' }}>
                  Start mock interview
                </Link>
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2.5rem' }}>
            <section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.35rem', fontWeight: '800' }}>My referral requests</h3>
                <Link to="/student/new" style={{ color: 'var(--accent)', fontWeight: '700', fontSize: '0.9rem' }}>
                  Create request →
                </Link>
              </div>
              {requestList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem 2rem', background: 'rgba(255, 255, 255, 0.65)', borderRadius: '24px', border: '1px solid var(--border)' }}>
                  <Database size={40} style={{ color: 'var(--text-muted)', marginBottom: '1rem', opacity: 0.6 }} />
                  <p style={{ fontWeight: '600', color: 'var(--text-secondary)' }}>No referral requests yet.</p>
                  <Link to="/student/new" style={{ color: 'var(--accent)', fontWeight: '700', marginTop: '0.5rem', display: 'inline-block' }}>
                    Submit your first request
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {requestList.map((req) => (
                    <div key={req.id} className="glass-card grid-request-card" style={{ padding: '2rem', background: '#ffffff', display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem', alignItems: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: '800', padding: '0.35rem 0.8rem', background: 'var(--accent-purple-glow)', color: 'var(--accent-purple)', borderRadius: '6px' }}>
                            {req.company}
                          </span>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                            {new Date(req.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <h4 style={{ fontSize: '1.25rem', fontWeight: '800' }}>{req.jobTitle || req.role}</h4>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          Progress: <strong style={{ color: 'var(--accent)' }}>{req.progress ?? 0}%</strong>
                          {typeof req.matchScore === 'number' ? ` · AI match: ${req.matchScore}%` : ''}
                          {req.jobId ? ` · Ref: ${req.jobId.slice(0, 40)}${req.jobId.length > 40 ? '…' : ''}` : ''}
                        </p>
                        {req.reviewComment && (
                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', padding: '0.9rem 1rem', background: 'rgba(245, 158, 11, 0.06)', border: '1px solid rgba(245, 158, 11, 0.2)', borderRadius: '12px' }}>
                            <MessageSquare size={16} color="#f59e0b" style={{ marginTop: '0.15rem', flexShrink: 0 }} />
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{req.reviewComment}</p>
                          </div>
                        )}
                        {req.resume && (
                          <button
                            type="button"
                            onClick={() => handleOpenPdf(req.resume, 'resume.pdf')}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--accent)', fontWeight: '700', fontSize: '0.9rem', background: 'none', border: 'none', cursor: 'pointer', width: 'fit-content' }}
                          >
                            <FileText size={16} /> View CV
                          </button>
                        )}
                        {req.canResubmit && (
                          resubmitOpenId === req.id ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                              <textarea
                                className="form-input"
                                rows={2}
                                placeholder="Anything you'd like the admin to know before resubmitting (optional)"
                                value={resubmitNote}
                                onChange={(e) => setResubmitNote(e.target.value)}
                                style={{ resize: 'vertical' }}
                              />
                              <div style={{ display: 'flex', gap: '0.6rem' }}>
                                <button type="button" className="btn-blue" disabled={resubmitting} onClick={() => handleResubmit(req.id)} style={{ cursor: 'pointer' }}>
                                  <RefreshCw size={14} /> {resubmitting ? 'Resubmitting…' : 'Confirm resubmit'}
                                </button>
                                <button type="button" onClick={() => { setResubmitOpenId(null); setResubmitNote(''); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontWeight: '600' }}>
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setResubmitOpenId(req.id)}
                              className="btn-outline-purple"
                              style={{ width: 'fit-content', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                            >
                              <RefreshCw size={14} /> Resubmit for review
                            </button>
                          )
                        )}
                      </div>
                      <div className="card-side-col-sm" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', borderLeft: '1px solid var(--border)', paddingLeft: '2rem' }}>
                        <StatusBadge status={req.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <FileText size={20} color="var(--accent)" />
                <h3 style={{ fontSize: '1.35rem', fontWeight: '800' }}>Resume</h3>
              </div>
              <div className="glass-card" style={{ padding: '2.5rem', background: '#ffffff' }}>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
                  Keep your resume updated to increase your chances of referral.
                </p>
                {!resume ? (
                  <div style={{ textAlign: 'center', padding: '2rem', border: '1px dashed var(--border)', borderRadius: '16px' }}>
                    <Upload size={32} color="var(--text-muted)" style={{ marginBottom: '1rem' }} />
                    <p style={{ fontWeight: '600', marginBottom: '1rem' }}>No resume uploaded</p>
                    <label className="btn-blue" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                      Upload PDF
                      <input type="file" accept="application/pdf" hidden onChange={handleResumeUpload} />
                    </label>
                  </div>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', padding: '1.25rem', background: 'rgba(15, 23, 42, 0.03)', borderRadius: '14px', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <FileText size={28} color="var(--accent)" />
                      <div>
                        <p style={{ fontWeight: '800' }}>{resume.originalName}</p>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          Uploaded {new Date(resume.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenPdf(resume.downloadUrl, resume.originalName)}
                        className="btn-outline-purple"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}
                      >
                        <Eye size={16} /> View
                      </button>
                      <label className="btn-blue" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Upload size={16} /> Replace
                        <input type="file" accept="application/pdf" hidden onChange={handleResumeUpload} />
                      </label>
                    </div>
                  </div>
                )}
                <Link to="/student/profile" style={{ display: 'inline-block', marginTop: '1.25rem', color: 'var(--accent-purple)', fontWeight: '700', fontSize: '0.9rem' }}>
                  Edit in profile →
                </Link>
              </div>
            </section>
          </div>
        </>
      )}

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
              fontWeight: '700',
            }}
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default StudentDashboard;
