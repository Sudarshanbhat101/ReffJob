import React, { useState, useEffect, useContext } from 'react';
import { ReferralContext } from '../../context/ReferralContext';
import { Bell } from 'lucide-react';
import { relativeTime } from '../../utils/studentHelpers';

const StudentNotifications = () => {
  const { fetchStudentNotifications, markNotificationsRead } = useContext(ReferralContext);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchStudentNotifications();
        setItems(data.items || []);
        await markNotificationsRead();
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [fetchStudentNotifications, markNotificationsRead]);

  return (
    <>
      <div style={{ marginBottom: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Bell size={24} color="var(--accent)" />
        <div>
          <h2 style={{ fontSize: '2rem', fontWeight: '800' }}>Notifications</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Updates on your referrals and account.</p>
        </div>
      </div>

      <div className="glass-card" style={{ padding: '2rem', background: '#ffffff' }}>
        {loading ? (
          <p style={{ color: 'var(--text-secondary)' }}>Loading...</p>
        ) : items.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontWeight: '600' }}>No notifications yet.</p>
        ) : (
          <ul style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {items.map((n) => (
              <li
                key={n.id}
                style={{
                  padding: '1.25rem',
                  borderRadius: '14px',
                  border: '1px solid var(--border)',
                  background: n.read ? 'transparent' : 'rgba(37, 99, 235, 0.04)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                  <div>
                    <p style={{ fontWeight: '800' }}>{n.title}</p>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{n.body}</p>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {relativeTime(n.createdAt)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
};

export default StudentNotifications;
