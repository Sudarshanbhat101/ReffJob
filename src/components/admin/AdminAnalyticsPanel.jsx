import React, { useContext, useEffect, useState } from 'react';
import { ReferralContext } from '../../context/ReferralContext';

const Stat = ({ label, value }) => (
  <div style={{ padding: '1.5rem', background: 'rgba(15,23,42,0.03)', borderRadius: '14px', textAlign: 'center' }}>
    <p style={{ fontSize: '1.7rem', fontWeight: '800' }}>{value ?? '—'}</p>
    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{label}</p>
  </div>
);

const AdminAnalyticsPanel = () => {
  const { fetchAdminAnalytics } = useContext(ReferralContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminAnalytics().then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="glass-card" style={{ padding: '3rem', background: '#fff', textAlign: 'center' }}>Loading…</div>;
  if (!data) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div className="glass-card" style={{ padding: '2.5rem', background: '#ffffff' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '1.5rem' }}>Referral pipeline</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
          <Stat label="Total requests" value={data.requests.total} />
          <Stat label="Referred" value={data.requests.referred} />
          <Stat label="Referral rate" value={`${data.requests.referralRate}%`} />
          <Stat label="Hired" value={data.hired} />
          <Stat label="Avg hrs admin → forward" value={data.avgHoursToForward ?? '—'} />
        </div>
      </div>

      <div className="glass-card" style={{ padding: '2.5rem', background: '#ffffff' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '1.5rem' }}>People</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
          <Stat label="Students" value={data.people.students} />
          <Stat label="Verified students" value={data.people.verifiedStudents} />
          <Stat label="Alumni" value={data.people.alumni} />
          <Stat label="Verified alumni" value={data.people.verifiedAlumni} />
        </div>
      </div>

      <div className="glass-card" style={{ padding: '2.5rem', background: '#ffffff' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '1.5rem' }}>AI (Module B)</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
          <Stat label="CV analyses run" value={data.ai.cvAnalyses} />
          <Stat label="Avg CV score" value={data.ai.avgCvScore} />
          <Stat label="Interviews completed" value={data.ai.interviewsCompleted} />
          <Stat label="Avg interview score" value={data.ai.avgInterviewScore} />
        </div>
      </div>

      {data.topCompanies.length > 0 && (
        <div className="glass-card" style={{ padding: '2.5rem', background: '#ffffff' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '1.5rem' }}>Top companies by requests</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {data.topCompanies.map((c) => (
              <div key={c.company} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 1rem', background: 'rgba(15,23,42,0.03)', borderRadius: '10px' }}>
                <span style={{ fontWeight: '600' }}>{c.company}</span>
                <span style={{ fontWeight: '800' }}>{c.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAnalyticsPanel;
