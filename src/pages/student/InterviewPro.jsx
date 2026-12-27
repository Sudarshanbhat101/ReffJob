import React, { useContext, useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { ReferralContext } from '../../context/ReferralContext';

const KEY = 'reffjob_pro';
const ROLES = ['SDE', 'Backend Engineer', 'Frontend Engineer', 'AI Engineer', 'DevOps Engineer'];
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

function report(s) {
  const scored = s.turns.filter((t) => t.status === 'answered');
  const avg = (a) => (a.length ? Math.round((a.reduce((n, t) => n + t.score, 0) / a.length) * 10) : 0);
  const topics = [...new Set(scored.map((t) => t.topic))].map((n) => [n, avg(scored.filter((t) => t.topic === n))]);
  const missed = s.turns.filter((t) => t.status !== 'answered');
  return {
    overall: avg(scored), topics,
    strengths: topics.filter((t) => t[1] >= 70).map((t) => t[0]),
    weaknesses: topics.filter((t) => t[1] < 50).map((t) => t[0]),
    missed,
    advice: [...new Set([
      ...missed.map((t) => `Study ${t.topic}`),
      ...scored.filter((t) => t.score < 7).map((t) => `${t.topic}: cover ${(t.feedback.missed_points || []).slice(0, 3).join(', ') || 'more depth'}`),
    ])],
  };
}

function download(s, r) {
  const doc = new jsPDF();
  let y = 15;
  const add = (text, size = 10) => {
    doc.setFontSize(size);
    doc.splitTextToSize(text, 180).forEach((line) => { if (y < 285) { doc.text(line, 15, y); y += size * 0.5; } });
    y += 2;
  };
  add('Interview Report', 18);
  add(`Candidate: ${s.name}   Role: ${s.role}`);
  add(`Overall score: ${r.overall}/100`, 14);
  add('Competencies: ' + (r.topics.map((t) => `${t[0]} ${t[1]}%`).join(', ') || 'None'));
  add('Strengths: ' + (r.strengths.join(', ') || 'None yet'));
  add('Weaknesses: ' + (r.weaknesses.join(', ') || 'None'));
  add('Skipped / timed out: ' + (r.missed.map((t) => `${t.text} (${t.status})`).join('; ') || 'None'), 9);
  add('Recommendations: ' + (r.advice.join('; ') || 'Keep practising'), 9);
  add(`Integrity events: ${s.events.length} tab switch(es) ${s.events.join(', ')}`, 9);
  doc.save('interview-report.pdf');
}

function Pro() {
  const { apiFetch } = useContext(ReferralContext);
  const [s, setS] = useState(load);
  const [stream, setStream] = useState(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [cv, setCv] = useState(null);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [left, setLeft] = useState(180);
  const [busy, setBusy] = useState(false);
  const video = useRef(null);
  const lock = useRef(false);
  const tick = useRef(() => {});
  const live = Boolean(s && !s.done && stream);

  const save = (next) => { try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full */ } setS(next); };
  const post = async (path, body) => {
    const res = await apiFetch(path, { method: 'POST', body });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  };

  useEffect(() => { if (video.current) video.current.srcObject = stream; }, [stream, s]);
  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);
  useEffect(() => { if (s?.done) setStream(null); }, [s?.done]);

  useEffect(() => {
    if (!live) return undefined;
    const onHide = () => {
      if (!document.hidden) return;
      setS((cur) => {
        const next = { ...cur, events: [...cur.events, new Date().toLocaleTimeString()] };
        localStorage.setItem(KEY, JSON.stringify(next));
        setMsg(next.events.length === 1 ? 'Warning: please stay on this tab. Further switches are recorded.' : `Tab switch recorded (${next.events.length}).`);
        return next;
      });
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [live]);

  const permit = async () => {
    try { const m = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); setStream(m); return m; }
    catch { setMsg('Camera and microphone are required. Allow both in your browser and check they are connected.'); return null; }
  };

  const start = async (useCv) => {
    if (!name.trim() || (useCv && !cv)) return setMsg(useCv ? 'Enter your name and choose your CV.' : 'Enter your name.');
    setBusy(true); setMsg('');
    const media = await permit();
    if (media) {
      try {
        const body = new FormData();
        body.append('role', role);
        if (useCv) body.append('cv', cv);
        const { questions } = await post('/ai-pro/start', body);
        const first = questions.find((x) => x.level === 1) || questions[0];
        save({ name, role: useCv ? 'Resume based' : role, pool: questions.filter((x) => x !== first), current: first, turns: [], events: [], deadline: Date.now() + 180000, done: false });
        setText('');
      } catch (e) { setMsg(e.message); media.getTracks().forEach((t) => t.stop()); setStream(null); }
    }
    setBusy(false);
  };

  const submit = async (kind) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    const c = s.current;
    const answer = text.trim();
    const status = kind === 'skip' ? 'skipped' : answer ? 'answered' : 'timed out';
    try {
      let result = {};
      if (status === 'answered') {
        result = await post('/ai-pro/answer', JSON.stringify({ question: c.text, topic: c.topic, points: c.points, answer, followup: !c.isFollowup }));
      }
      const turn = { ...c, status, answer: status === 'answered' ? answer : '', score: result.score ?? null, feedback: result.feedback ?? {} };
      let pool = [...s.pool];
      let current = result.followup ? { ...result.followup, isFollowup: true } : null;
      if (!current && pool.length) {
        const last = result.score ?? 5;
        const want = last >= 7 ? 3 : last >= 4 ? 2 : 1;
        pool.sort((a, b) => Math.abs(a.level - want) - Math.abs(b.level - want));
        current = pool.shift();
      }
      setS((cur) => {
        const next = { ...cur, pool, current, turns: [...cur.turns, turn], deadline: Date.now() + 180000, done: !current };
        localStorage.setItem(KEY, JSON.stringify(next));
        return next;
      });
      setText(''); setMsg(''); setLeft(180);
    } catch (e) { setMsg(`${e.message}. Your answer is kept, press Submit to retry.`); }
    lock.current = false; setBusy(false);
  };

  tick.current = () => {
    const sec = Math.max(0, Math.ceil((s.deadline - Date.now()) / 1000));
    setLeft(sec);
    if (sec === 0 && !msg.includes('retry')) submit('timeout');
  };
  useEffect(() => {
    if (!live) return undefined;
    const id = setInterval(() => tick.current(), 500);
    return () => clearInterval(id);
  }, [live]);

  const box = { padding: '2rem', background: '#fff', display: 'flex', flexDirection: 'column', gap: '1rem' };
  const reset = () => { localStorage.removeItem(KEY); setS(null); setMsg(''); };

  if (s?.done) {
    const r = report(s);
    return (
      <div className="glass-card" style={box}>
        <h2>{s.name}: {r.overall}/100</h2>
        <p><b>Competencies:</b> {r.topics.map((t) => `${t[0]} ${t[1]}%`).join(', ') || 'None'}</p>
        <p><b>Strengths:</b> {r.strengths.join(', ') || 'None yet'}</p>
        <p><b>Weaknesses:</b> {r.weaknesses.join(', ') || 'None'}</p>
        <p><b>Recommendations:</b> {r.advice.join('; ') || 'Keep practising'}</p>
        <p><b>Tab switches:</b> {s.events.length} {s.events.join(', ')}</p>
        {s.turns.map((t, i) => (
          <div key={i}>
            <b>{i + 1}. {t.text}</b>
            <p>{t.status === 'answered' ? `${t.answer} (${t.score}/10)` : t.status}</p>
          </div>
        ))}
        <button type="button" className="btn-blue" onClick={() => download(s, r)}>Download Interview Report</button>
        <button type="button" className="btn-outline-purple" onClick={reset}>New interview</button>
      </div>
    );
  }

  return (
    <div className="glass-card" style={box}>
      {msg && <p style={{ color: '#ef4444' }}>{msg}</p>}
      {stream && <video ref={video} autoPlay muted playsInline style={{ width: 220, borderRadius: 12 }} />}
      {!s && (
        <>
          <p>Camera and microphone access are required to start. Nothing is recorded or stored. Tab switches are logged, not treated as proof of cheating.</p>
          <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
          <select value={role} onChange={(e) => setRole(e.target.value)}>{ROLES.map((x) => <option key={x}>{x}</option>)}</select>
          <button type="button" className="btn-blue" disabled={busy} onClick={() => start(false)}>Start role interview</button>
          <h3>Interview Based on My Resume</h3>
          <p>Upload your CV and let Sia prepare a personalised interview.</p>
          <input type="file" accept="application/pdf" onChange={(e) => setCv(e.target.files[0])} />
          <button type="button" className="btn-blue" disabled={busy} onClick={() => start(true)}>Start resume interview</button>
        </>
      )}
      {s && !stream && (
        <>
          <button type="button" className="btn-blue" onClick={permit}>Resume interview</button>
          <button type="button" className="btn-outline-purple" onClick={reset}>Discard</button>
        </>
      )}
      {live && (
        <>
          <h3>Time left: {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</h3>
          <p>{s.current.topic}{s.current.isFollowup ? ' (follow-up)' : ''}</p>
          <h2>{s.current.text}</h2>
          <textarea rows={6} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your answer" />
          <button type="button" className="btn-blue" disabled={busy || !text.trim()} onClick={() => submit('answer')}>Submit Answer</button>
          <button type="button" className="btn-outline-purple" disabled={busy} onClick={() => submit('skip')}>Don’t know – Skip</button>
        </>
      )}
    </div>
  );
}

export default function InterviewPro() {
  return <Pro />;
}