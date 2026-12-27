import React, { useContext, useEffect, useState } from 'react';
import { ReferralContext } from '../../context/ReferralContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Upload, RefreshCw, CheckCircle2, AlertTriangle, TrendingUp } from 'lucide-react';

import JdMatch from './JdMatch';

const ScoreRing = ({ score }) => {
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444';
  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;
  return (
    <div style={{ position: 'relative', width: 140, height: 140 }}>
      <svg width="140" height="140" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r="54" fill="none" stroke="rgba(15,23,42,0.06)" strokeWidth="12" />
        <circle
          cx="70" cy="70" r="54" fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          transform="rotate(-90 70 70)" style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: '2rem', fontWeight: '800', color }}>{score}</span>
        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: '700' }}>/ 100</span>
      </div>
    </div>
  );
};

const StudentCvScorer = () => {
  const { fetchLatestCvAnalysis, analyzeCv, uploadStudentResume, fetchAiStatus } = useContext(ReferralContext);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [state, setState] = useState(null); // { analysis, hasResume, stale, resumeName }
  const [status, setStatus] = useState(null);
  const [toast, setToast] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [latest, aiStatus] = await Promise.all([fetchLatestCvAnalysis(), fetchAiStatus().catch(() => null)]);
      setState(latest);
      setStatus(aiStatus);
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const runAnalysis = async (force = false) => {
    setAnalyzing(true);
    try {
      const analysis = await analyzeCv(force);
      setState((s) => ({ ...s, analysis, stale: false }));
      setToast({ type: 'success', msg: 'CV analysis complete.' });
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setAnalyzing(false);
      setTimeout(() => setToast(null), 4000);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setToast({ type: 'error', msg: 'Please upload a PDF file.' });
      return;
    }
    try {
      await uploadStudentResume(file);
      await load();
      await runAnalysis(true);
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    }
  };

  const a = state?.analysis;

  return (
    <>
      <div style={{ marginBottom: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Sparkles size={24} color="var(--accent-purple)" />
        <div>
          <h2 style={{ fontSize: '2rem', fontWeight: '800' }}>AI Resume Scorer</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            Get a rubric-based score, skill extraction, and improvement suggestions for your resume.
          </p>
        </div>
      </div>

      {status && !status.available && (
        <div style={{ padding: '1rem 1.5rem', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '14px', marginBottom: '2rem', display: 'flex', gap: '0.7rem', alignItems: 'center' }}>
          <AlertTriangle size={18} color="#ef4444" />
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>The AI service is currently unreachable. Try again in a few minutes.</span>
        </div>
      )}

      {loading ? (
        <div className="glass-card" style={{ padding: '4rem', textAlign: 'center', background: '#ffffff' }}>
          <p style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>Loading…</p>
        </div>
      ) : !state?.hasResume ? (
        <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', background: '#ffffff' }}>
          <Upload size={32} color="var(--text-muted)" style={{ marginBottom: '1rem' }} />
          <p style={{ fontWeight: '700', marginBottom: '1.25rem' }}>Upload your resume (PDF) to run the AI scorer.</p>
          <label className="btn-blue" style={{ cursor: 'pointer', display: 'inline-flex' }}>
            Upload PDF
            <input type="file" accept="application/pdf" hidden onChange={handleUpload} />
          </label>
        </div>
      ) : (
        <>
          <div className="glass-card" style={{ padding: '2rem', background: '#ffffff', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <p style={{ fontWeight: '700' }}>{state.resumeName}</p>
              {state.stale && <p style={{ fontSize: '0.85rem', color: '#f59e0b' }}>Your resume changed since the last analysis.</p>}
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <label className="btn-outline-purple" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <Upload size={16} /> Replace resume
                <input type="file" accept="application/pdf" hidden onChange={handleUpload} />
              </label>
              <button
                type="button"
                className="btn-blue"
                disabled={analyzing}
                onClick={() => runAnalysis(true)}
                style={{ cursor: analyzing ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <RefreshCw size={16} /> {analyzing ? 'Analyzing…' : a ? 'Re-analyze' : 'Run AI scorer'}
              </button>
            </div>
          </div>

          {!a && !analyzing && (
            <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', background: '#ffffff' }}>
              <p style={{ color: 'var(--text-secondary)' }}>Click "Run AI scorer" to analyze your resume.</p>
            </div>
          )}

          {a && (
            <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '2rem', alignItems: 'start' }}>
              <div className="glass-card" style={{ padding: '2.5rem', background: '#ffffff', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                <ScoreRing score={a.score} />
                {a.summary && <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textAlign: 'center' }}>{a.summary}</p>}
                {a.skills?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'center' }}>
                    {a.skills.slice(0, 14).map((s) => (
                      <span key={s} style={{ fontSize: '0.75rem', fontWeight: '700', padding: '0.3rem 0.7rem', borderRadius: '100px', background: 'rgba(99,102,241,0.08)', color: 'var(--accent)' }}>{s}</span>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {Array.isArray(a.breakdown) && a.breakdown.length > 0 && (
                  <div className="glass-card" style={{ padding: '2rem', background: '#ffffff' }}>
                    <p style={{ fontWeight: '800', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><TrendingUp size={18} color="var(--accent)" /> Score breakdown</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                      {a.breakdown.map((b, i) => (
                        <div key={i}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.3rem' }}>
                            <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>{b.label || b.category}</span>
                            <span style={{ fontWeight: '700' }}>{b.score}/{b.max ?? 100}</span>
                          </div>
                          <div style={{ height: '6px', borderRadius: '3px', background: 'rgba(15,23,42,0.06)' }}>
                            <div style={{ height: '100%', borderRadius: '3px', width: `${Math.min(100, (b.score / (b.max ?? 100)) * 100)}%`, background: 'var(--accent)' }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {a.strengths?.length > 0 && (
                  <div className="glass-card" style={{ padding: '2rem', background: '#ffffff' }}>
                    <p style={{ fontWeight: '800', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><CheckCircle2 size={18} color="#22c55e" /> Strengths</p>
                    <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {a.strengths.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                )}

                {a.issues?.length > 0 && (
                  <div className="glass-card" style={{ padding: '2rem', background: '#ffffff' }}>
                    <p style={{ fontWeight: '800', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><AlertTriangle size={18} color="#f59e0b" /> Issues found</p>
                    <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {a.issues.map((s, i) => <li key={i}>{typeof s === 'string' ? s : s.text || JSON.stringify(s)}</li>)}
                    </ul>
                  </div>
                )}

                {(a.aiSuggestions?.length > 0 || a.suggestions?.length > 0) && (
                  <div className="glass-card" style={{ padding: '2rem', background: '#ffffff' }}>
                    <p style={{ fontWeight: '800', marginBottom: '1rem' }}>Suggestions to improve</p>
                    <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {(a.aiSuggestions?.length > 0 ? a.aiSuggestions : a.suggestions).map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <JdMatch />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 3000, background: toast.type === 'success' ? '#22c55e' : '#ef4444', color: 'white', padding: '1.2rem 2.2rem', borderRadius: '16px', fontWeight: '700' }}
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default StudentCvScorer;
