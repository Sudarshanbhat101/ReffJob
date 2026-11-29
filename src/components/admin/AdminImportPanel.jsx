import React, { useContext, useState } from 'react';
import { ReferralContext } from '../../context/ReferralContext';
import { UploadCloud, FileWarning, CheckCircle2, Info } from 'lucide-react';

const AdminImportPanel = () => {
  const { importCsv } = useContext(ReferralContext);
  const [kind, setKind] = useState('students');
  const [file, setFile] = useState(null);
  const [dryRun, setDryRun] = useState(true);
  const [sendInvites, setSendInvites] = useState(false);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const run = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      const result = await importCsv(kind, file, { dryRun, sendInvites });
      setSummary(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div className="glass-card" style={{ padding: '2.5rem', background: '#ffffff' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '0.5rem' }}>Bulk import from the HOD's data</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          Upload a CSV with a header row. Columns are matched by name (case-insensitive) — e.g. Name, Email, USN, Branch, Batch/Year for students,
          or Name, Email, Company, Designation for alumni. Only email domains allowed to sign in will be imported.
        </p>

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          {['students', 'alumni'].map((k) => (
            <button
              key={k}
              onClick={() => { setKind(k); setSummary(null); }}
              className="form-input"
              style={{ width: 'auto', padding: '0.6rem 1.2rem', fontWeight: kind === k ? '800' : '600', borderColor: kind === k ? 'var(--accent)' : 'var(--border)', background: kind === k ? 'var(--accent-purple-glow)' : '#fff', cursor: 'pointer' }}
            >
              {k === 'students' ? 'Students' : 'Alumni'}
            </button>
          ))}
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', padding: '2.5rem', border: '1px dashed var(--border)', borderRadius: '16px', cursor: 'pointer', marginBottom: '1.5rem' }}>
          <UploadCloud size={28} color="var(--text-muted)" />
          <span style={{ fontWeight: '700' }}>{file ? file.name : 'Choose a .csv file'}</span>
          <input type="file" accept=".csv,text/csv" hidden onChange={(e) => { setFile(e.target.files?.[0] || null); setSummary(null); }} />
        </label>

        <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={dryRun} onChange={(e) => setDryRun(e.target.checked)} />
            <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>Dry run (preview only, no changes saved)</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: dryRun ? 'not-allowed' : 'pointer', opacity: dryRun ? 0.5 : 1 }}>
            <input type="checkbox" checked={sendInvites} disabled={dryRun} onChange={(e) => setSendInvites(e.target.checked)} />
            <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>Email invites to new/unverified people</span>
          </label>
        </div>

        <button type="button" className="btn-blue" disabled={!file || loading} onClick={run} style={{ cursor: !file || loading ? 'not-allowed' : 'pointer', opacity: !file || loading ? 0.6 : 1 }}>
          {loading ? 'Processing…' : dryRun ? 'Preview import' : 'Run import'}
        </button>

        {error && (
          <div style={{ marginTop: '1.5rem', padding: '1rem 1.5rem', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '14px', display: 'flex', gap: '0.7rem', alignItems: 'center' }}>
            <FileWarning size={18} color="#ef4444" />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{error}</span>
          </div>
        )}
      </div>

      {summary && (
        <div className="glass-card" style={{ padding: '2.5rem', background: '#ffffff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.5rem' }}>
            {summary.dryRun ? <Info size={18} color="#3b82f6" /> : <CheckCircle2 size={18} color="#22c55e" />}
            <h4 style={{ fontWeight: '800' }}>{summary.dryRun ? 'Preview (nothing saved yet)' : 'Import complete'}</h4>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
            {[
              ['Total rows', summary.total],
              ['Created', summary.created],
              ['Updated', summary.updated],
              ['Unchanged', summary.unchanged],
              ['Errors', summary.errors],
            ].map(([label, val]) => (
              <div key={label} style={{ padding: '1rem', background: 'rgba(15,23,42,0.03)', borderRadius: '12px', textAlign: 'center' }}>
                <p style={{ fontSize: '1.4rem', fontWeight: '800' }}>{val}</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{label}</p>
              </div>
            ))}
          </div>
          {!summary.dryRun && summary.invitesSent > 0 && (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>Sent {summary.invitesSent} invite email(s).</p>
          )}
          {summary.rows.filter((r) => r.status === 'error').length > 0 && (
            <div style={{ maxHeight: '260px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '12px' }}>
              <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'rgba(15,23,42,0.03)' }}>
                    <th style={{ textAlign: 'left', padding: '0.6rem 1rem' }}>Row</th>
                    <th style={{ textAlign: 'left', padding: '0.6rem 1rem' }}>Email</th>
                    <th style={{ textAlign: 'left', padding: '0.6rem 1rem' }}>Problem</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.rows.filter((r) => r.status === 'error').map((r) => (
                    <tr key={r.row} style={{ borderTop: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.5rem 1rem' }}>{r.row}</td>
                      <td style={{ padding: '0.5rem 1rem' }}>{r.email || '—'}</td>
                      <td style={{ padding: '0.5rem 1rem', color: '#ef4444' }}>{r.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminImportPanel;
