import React, { useContext, useState } from 'react';
import { ReferralContext } from '../../context/ReferralContext';

const JdMatch = () => {
  const { matchJd } = useContext(ReferralContext);
  const [file, setFile] = useState(null);
  const [jd, setJd] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const run = async () => {
    setBusy(true); setError(''); setResult(null);
    try { setResult(await matchJd(file, jd)); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const list = (title, items) => (
    <p><b>{title}:</b> {items.length ? items.join(', ') : 'None'}</p>
  );

  return (
    <div className="glass-card" style={{ padding: '2rem', background: '#fff', marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <h3>Analyse Resume Against Job Description</h3>
      <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files[0] || null)} />
      <textarea rows={8} value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the job description" style={{ width: '100%', padding: '0.8rem' }} />
      <button type="button" className="btn-blue" disabled={busy || !file || jd.trim().length < 30} onClick={run}>
        {busy ? 'Analysing…' : 'Analyse'}
      </button>
      {error && <p style={{ color: '#ef4444' }}>{error}</p>}
      {result && (
        <div>
          <h2>{result.score} / 100</h2>
          {list('Matched requirements', result.matched)}
          {list('Missing requirements', result.missing)}
        </div>
      )}
    </div>
  );
};

export default JdMatch;