import React, { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ReferralContext } from '../context/ReferralContext';

/** Redirects to /login if signed out, or to the user's own dashboard if signed in with the wrong role. */
const RequireRole = ({ role, children }) => {
  const { currentUser } = useContext(ReferralContext);
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (role && currentUser.role !== role) {
    const home = currentUser.role === 'student' ? '/student' : currentUser.role === 'alumni' ? '/alumni' : '/admin';
    return <Navigate to={home} replace />;
  }
  return children;
};

export default RequireRole;
