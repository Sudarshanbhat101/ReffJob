import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ReferralContext } from '../context/ReferralContext';
import { Mail, Shield, User, ArrowRight, Lock, BookOpen, Building2, KeyRound, Eye, EyeOff } from 'lucide-react';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const Login = () => {
  const { loginUser, loginWithGoogle, registerUser, requestOtp, verifyOtpUser, startPasswordReset, completePasswordReset, currentUser } = useContext(ReferralContext);
  const [isSignUp, setIsSignUp] = useState(false);
  const [step, setStep] = useState('form'); // form | otp | reset
  const [otpPurpose, setOtpPurpose] = useState('signup'); // signup | password_reset

  const [role, setRole] = useState('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [companyOrCollege, setCompanyOrCollege] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isAnimating, setIsAnimating] = useState(false);
  const navigate = useNavigate();

  const isAdmin = role === 'admin';
  const usesOtp = !isAdmin && (step === 'otp' || step === 'reset');
  const [googleReady, setGoogleReady] = useState(false);
  const [googleError, setGoogleError] = useState('');

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    if (window.google?.accounts?.id) {
      setGoogleReady(true);
      return;
    }
    const existing = document.querySelector('script[data-google-identity]');
    if (existing) return;
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleIdentity = 'true';
    script.onload = () => setGoogleReady(true);
    script.onerror = () => setGoogleError('Could not load Google Sign-In');
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    if (!googleReady || !GOOGLE_CLIENT_ID) return;
    if (isAdmin) return;
    const el = document.getElementById('googleSignInBtn');
    if (!el) return;
    el.innerHTML = '';
    try {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (resp) => {
          resetMessages();
          setIsAnimating(true);
          try {
            await loginWithGoogle(resp.credential, role);
          } catch (err) {
            setErrorMessage(err.message || 'Google sign-in failed');
          } finally {
            setIsAnimating(false);
          }
        },
      });
      window.google.accounts.id.renderButton(el, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        width: 420,
      });
    } catch {
      setGoogleError('Google Sign-In initialization failed');
    }
  }, [googleReady, role, isAdmin]);

  const passwordMeetsRules = (value) => {
    if (!value || value.length < 8) return false;
    if (!/\d/.test(value)) return false;
    if (!/[^A-Za-z0-9]/.test(value)) return false;
    return true;
  };

  const ALLOWED_EMAIL_DOMAIN = 'gmail.com';
  const emailMeetsDomain = (value) => {
    const lower = (value || '').trim().toLowerCase();
    const parts = lower.split('@');
    return parts.length === 2 && parts[1] === ALLOWED_EMAIL_DOMAIN;
  };

  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === 'student') navigate('/student');
      else if (currentUser.role === 'alumni') navigate('/alumni');
      else if (currentUser.role === 'admin') navigate('/admin');
    }
  }, [currentUser, navigate]);

  const resetMessages = () => {
    setErrorMessage('');
    setInfoMessage('');
  };

  const goToOtpStep = (message, purpose = 'signup') => {
    setStep('otp');
    setOtpPurpose(purpose);
    setInfoMessage(message);
    setErrorMessage('');
    setOtpCode('');
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    resetMessages();
    if (!emailMeetsDomain(email)) {
      setErrorMessage(`Please use a @${ALLOWED_EMAIL_DOMAIN} email address.`);
      return;
    }
    if (!passwordMeetsRules(password)) {
      setErrorMessage('Password must be 8+ chars and include 1 number + 1 special character.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }
    setIsAnimating(true);
    try {
      const result = await registerUser(name, email, password, role, companyOrCollege);
      if (result?.requiresOtp) {
        goToOtpStep(result.message, 'signup');
      }
      setIsAnimating(false);
    } catch (err) {
      setIsAnimating(false);
      setErrorMessage(err.message || 'Sign up failed');
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    resetMessages();
    setIsAnimating(true);
    try {
      await loginUser(email, password, role);
      setIsAnimating(false);
    } catch (err) {
      setIsAnimating(false);
      setErrorMessage(err.message || 'Login failed');
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    resetMessages();
    if (!otpCode || otpCode.length < 6) {
      setErrorMessage('Enter the 6-digit code from your email');
      return;
    }
    setIsAnimating(true);
    try {
      await verifyOtpUser(email, otpCode.trim(), role);
      setIsAnimating(false);
    } catch (err) {
      setIsAnimating(false);
      setErrorMessage(err.message || 'Verification failed');
    }
  };

  const handleResendOtp = async () => {
    resetMessages();
    setIsAnimating(true);
    try {
      const msg = await requestOtp(email, role, otpPurpose, name, companyOrCollege);
      setInfoMessage(msg);
      setIsAnimating(false);
    } catch (err) {
      setIsAnimating(false);
      setErrorMessage(err.message || 'Could not resend code');
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    resetMessages();
    setIsAnimating(true);
    try {
      await loginUser(email, password, 'admin');
      setIsAnimating(false);
    } catch (err) {
      setIsAnimating(false);
      setErrorMessage(err.message || 'Login failed');
    }
  };

  const handleForgotPasswordStart = async (e) => {
    e.preventDefault();
    resetMessages();
    setIsAnimating(true);
    try {
      const msg = await startPasswordReset(email, role);
      setOtpPurpose('password_reset');
      setStep('reset');
      setInfoMessage(msg);
      setOtpCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setIsAnimating(false);
    } catch (err) {
      setIsAnimating(false);
      setErrorMessage(err.message || 'Could not send code');
    }
  };

  const handleForgotPasswordComplete = async (e) => {
    e.preventDefault();
    resetMessages();
    if (!otpCode || otpCode.length < 6) {
      setErrorMessage('Enter the 6-digit code from your email');
      return;
    }
    if (!passwordMeetsRules(newPassword)) {
      setErrorMessage('Password must be 8+ chars and include 1 number + 1 special character.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }
    setIsAnimating(true);
    try {
      await completePasswordReset(email, role, otpCode.trim(), newPassword);
      setIsAnimating(false);
      setInfoMessage('Password updated. You can sign in now.');
      setStep('form');
      setPassword('');
      setConfirmPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setOtpCode('');
    } catch (err) {
      setIsAnimating(false);
      setErrorMessage(err.message || 'Password reset failed');
    }
  };

  const handleRoleChange = (newRole) => {
    setRole(newRole);
    setStep('form');
    resetMessages();
    setOtpCode('');
    setPassword('');
    setConfirmPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
  };

  const titleSentence = {
    hidden: { opacity: 1 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const letterVariants = {
    hidden: { opacity: 0, y: 20, filter: 'blur(5px)' },
    visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { type: 'spring', damping: 12 } },
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '8rem 2rem',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div className="glowing-blob-container">
        <div className="glowing-blob blob-blue blob-float-1" style={{ top: '-10%', left: '-10%' }} />
        <div className="glowing-blob blob-violet blob-float-2" style={{ bottom: '-10%', right: '-10%' }} />
      </div>

      <div style={{ width: '100%', maxWidth: '520px', position: 'relative', zIndex: 10 }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.8rem', marginBottom: '1.5rem' }}>
            <img
              src="/reffjob-logo.svg"
              alt="ReffJob logo"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                boxShadow: '0 4px 10px rgba(37, 99, 235, 0.2)',
              }}
            />
            <span style={{ fontSize: '1.8rem', fontWeight: '800', letterSpacing: '-0.05em', color: 'var(--text-primary)' }}>
              ReffJob Portal
            </span>
          </div>

          <motion.h2
            variants={titleSentence}
            initial="hidden"
            animate="visible"
            style={{ fontSize: '2.2rem', fontWeight: '800', marginBottom: '0.8rem', letterSpacing: '-0.03em' }}
          >
            {step === 'otp' ? (
              <motion.span variants={letterVariants} style={{ display: 'inline-block' }}>
                Verify Email
              </motion.span>
            ) : isSignUp ? (
              ['Join', 'ReffJob.'].map((word, i) => (
                <motion.span key={i} variants={letterVariants} style={{ display: 'inline-block', marginRight: '0.5rem' }}>
                  {word}
                </motion.span>
              ))
            ) : (
              ['Welcome', 'Back.'].map((word, i) => (
                <motion.span key={i} variants={letterVariants} style={{ display: 'inline-block', marginRight: '0.5rem' }}>
                  {word}
                </motion.span>
              ))
            )}
          </motion.h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.98rem' }}>
            {step === 'otp'
              ? 'Enter the 6-digit code we sent to your email to activate your account.'
              : step === 'reset'
                ? 'Enter the code we sent and set a new password.'
              : isSignUp
                ? 'Create your account — we will email you a verification code.'
                : isAdmin
                  ? 'Admin sign in with email and password.'
                  : 'Sign in with email and password.'}
          </p>
        </div>

        <div
          className="glass-card"
          style={{
            padding: '3rem 2.5rem',
            background: 'rgba(255, 255, 255, 0.72)',
            borderRadius: '32px',
            border: '1px solid rgba(255,255,255,0.7)',
          }}
        >
          <AnimatePresence>
            {errorMessage && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                style={{
                  padding: '1rem',
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.15)',
                  borderRadius: '12px',
                  color: '#ef4444',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  marginBottom: '1.5rem',
                }}
              >
                ⚠️ {errorMessage}
              </motion.div>
            )}
            {infoMessage && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                style={{
                  padding: '1rem',
                  background: 'rgba(34, 197, 94, 0.08)',
                  border: '1px solid rgba(34, 197, 94, 0.2)',
                  borderRadius: '12px',
                  color: '#15803d',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  marginBottom: '1.5rem',
                }}
              >
                ✓ {infoMessage}
                {usesOtp && (
                  <p style={{ marginTop: '0.5rem', fontWeight: '500', fontSize: '0.85rem' }}>
                    Local dev? Open{' '}
                    <a href="http://localhost:8025" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', textDecoration: 'underline' }}>
                      Mailpit
                    </a>{' '}
                    to read the code.
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {step === 'otp' ? (
            <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Email</label>
                <input type="email" className="form-input" value={email} readOnly style={{ background: 'rgba(15,23,42,0.04)' }} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
                  Verification code (6 digits)
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    autoFocus
                    placeholder="123456"
                    className="form-input"
                    style={{ paddingLeft: '3rem', letterSpacing: '0.35em', fontSize: '1.25rem', fontWeight: '700' }}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                  <KeyRound size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                </div>
              </div>

              <button
                type="submit"
                className="btn-blue"
                style={{ width: '100%', justifyContent: 'center', padding: '1.1rem', cursor: 'pointer' }}
                disabled={isAnimating}
              >
                {isAnimating ? 'Verifying...' : 'Verify & Continue'} <ArrowRight size={18} />
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isAnimating}
                style={{ color: 'var(--accent)', fontWeight: '700', fontSize: '0.9rem', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Resend code
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('form');
                  resetMessages();
                }}
                style={{ color: 'var(--text-muted)', fontSize: '0.85rem', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                ← Back
              </button>
            </form>
          ) : step === 'reset' ? (
            <form onSubmit={handleForgotPasswordComplete} style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Email</label>
                <input type="email" className="form-input" value={email} readOnly style={{ background: 'rgba(15,23,42,0.04)' }} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
                  Verification code (6 digits)
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    autoFocus
                    placeholder="123456"
                    className="form-input"
                    style={{ paddingLeft: '3rem', letterSpacing: '0.35em', fontSize: '1.25rem', fontWeight: '700' }}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                  <KeyRound size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>New Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    className="form-input"
                    style={{ paddingLeft: '3rem', paddingRight: '3rem' }}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <Lock size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                  >
                    {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Min 8 chars, 1 number, 1 special character.</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Confirm New Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showConfirmNewPassword ? 'text' : 'password'}
                    required
                    className="form-input"
                    style={{ paddingLeft: '3rem', paddingRight: '3rem' }}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                  />
                  <Lock size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <button
                    type="button"
                    onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                    style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                  >
                    {showConfirmNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn-blue"
                style={{ width: '100%', justifyContent: 'center', padding: '1.1rem', cursor: 'pointer' }}
                disabled={isAnimating}
              >
                {isAnimating ? 'Updating...' : 'Set New Password'} <ArrowRight size={18} />
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isAnimating}
                style={{ color: 'var(--accent)', fontWeight: '700', fontSize: '0.9rem', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Resend code
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('form');
                  resetMessages();
                }}
                style={{ color: 'var(--text-muted)', fontSize: '0.85rem', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                ← Back
              </button>
            </form>
          ) : (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  background: 'rgba(15, 23, 42, 0.04)',
                  padding: '0.3rem',
                  borderRadius: '14px',
                  marginBottom: '2rem',
                }}
              >
                {[
                  { id: 'student', label: 'Student', icon: User },
                  { id: 'alumni', label: 'Alumni', icon: Shield },
                  { id: 'admin', label: 'Admin', icon: Shield },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = role === tab.id;
                  return (
                    <button
                      type="button"
                      key={tab.id}
                      onClick={() => handleRoleChange(tab.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.4rem',
                        padding: '0.65rem 0',
                        borderRadius: '10px',
                        fontSize: '0.9rem',
                        fontWeight: '700',
                        color: isActive ? '#ffffff' : 'var(--text-secondary)',
                        background: isActive ? 'linear-gradient(135deg, var(--accent), var(--accent-purple))' : 'transparent',
                        cursor: 'pointer',
                        border: 'none',
                      }}
                    >
                      <Icon size={15} />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {isAdmin ? (
                <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Admin Email</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="email"
                        required
                        className="form-input"
                        style={{ paddingLeft: '3rem' }}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                      <Mail size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Password</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="password"
                        required
                        className="form-input"
                        style={{ paddingLeft: '3rem' }}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <Lock size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                    </div>
                  </div>
                  <button type="submit" className="btn-blue" style={{ width: '100%', justifyContent: 'center', padding: '1.1rem', cursor: 'pointer' }} disabled={isAnimating}>
                    {isAnimating ? 'Signing in...' : 'Admin Sign In'} <ArrowRight size={18} />
                  </button>
                </form>
              ) : isSignUp ? (
                <form onSubmit={handleSignUp} style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Full Name</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="text"
                        required
                        className="form-input"
                        style={{ paddingLeft: '3rem' }}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                      <User size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Email Address</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="email"
                        required
                        placeholder="name@gmail.com"
                        className="form-input"
                        style={{ paddingLeft: '3rem' }}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                      <Mail size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Password</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        className="form-input"
                        style={{ paddingLeft: '3rem', paddingRight: '3rem' }}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <Lock size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Min 8 chars, 1 number, 1 special character.</p>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Confirm Password</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        className="form-input"
                        style={{ paddingLeft: '3rem', paddingRight: '3rem' }}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                      <Lock size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
                      {role === 'student' ? 'College Name' : 'Company Name'}
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="text"
                        required
                        className="form-input"
                        style={{ paddingLeft: '3rem' }}
                        value={companyOrCollege}
                        onChange={(e) => setCompanyOrCollege(e.target.value)}
                      />
                      {role === 'student' ? (
                        <BookOpen size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                      ) : (
                        <Building2 size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                      )}
                    </div>
                  </div>
                  <button type="submit" className="btn-blue" style={{ width: '100%', justifyContent: 'center', padding: '1.1rem', cursor: 'pointer' }} disabled={isAnimating}>
                    {isAnimating ? 'Sending code...' : 'Sign Up & Send Code'} <ArrowRight size={18} />
                  </button>
                </form>
              ) : (
                <form onSubmit={handlePasswordLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Email Address</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="email"
                        required
                        placeholder="name@gmail.com"
                        className="form-input"
                        style={{ paddingLeft: '3rem' }}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                      <Mail size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Password</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        className="form-input"
                        style={{ paddingLeft: '3rem', paddingRight: '3rem' }}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <Lock size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <button type="submit" className="btn-blue" style={{ width: '100%', justifyContent: 'center', padding: '1.1rem', cursor: 'pointer' }} disabled={isAnimating}>
                    {isAnimating ? 'Signing in...' : 'Sign In'} <ArrowRight size={18} />
                  </button>

                  {!isAdmin && GOOGLE_CLIENT_ID && (
                    <div style={{ marginTop: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', margin: '1rem 0' }}>
                        <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '700' }}>OR</span>
                        <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
                      </div>
                      {googleError ? (
                        <p style={{ color: '#ef4444', fontWeight: '700', fontSize: '0.9rem' }}>{googleError}</p>
                      ) : (
                        <div id="googleSignInBtn" />
                      )}
                      <p style={{ marginTop: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        Google Sign-In uses a verified Google email.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleForgotPasswordStart}
                    style={{ color: 'var(--text-muted)', fontSize: '0.85rem', background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    Forgot password?
                  </button>
                </form>
              )}

              {!isAdmin && step === 'form' && (
                <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
                  <button
                    onClick={() => {
                      setIsSignUp(!isSignUp);
                      resetMessages();
                      setStep('form');
                    }}
                    style={{ color: 'var(--accent)', fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer', background: 'none', border: 'none' }}
                  >
                    {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
