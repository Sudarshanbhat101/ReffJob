import React, { useContext, useState, useEffect, useCallback } from 'react';
import { ReferralContext } from '../context/ReferralContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Database,
  Clock,
  Send,
  CheckCircle,
  XCircle,
  AlertCircle,
  FileText,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { ADMIN_FILTERS, adminStatusTone, relativeTime } from '../utils/studentHelpers';
import AdminImportPanel from '../components/admin/AdminImportPanel';
import AdminAlumniPanel from '../components/admin/AdminAlumniPanel';
import AdminAnalyticsPanel from '../components/admin/AdminAnalyticsPanel';

const AdminStatusBadge = ({ label }) => {
  const tone = adminStatusTone(label);
  const styles = {
    success: { bg: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' },
    danger: { bg: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' },
    info: { bg: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' },
    warning: { bg: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' },
    pending: { bg: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' },
  };
  const s = styles[tone] || styles.pending;
  return (
    <span
      style={{
        fontSize: '0.75rem',
        fontWeight: '700',
        padding: '0.35rem 0.75rem',
        borderRadius: '100px',
        background: s.bg,
        color: s.color,
      }}
    >
      {label}
    </span>
  );
};

const AdminDashboard = () => {
  const {
    adminStats,
    authToken,
    fetchAdminDashboard,
    fetchAdminRequests,
    fetchAdminRequestDetail,
    fetchAdminAlumni,
    adminVerifyRequest,
    adminForwardRequest,
    adminImprovementRequest,
    adminRejectRequest,
    openProtectedPdf,
  } = useContext(ReferralContext);

  const [activeTab, setActiveTab] = useState('Queue');

  const [queueStats, setQueueStats] = useState({
    awaitingReview: 0,
    forwardedToAlumni: 0,
    closed: 0,
    total: 0,
  });
  const [filter, setFilter] = useState('all');
  const [requestList, setRequestList] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [alumniOptions, setAlumniOptions] = useState([]);
  const [selectedAlumniId, setSelectedAlumniId] = useState('');
  const [note, setNote] = useState('');
  const [queueLoading, setQueueLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // B2B + simulator modules removed

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadQueue = useCallback(async () => {
    if (!authToken) return;
    setQueueLoading(true);
    try {
      const [stats, list] = await Promise.all([
        fetchAdminDashboard(),
        fetchAdminRequests(filter),
      ]);
      setQueueStats(stats);
      setRequestList(list.items || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setQueueLoading(false);
    }
  }, [authToken, filter, fetchAdminDashboard, fetchAdminRequests]);

  const loadDetail = useCallback(
    async (id) => {
      if (!id || !authToken) return;
      try {
        const d = await fetchAdminRequestDetail(id);
        setDetail(d);
        setSelectedAlumniId(d.assignedAlumni?.id || '');
        const alumni = await fetchAdminAlumni(d.job?.company);
        setAlumniOptions(alumni);
        if (!d.assignedAlumni?.id && alumni.length) {
          setSelectedAlumniId(alumni[0].id);
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    },
    [authToken, fetchAdminRequestDetail, fetchAdminAlumni]
  );

  useEffect(() => {
    if (activeTab === 'Queue') loadQueue();
  }, [activeTab, loadQueue]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
    else setDetail(null);
  }, [selectedId, loadDetail]);

  const refreshAfterAction = async (id) => {
    await Promise.all([loadQueue(), loadDetail(id)]);
  };

  const runAction = async (fn) => {
    if (!selectedId) return;
    setActionLoading(true);
    try {
      await fn();
      showToast('Action completed');
      await refreshAfterAction(selectedId);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAccept = () =>
    runAction(() => adminVerifyRequest(selectedId, note || undefined));

  const handleForward = () => {
    if (!selectedAlumniId) {
      showToast('Select an alumni to forward', 'error');
      return;
    }
    runAction(() => adminForwardRequest(selectedId, selectedAlumniId, note || undefined));
  };

  const handleImprovement = () => {
    if (!note.trim()) {
      showToast('Note is required for improvements', 'error');
      return;
    }
    runAction(() => adminImprovementRequest(selectedId, note));
  };

  const handleDecline = () => {
    if (!note.trim()) {
      showToast('Decline reason is required', 'error');
      return;
    }
    runAction(() => adminRejectRequest(selectedId, note));
  };

  const platformStats = [
    { label: 'Referral Requests', count: adminStats.requestCount, desc: 'Total submissions', icon: Database, color: 'var(--accent-purple)' },
    { label: 'Active Openings', count: adminStats.jobCount, desc: 'Alumni roles', icon: Database, color: 'var(--accent)' },
    { label: 'Platform Users', count: adminStats.userCount, desc: 'Registered accounts', icon: Database, color: 'var(--accent)' },
    { label: 'System Health', count: 'OK', desc: 'API + DB running', icon: Database, color: '#22c55e' },
  ];

  const queueStatCards = [
    { label: 'Awaiting Review', count: queueStats.awaitingReview, desc: 'Needs admin action', icon: Clock, color: '#f59e0b' },
    { label: 'Forwarded To Alumni', count: queueStats.forwardedToAlumni, desc: 'In alumni review', icon: Send, color: '#3b82f6' },
    { label: 'Closed', count: queueStats.closed, desc: 'Referred, rejected, or closed', icon: CheckCircle, color: '#22c55e' },
    { label: 'Total Requests', count: queueStats.total, desc: 'All referral requests', icon: Database, color: 'var(--accent-purple)' },
  ];

  const statCards = activeTab === 'Queue' ? queueStatCards : platformStats;

  return (
    <div className="dashboard-page" style={{ minHeight: '100vh', padding: '8rem 4rem 6rem', position: 'relative' }}>
      <div className="glowing-blob-container">
        <div className="glowing-blob blob-blue blob-float-1" style={{ top: '-10%', left: '-10%' }} />
        <div className="glowing-blob blob-violet blob-float-2" style={{ bottom: '-10%', right: '-10%' }} />
      </div>

      <div className="container" style={{ position: 'relative', zIndex: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '4rem' }}>
          <div>
            <span style={{ color: 'var(--accent-purple)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.15em', fontSize: '0.85rem' }}>
              System Administrator Workspace
            </span>
            <h2 style={{ fontSize: '2.5rem', fontWeight: '800', letterSpacing: '-0.03em', marginTop: '0.5rem' }}>ReffJob Platform Admin Console</h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              {activeTab === 'Queue'
                ? 'Review referral requests, verify students, and forward to alumni.'
                : 'Manage college B2B leads and monitor mock AI engines.'}
            </p>
          </div>
        </div>

        <div className="grid-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '2rem', marginBottom: '5rem' }}>
          {statCards.map((stat, i) => {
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

        <div style={{ display: 'flex', gap: '2.5rem', borderBottom: '1px solid var(--border)', marginBottom: '3rem', paddingBottom: '0.5rem', flexWrap: 'wrap' }}>
          {[
            { id: 'Queue', label: `Request Queue (${queueStats.total})` },
            { id: 'Alumni', label: 'Alumni Directory' },
            { id: 'Import', label: 'Import Data' },
            { id: 'Analytics', label: 'Analytics' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                fontSize: '1.2rem',
                fontWeight: '800',
                color: activeTab === tab.id ? 'var(--accent)' : 'var(--text-muted)',
                borderBottom: activeTab === tab.id ? '3px solid var(--accent)' : 'none',
                paddingBottom: '0.6rem',
                transition: 'all 0.2s',
                cursor: 'pointer',
                background: 'none',
                border: 'none',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {toast && (
          <div
            className="glass-card"
            style={{
              padding: '1rem 1.5rem',
              marginBottom: '1.5rem',
              background: toast.type === 'error' ? 'rgba(239,68,68,0.08)' : 'rgba(34,197,94,0.08)',
              color: toast.type === 'error' ? '#ef4444' : '#22c55e',
              fontWeight: '600',
            }}
          >
            {toast.msg}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {activeTab === 'Queue' && (
            <>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                {ADMIN_FILTERS.map((f) => (
                  <button
                    key={f.key}
                    onClick={() => {
                      setFilter(f.key);
                      setSelectedId(null);
                    }}
                    className="form-input"
                    style={{
                      width: 'auto',
                      padding: '0.5rem 1rem',
                      fontSize: '0.85rem',
                      fontWeight: filter === f.key ? '700' : '500',
                      borderColor: filter === f.key ? 'var(--accent)' : 'var(--border)',
                      background: filter === f.key ? 'var(--accent-purple-glow)' : '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="grid-2-split" style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: '2rem', alignItems: 'start' }}>
                <div className="glass-card" style={{ padding: '1.5rem', background: '#ffffff' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '1.25rem' }}>
                    Requests ({requestList.length})
                    {queueLoading && <Loader2 size={16} style={{ marginLeft: '0.5rem', display: 'inline', animation: 'spin 1s linear infinite' }} />}
                  </h3>
                  {requestList.length === 0 ? (
                    <p style={{ color: 'var(--text-secondary)', padding: '2rem 0', textAlign: 'center' }}>No requests in this filter.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '640px', overflowY: 'auto' }}>
                      {requestList.map((req) => (
                        <button
                          key={req.id}
                          onClick={() => setSelectedId(req.id)}
                          style={{
                            textAlign: 'left',
                            padding: '1.25rem',
                            borderRadius: '12px',
                            border: selectedId === req.id ? '2px solid var(--accent)' : '1px solid var(--border)',
                            background: selectedId === req.id ? 'var(--accent-purple-glow)' : 'rgba(15,23,42,0.02)',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                            <div>
                              <p style={{ fontWeight: '800', fontSize: '1rem' }}>
                                {req.jobTitle} · {req.company}
                              </p>
                              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                                Student: {req.studentName}
                              </p>
                              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                                Job ID: {req.jobId} · {relativeTime(req.createdAt)}
                              </p>
                            </div>
                            <AdminStatusBadge label={req.statusLabel} />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="glass-card" style={{ padding: '2rem', background: '#ffffff', minHeight: '400px' }}>
                  {!detail ? (
                    <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '4rem 0' }}>Select a request to review.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: '800' }}>Review</h3>
                        <AdminStatusBadge label={detail.statusLabel} />
                      </div>

                      <section>
                        <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.08em' }}>STUDENT</p>
                        <p style={{ fontWeight: '700', marginTop: '0.35rem' }}>{detail.student?.name}</p>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{detail.student?.email}</p>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{detail.student?.college}</p>
                      </section>

                      <section>
                        <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.08em' }}>JOB</p>
                        <p style={{ fontWeight: '700', marginTop: '0.35rem' }}>
                          {detail.job?.title} · {detail.job?.company}
                        </p>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>ID: {detail.job?.jobId}</p>
                        {detail.job?.jobUrl && (
                          <a
                            href={detail.job.jobUrl.startsWith('http') ? detail.job.jobUrl : `https://${detail.job.jobUrl}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.5rem', color: 'var(--accent)', fontSize: '0.9rem' }}
                          >
                            Open job link <ExternalLink size={14} />
                          </a>
                        )}
                      </section>

                      <section>
                        <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.08em' }}>RESUME</p>
                        {detail.resume?.hasResume ? (
                          <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => openProtectedPdf(detail.resume.previewUrl, detail.resume.fileName || 'resume.pdf').catch((err) => showToast(err.message || 'Could not open resume', 'error'))}
                              className="btn-blue"
                              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', cursor: 'pointer' }}
                            >
                              <FileText size={14} /> Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => openProtectedPdf(detail.resume.downloadUrl, detail.resume.fileName || 'resume.pdf', { download: true }).catch((err) => showToast(err.message || 'Could not download resume', 'error'))}
                              className="form-input"
                              style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                            >
                              Download
                            </button>
                          </div>
                        ) : (
                          <p style={{ marginTop: '0.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>No resume on file.</p>
                        )}
                      </section>

                      {detail.canForward && (
                        <div>
                          <label style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
                            Assign alumni at {detail.job?.company}
                          </label>
                          <select
                            className="form-input"
                            value={selectedAlumniId}
                            onChange={(e) => setSelectedAlumniId(e.target.value)}
                            style={{ marginTop: '0.5rem' }}
                          >
                            {alumniOptions.length === 0 ? (
                              <option value="">No alumni accepting referrals yet</option>
                            ) : (
                              alumniOptions.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.label}
                                </option>
                              ))
                            )}
                          </select>
                        </div>
                      )}

                      <div>
                        <label style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Notes</label>
                        <textarea
                          className="form-input"
                          rows={3}
                          placeholder="Optional note (required for improvements/rejection)"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          style={{ marginTop: '0.5rem', resize: 'vertical' }}
                        />
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                        {detail.canVerify && (
                          <button
                            type="button"
                            className="btn-blue"
                            disabled={actionLoading}
                            onClick={handleAccept}
                            style={{ background: '#22c55e' }}
                          >
                            {actionLoading ? <Loader2 size={16} /> : <CheckCircle size={16} />} Accept
                          </button>
                        )}
                        {detail.canForward && (
                          <button type="button" className="btn-blue" disabled={actionLoading} onClick={handleForward}>
                            {actionLoading ? <Loader2 size={16} /> : <Send size={16} />} Approve &amp; Forward
                          </button>
                        )}
                        {detail.canImprovement && (
                          <button
                            type="button"
                            className="btn-blue"
                            disabled={actionLoading}
                            onClick={handleImprovement}
                            style={{ background: '#f59e0b' }}
                          >
                            <AlertCircle size={16} /> Request Improvement
                          </button>
                        )}
                        {detail.canReject && (
                          <button
                            type="button"
                            className="btn-blue"
                            disabled={actionLoading}
                            onClick={handleDecline}
                            style={{ background: '#ef4444' }}
                          >
                            <XCircle size={16} /> Decline
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* B2B + Simulator modules removed */}
          {activeTab === 'Alumni' && <AdminAlumniPanel />}
          {activeTab === 'Import' && <AdminImportPanel />}
          {activeTab === 'Analytics' && <AdminAnalyticsPanel />}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
