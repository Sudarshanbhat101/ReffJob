import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ReferralContext } from '../context/ReferralContext';

const Navbar = () => {
  const { currentUser, logoutUser } = useContext(ReferralContext);
  const navigate = useNavigate();

  const handleSignOut = () => {
    logoutUser();
    navigate('/');
  };

  const getDashboardPath = () => {
    if (!currentUser) return '/login';
    if (currentUser.role === 'student') return '/student';
    if (currentUser.role === 'alumni') return '/alumni';
    return '/admin';
  };

  return (
    <nav style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      padding: '1.25rem 4rem',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      zIndex: 1000,
      background: 'rgba(255, 255, 255, 0.75)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid rgba(15, 23, 42, 0.05)',
      boxShadow: '0 4px 30px rgba(0, 0, 0, 0.01)'
    }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', textDecoration: 'none' }}>
        <div style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, var(--accent), var(--accent-purple))', borderRadius: '8px', boxShadow: '0 4px 10px rgba(37, 99, 235, 0.2)' }}></div>
        <span style={{ fontSize: '1.6rem', fontWeight: '800', letterSpacing: '-0.05em', background: 'linear-gradient(135deg, #0f172a, #1e293b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>ReffJob</span>
      </Link>

      <div style={{
        background: 'rgba(15, 23, 42, 0.03)',
        border: '1px solid rgba(15, 23, 42, 0.05)',
        padding: '0.5rem 1.5rem',
        borderRadius: '100px',
        display: 'flex',
        gap: '2.5rem',
        position: 'absolute',
        left: '50%',
        transform: 'translateX(-50%)'
      }}>
        <Link to="/" style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-secondary)', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = 'var(--accent)'} onMouseLeave={(e) => e.target.style.color = 'var(--text-secondary)'}>Home</Link>
        {currentUser ? (
          <Link to={getDashboardPath()} style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--accent)', transition: 'color 0.2s' }}>My Dashboard</Link>
        ) : (
          <>
            <Link to="/login" style={{ fontSize: '0.95rem', fontWeight: '500', color: 'var(--text-secondary)', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = 'var(--accent)'} onMouseLeave={(e) => e.target.style.color = 'var(--text-secondary)'}>Referrals</Link>
            <Link to="/login" style={{ fontSize: '0.95rem', fontWeight: '500', color: 'var(--text-secondary)', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = 'var(--accent)'} onMouseLeave={(e) => e.target.style.color = 'var(--text-secondary)'}>Network</Link>
          </>
        )}
        {/* Outreach module removed */}
      </div>

      {currentUser ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
          <span style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-secondary)' }}>{currentUser.name}</span>
          <button
            onClick={handleSignOut}
            className="btn-outline-purple"
            style={{ padding: '0.55rem 1.4rem', fontSize: '0.9rem', borderColor: 'rgba(239, 68, 68, 0.25)', color: '#ef4444' }}
            onMouseEnter={(e) => e.target.style.background = 'rgba(239, 68, 68, 0.04)'}
            onMouseLeave={(e) => e.target.style.background = 'transparent'}
          >
            Sign Out
          </button>
        </div>
      ) : (
        <Link to="/login" className="btn-blue" style={{ padding: '0.6rem 1.5rem', fontSize: '0.95rem' }}>Sign In</Link>
      )}
    </nav>
  );
};

export default Navbar;
