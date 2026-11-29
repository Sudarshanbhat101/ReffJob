import React, { useState, useContext, useEffect } from 'react';
import { Settings, Lock, KeyRound, Eye, EyeOff, ShieldAlert, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ReferralContext } from '../../context/ReferralContext';

const StudentSettings = () => {
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [savingPref, setSavingPref] = useState(false);
  const { startChangePassword, completeChangePassword, fetchStudentProfile, updateStudentSettings } = useContext(ReferralContext);

  useEffect(() => {
    let alive = true;
    fetchStudentProfile()
      .then((p) => { if (alive) setEmailNotifications(p.emailNotifications !== false); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const toggleNotifications = async (checked) => {
    const previous = emailNotifications;
    setEmailNotifications(checked);
    setSavingPref(true);
    try {
      await updateStudentSettings({ emailNotifications: checked });
    } catch {
      setEmailNotifications(previous);
      setToast({ type: 'error', msg: 'Could not save preference. Please try again.' });
      setTimeout(() => setToast(null), 3500);
    } finally {
      setSavingPref(false);
    }
  };

  const [showChange, setShowChange] = useState(false);
  const [step, setStep] = useState('start'); // start | verify
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const passwordMeetsRules = (value) => {
    if (!value || value.length < 8) return false;
    if (!/\d/.test(value)) return false;
    if (!/[^A-Za-z0-9]/.test(value)) return false;
    return true;
  };

  const sendOtp = async () => {
    setLoading(true);
    try {
      await startChangePassword('student');
      setStep('verify');
      setToast({ type: 'success', msg: 'OTP sent to your email.' });
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setLoading(false);
      setTimeout(() => setToast(null), 3500);
    }
  };

  const submitChange = async () => {
    if (otp.length !== 6) {
      setToast({ type: 'error', msg: 'Enter the 6-digit code.' });
      setTimeout(() => setToast(null), 3500);
      return;
    }
    if (!passwordMeetsRules(newPassword)) {
      setToast({ type: 'error', msg: 'Password must be 8+ chars and include 1 number + 1 special character.' });
      setTimeout(() => setToast(null), 3500);
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setToast({ type: 'error', msg: 'Passwords do not match.' });
      setTimeout(() => setToast(null), 3500);
      return;
    }
    setLoading(true);
    try {
      await completeChangePassword('student', otp, newPassword);
      setToast({ type: 'success', msg: 'Password updated.' });
      setShowChange(false);
      setStep('start');
      setOtp('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setLoading(false);
      setTimeout(() => setToast(null), 3500);
    }
  };

  return (
    <>
      <div style={{ marginBottom: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Settings size={24} color="var(--accent-purple)" />
        <div>
          <h2 style={{ fontSize: '2rem', fontWeight: '800' }}>Settings</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Manage your workspace preferences.</p>
        </div>
      </div>

      <div className="glass-card" style={{ padding: '2.5rem', background: '#ffffff' }}>
        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', cursor: 'pointer' }}>
          <div>
            <p style={{ fontWeight: '800' }}>Email notifications</p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Receive emails when your referral status changes.
            </p>
          </div>
          <input
            type="checkbox"
            checked={emailNotifications}
            disabled={savingPref}
            onChange={(e) => toggleNotifications(e.target.checked)}
            style={{ width: '20px', height: '20px', accentColor: 'var(--accent)' }}
          />
        </label>
      </div>

      <div className="glass-card" style={{ padding: '2.5rem', background: '#ffffff', marginTop: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Lock size={20} color="var(--accent)" />
            <div>
              <p style={{ fontWeight: '800' }}>Change password</p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Secured with OTP verification.
              </p>
            </div>
          </div>
          <button className="btn-blue" type="button" onClick={() => { setShowChange(true); setStep('start'); }} style={{ cursor: 'pointer' }}>
            Change Password
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showChange && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(8px)' }}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="glass-card"
              style={{ width: '100%', maxWidth: '640px', padding: '3rem', background: '#ffffff', borderRadius: '32px', border: '1px solid var(--border)', position: 'relative' }}
            >
              <button onClick={() => setShowChange(false)} style={{ position: 'absolute', right: '2rem', top: '2rem', color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer' }}>
                ✕
              </button>

              <h3 style={{ fontSize: '1.6rem', fontWeight: '800', marginBottom: '1.5rem' }}>Change Password</h3>

              {step === 'start' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <p style={{ color: 'var(--text-secondary)' }}>We’ll send a 6-digit code to your email.</p>
                  <button className="btn-blue" type="button" onClick={sendOtp} disabled={loading} style={{ cursor: 'pointer', justifyContent: 'center' }}>
                    {loading ? 'Sending...' : 'Send OTP'} <KeyRound size={16} />
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>OTP Code</label>
                    <input className="form-input" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="123456" maxLength={6} />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>New Password</label>
                    <div style={{ position: 'relative' }}>
                      <input className="form-input" type={showNew ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} style={{ paddingRight: '3rem' }} />
                      <button type="button" onClick={() => setShowNew(!showNew)} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                        {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Min 8 chars, 1 number, 1 special character.</p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Confirm New Password</label>
                    <div style={{ position: 'relative' }}>
                      <input className="form-input" type={showConfirm ? 'text' : 'password'} value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} style={{ paddingRight: '3rem' }} />
                      <button type="button" onClick={() => setShowConfirm(!showConfirm)} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                        {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <button className="btn-blue" type="button" onClick={submitChange} disabled={loading} style={{ cursor: 'pointer' }}>
                      {loading ? 'Saving...' : 'Save'} <Check size={16} />
                    </button>
                    <button className="btn-outline-purple" type="button" onClick={sendOtp} disabled={loading} style={{ cursor: 'pointer' }}>
                      Resend OTP
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            style={{
              position: 'fixed',
              bottom: '2rem',
              right: '2rem',
              zIndex: 3000,
              background: toast.type === 'success' ? '#22c55e' : '#ef4444',
              color: 'white',
              padding: '1.2rem 2.2rem',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontWeight: '700',
            }}
          >
            {toast.type === 'success' ? <Check size={20} /> : <ShieldAlert size={20} />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default StudentSettings;
