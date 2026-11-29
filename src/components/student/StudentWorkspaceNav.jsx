import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const links = [
  { to: '/student', label: 'Dashboard', exact: true },
  { to: '/student/new', label: 'New Request' },
  { to: '/student/cv-scorer', label: 'CV Scorer' },
  { to: '/student/interview', label: 'Mock Interview' },
  { to: '/student/notifications', label: 'Notifications' },
  { to: '/student/profile', label: 'Profile' },
  { to: '/student/settings', label: 'Settings' },
];

const StudentWorkspaceNav = () => {
  const { pathname } = useLocation();

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.5rem',
        background: 'rgba(15, 23, 42, 0.04)',
        padding: '0.4rem',
        borderRadius: '16px',
        marginBottom: '3rem',
        border: '1px solid var(--border)',
      }}
    >
      {links.map((link) => {
        const active = link.exact ? pathname === link.to : pathname.startsWith(link.to);
        return (
          <Link
            key={link.to}
            to={link.to}
            style={{
              flex: '1 1 auto',
              minWidth: '100px',
              textAlign: 'center',
              padding: '0.75rem 0.5rem',
              borderRadius: '12px',
              fontSize: '0.9rem',
              fontWeight: '800',
              textDecoration: 'none',
              color: active ? '#ffffff' : 'var(--text-secondary)',
              background: active ? 'linear-gradient(135deg, var(--accent), var(--accent-purple))' : 'transparent',
              boxShadow: active ? '0 8px 16px rgba(99, 102, 241, 0.12)' : 'none',
              transition: 'all 0.3s cubic-bezier(0.23, 1, 0.32, 1)',
            }}
          >
            {link.label}
          </Link>
        );
      })}
    </div>
  );
};

export default StudentWorkspaceNav;
