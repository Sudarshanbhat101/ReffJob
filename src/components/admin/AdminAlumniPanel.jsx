import React, { useContext, useEffect, useState } from 'react';
import { ReferralContext } from '../../context/ReferralContext';
import { Search, ShieldCheck, ShieldOff, UserX, Trash2 } from 'lucide-react';

const AdminAlumniPanel = () => {
  const { fetchAlumniDirectory, updateAlumniAdmin, clearAllAlumniAdmin } = useContext(ReferralContext);
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      setRows(await fetchAlumniDirectory({ q, status }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [status]);
  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
  }, [q]);

  const act = async (id, patch) => {
    setBusyId(id);
    try {
      await updateAlumniAdmin(id, patch);
      await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="glass-card" style={{ padding: '2.5rem', background: '#ffffff' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: '800' }}>Alumni directory ({rows.length})</h3>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)' }} />
            <input className="form-input" style={{ paddingLeft: '2.3rem', width: '220px' }} placeholder="Search name/email/company" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="form-input" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending verification</option>
          </select>
          {rows.length > 0 && (
            <button
              type="button"
              disabled={busyId === 'all'}
              onClick={async () => {
                if (!window.confirm('Delete ALL alumni accounts and signups? This cannot be undone.')) return;
                setBusyId('all');
                try {
                  await clearAllAlumniAdmin();
                  await load();
                } finally {
                  setBusyId(null);
                }
              }}
              style={{ background: 'none', border: '1px solid rgba(239,68,68,0.4)', color: '#ef4444', borderRadius: '10px', padding: '0.5rem 0.9rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: '700', fontSize: '0.85rem' }}
            >
              <Trash2 size={14} /> Clear All Alumni
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-secondary)' }}>Loading…</p>
      ) : rows.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)' }}>No alumni found.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(15,23,42,0.03)' }}>
                {['Name', 'Email', 'Company', 'Designation', 'Status', 'Accepting refs', 'Actions'].map((h) => (
                  <th key={h} style={{ textAlign: 'left', padding: '0.7rem 1rem', fontWeight: '700' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} style={{ borderTop: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.6rem 1rem', fontWeight: '700' }}>{a.name}</td>
                  <td style={{ padding: '0.6rem 1rem', color: 'var(--text-secondary)' }}>{a.email}</td>
                  <td style={{ padding: '0.6rem 1rem' }}>{a.company}</td>
                  <td style={{ padding: '0.6rem 1rem' }}>{a.designation || '—'}</td>
                  <td style={{ padding: '0.6rem 1rem' }}>
                    <span style={{ padding: '0.25rem 0.6rem', borderRadius: '100px', fontSize: '0.75rem', fontWeight: '700', background: a.verifiedByAdmin ? 'rgba(34,197,94,0.1)' : 'rgba(245,158,11,0.1)', color: a.verifiedByAdmin ? '#22c55e' : '#f59e0b' }}>
                      {a.verifiedByAdmin ? 'Verified' : 'Pending'}
                    </span>
                    {a.source === 'import' && !a.emailVerified && (
                      <span style={{ marginLeft: '0.4rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}>(not signed up)</span>
                    )}
                  </td>
                  <td style={{ padding: '0.6rem 1rem' }}>{a.acceptingRefs ? 'Yes' : 'No'}</td>
                  <td style={{ padding: '0.6rem 1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      disabled={busyId === a.id}
                      onClick={() => act(a.id, { verified: !a.verifiedByAdmin })}
                      title={a.verifiedByAdmin ? 'Revoke verification' : 'Verify'}
                      style={{ background: 'none', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.4rem 0.6rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                    >
                      {a.verifiedByAdmin ? <ShieldOff size={14} /> : <ShieldCheck size={14} />} {a.verifiedByAdmin ? 'Unverify' : 'Verify'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === a.id}
                      onClick={() => act(a.id, { deactivate: true })}
                      title="Deactivate"
                      style={{ background: 'none', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: '8px', padding: '0.4rem 0.6rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                    >
                      <UserX size={14} /> Deactivate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminAlumniPanel;
