import React, { useState, useContext, useEffect } from 'react';
import { ReferralContext } from '../../context/ReferralContext';
import { User, BookOpen, Mail, Upload, FileText, Hash, Phone, Linkedin, Sparkles, Check, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const emptyForm = { name: '', college: '', usn: '', branch: '', batchYear: '', phone: '', skills: '', linkedinUrl: '' };

const StudentProfile = () => {
  const { currentUser, fetchStudentProfile, updateStudentProfile, fetchStudentResume, uploadStudentResume } = useContext(ReferralContext);
  const [form, setForm] = useState(emptyForm);
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [profile, r] = await Promise.all([fetchStudentProfile(), fetchStudentResume()]);
        setForm({
          name: profile.name || '',
          college: profile.college || '',
          usn: profile.usn || '',
          branch: profile.branch || '',
          batchYear: profile.batchYear || '',
          phone: profile.phone || '',
          skills: profile.skills || '',
          linkedinUrl: profile.linkedinUrl || '',
        });
        setResume(r.resume);
      } catch (err) {
        setToast({ type: 'error', msg: err.message });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateStudentProfile({
        name: form.name,
        college: form.college,
        usn: form.usn,
        branch: form.branch,
        batchYear: form.batchYear ? Number(form.batchYear) : null,
        phone: form.phone,
        skills: form.skills,
        linkedinUrl: form.linkedinUrl,
      });
      setToast({ type: 'success', msg: 'Profile updated.' });
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3500);
    }
  };

  const onUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const r = await uploadStudentResume(file);
      setResume(r.resume);
      setToast({ type: 'success', msg: 'Resume updated.' });
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setTimeout(() => setToast(null), 3500);
    }
  };

  const field = (label, key, Icon, props = {}) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <label style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-secondary)' }}>{label}</label>
      <div style={{ position: 'relative' }}>
        <input className="form-input" style={{ paddingLeft: '3rem' }} value={form[key]} onChange={set(key)} {...props} />
        <Icon size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
      </div>
    </div>
  );

  if (loading) {
    return <div className="glass-card" style={{ padding: '4rem', textAlign: 'center', background: '#ffffff' }}>Loading…</div>;
  }

  return (
    <>
      <div style={{ marginBottom: '2.5rem' }}>
        <span style={{ color: 'var(--accent-purple)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.15em', fontSize: '0.85rem' }}>
          Account
        </span>
        <h2 style={{ fontSize: '2rem', fontWeight: '800', marginTop: '0.5rem' }}>Profile</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Keep this accurate — alumni see your branch, batch and skills when reviewing your referral requests.</p>
      </div>

      <div className="glass-card" style={{ padding: '3rem', background: '#ffffff', marginBottom: '2rem' }}>
        <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Email</label>
            <div style={{ position: 'relative' }}>
              <input className="form-input" style={{ paddingLeft: '3rem' }} value={currentUser?.email || ''} readOnly />
              <Mail size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1.2rem', top: '50%', transform: 'translateY(-50%)' }} />
            </div>
          </div>

          {field('Full name', 'name', User)}
          {field('College', 'college', BookOpen)}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            {field('USN / Roll number', 'usn', Hash)}
            {field('Batch year', 'batchYear', Hash, { type: 'number', min: 2000, max: 2100, placeholder: '2026' })}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            {field('Branch', 'branch', BookOpen, { placeholder: 'CSE, ECE, ...' })}
            {field('Phone', 'phone', Phone, { placeholder: '+91 98765 43210' })}
          </div>
          {field('LinkedIn URL', 'linkedinUrl', Linkedin, { placeholder: 'https://linkedin.com/in/...' })}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Skills (comma separated)</label>
            <textarea className="form-input" rows={2} value={form.skills} onChange={set('skills')} placeholder="React, Node.js, SQL, DSA" style={{ resize: 'vertical' }} />
          </div>

          <button type="submit" className="btn-blue" disabled={saving} style={{ alignSelf: 'flex-start', cursor: saving ? 'wait' : 'pointer' }}>
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </form>
      </div>

      <div className="glass-card" style={{ padding: '2.5rem', background: '#ffffff' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '1rem' }}>Resume</h3>
        {resume ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
            <FileText size={24} color="var(--accent)" />
            <span style={{ fontWeight: '700' }}>{resume.originalName}</span>
          </div>
        ) : (
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>No resume uploaded.</p>
        )}
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <label className="btn-outline-purple" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <Upload size={16} /> Upload PDF
            <input type="file" accept="application/pdf" hidden onChange={onUpload} />
          </label>
          <a href="/student/cv-scorer" className="btn-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
            <Sparkles size={16} /> Run AI scorer
          </a>
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 3000, background: toast.type === 'success' ? '#22c55e' : '#ef4444', color: 'white', padding: '1.2rem 2.2rem', borderRadius: '16px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            {toast.type === 'success' ? <Check size={18} /> : <ShieldAlert size={18} />} {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default StudentProfile;
