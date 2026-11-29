import React, { useContext, useEffect, useRef, useState, useCallback } from 'react';
import { ReferralContext } from '../../context/ReferralContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic, MicOff, Square, Send, Clock, Sparkles, CheckCircle2, XCircle,
  AlertTriangle, PlayCircle, Video, VideoOff, Volume2, VolumeX, User,
  Camera, PhoneOff
} from 'lucide-react';

/* ──────────────────── helpers ──────────────────── */

function fmt(sec) {
  const m = Math.floor(Math.max(0, sec) / 60).toString().padStart(2, '0');
  const s = Math.floor(Math.max(0, sec) % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

/** Speak text using the browser's Speech Synthesis API. Returns a Promise that resolves when done. */
function speakText(text, onStart, onEnd) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) {
      resolve();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.95;
    utter.pitch = 1.1;
    utter.volume = 1;

    // Pick a female English voice if available
    const voices = window.speechSynthesis.getVoices();
    const femaleVoice = voices.find(
      (v) => v.lang.startsWith('en') && /female|zira|samantha|karen|fiona|victoria|susan/i.test(v.name)
    ) || voices.find((v) => v.lang.startsWith('en'));
    if (femaleVoice) utter.voice = femaleVoice;

    utter.onstart = () => onStart?.();
    utter.onend = () => { onEnd?.(); resolve(); };
    utter.onerror = () => { onEnd?.(); resolve(); };
    window.speechSynthesis.speak(utter);
  });
}

/* ──────────────────── styles ──────────────────── */

const styles = {
  interviewRoom: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1.5rem',
    marginBottom: '1.5rem',
    minHeight: '340px',
  },
  videoPanel: {
    position: 'relative',
    borderRadius: '20px',
    overflow: 'hidden',
    background: '#0f172a',
    aspectRatio: '16/10',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '2px solid rgba(255,255,255,0.08)',
    boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
  },
  videoPanelActive: {
    border: '2px solid rgba(34,197,94,0.5)',
    boxShadow: '0 0 24px rgba(34,197,94,0.15), 0 8px 32px rgba(0,0,0,0.18)',
  },
  nameTag: {
    position: 'absolute',
    bottom: '12px',
    left: '12px',
    background: 'rgba(0,0,0,0.6)',
    backdropFilter: 'blur(10px)',
    color: 'white',
    padding: '6px 14px',
    borderRadius: '10px',
    fontSize: '0.8rem',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    zIndex: 2,
  },
  sarahImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  sarahSpeakingRing: {
    position: 'absolute',
    inset: 0,
    border: '3px solid rgba(34,197,94,0.7)',
    borderRadius: '20px',
    animation: 'speakingPulse 1.5s ease-in-out infinite',
    pointerEvents: 'none',
    zIndex: 1,
  },
  webcamVideo: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transform: 'scaleX(-1)',
  },
  controlBar: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1rem 0',
  },
  controlBtn: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    fontSize: 0,
  },
  questionBubble: {
    background: 'linear-gradient(135deg, #f0f4ff 0%, #e8ecff 100%)',
    border: '1px solid rgba(37,99,235,0.12)',
    borderRadius: '20px',
    padding: '1.5rem 2rem',
    marginBottom: '1.5rem',
    position: 'relative',
  },
  questionLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '0.75rem',
  },
  sarahAvatar: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '2px solid #2563eb',
  },
  recordingIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 20px',
    background: 'rgba(239,68,68,0.08)',
    border: '1px solid rgba(239,68,68,0.2)',
    borderRadius: '14px',
    fontSize: '0.9rem',
    fontWeight: '600',
    color: '#ef4444',
  },
  recordingDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    background: '#ef4444',
    animation: 'recPulse 1s ease-in-out infinite',
  },
  waveformContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '3px',
    height: '24px',
  },
  waveBar: (i) => ({
    width: '3px',
    background: '#ef4444',
    borderRadius: '3px',
    animation: `waveAnim 0.8s ease-in-out ${i * 0.1}s infinite alternate`,
  }),
  setupOverlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.7)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5000,
  },
  setupCard: {
    background: 'white',
    borderRadius: '28px',
    padding: '3rem',
    maxWidth: '520px',
    width: '90%',
    textAlign: 'center',
    boxShadow: '0 30px 80px rgba(0,0,0,0.3)',
  },
  permissionItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '1rem 1.5rem',
    borderRadius: '14px',
    marginBottom: '0.75rem',
    textAlign: 'left',
  },
  permGranted: {
    background: 'rgba(34,197,94,0.08)',
    border: '1px solid rgba(34,197,94,0.2)',
  },
  permPending: {
    background: 'rgba(245,158,11,0.08)',
    border: '1px solid rgba(245,158,11,0.2)',
  },
  transcriptArea: {
    width: '100%',
    minHeight: '60px',
    maxHeight: '120px',
    overflowY: 'auto',
    padding: '1rem 1.25rem',
    borderRadius: '12px',
    border: '1px solid var(--border)',
    background: 'rgba(255,255,255,0.8)',
    fontFamily: 'inherit',
    fontSize: '0.95rem',
    color: 'var(--text-primary)',
    marginBottom: '1rem',
    resize: 'none',
  },
};

/* ──────────────────── CSS keyframes (injected once) ──────────────────── */

const KEYFRAMES_ID = 'interview-keyframes';
function injectKeyframes() {
  if (document.getElementById(KEYFRAMES_ID)) return;
  const style = document.createElement('style');
  style.id = KEYFRAMES_ID;
  style.textContent = `
    @keyframes speakingPulse {
      0%, 100% { opacity: 0.5; transform: scale(1); }
      50% { opacity: 1; transform: scale(1.005); }
    }
    @keyframes recPulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.8); }
    }
    @keyframes waveAnim {
      0% { height: 4px; }
      100% { height: 22px; }
    }
    @keyframes liveDot {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.3; }
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(style);
}

/* ──────────────────── component ──────────────────── */

const StudentInterview = () => {
  const {
    fetchInterviews, startInterview, fetchInterview, answerInterview, finishInterview,
  } = useContext(ReferralContext);

  // ── state ──
  const [loading, setLoading] = useState(true);
  const [quota, setQuota] = useState(null);
  const [history, setHistory] = useState([]);
  const [session, setSession] = useState(null);
  const [answer, setAnswer] = useState('');
  const [remaining, setRemaining] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [toast, setToast] = useState(null);
  const [liveTranscript, setLiveTranscript] = useState(''); // interim speech text

  // voice / video state
  const [sarahSpeaking, setSarahSpeaking] = useState(false);
  const [setupPhase, setSetupPhase] = useState(false); // showing setup overlay
  const [cameraReady, setCameraReady] = useState(false);
  const [micReady, setMicReady] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [sarahMuted, setSarahMuted] = useState(false);

  // refs
  const timerRef = useRef(null);
  const recognitionRef = useRef(null);   // SpeechRecognition instance
  const questionStartRef = useRef(Date.now());
  const webcamRef = useRef(null);        // <video> element for webcam
  const webcamStreamRef = useRef(null);  // MediaStream for webcam
  const voicesLoaded = useRef(false);
  const questionCountRef = useRef(0);    // for varied Sarah transitions

  useEffect(() => {
    injectKeyframes();
    // Pre-load voices
    const loadVoices = () => { window.speechSynthesis?.getVoices(); voicesLoaded.current = true; };
    loadVoices();
    window.speechSynthesis?.addEventListener?.('voiceschanged', loadVoices);
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', loadVoices);
  }, []);

  const showToast = (type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  /* ── data loading ── */
  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchInterviews();
      setQuota({ quota: data.quota, used: data.used, remaining: data.remaining, timeLimitSec: data.timeLimitSec });
      setHistory(data.items || []);
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); return () => clearInterval(timerRef.current); }, []);

  /* ── timer ── */
  useEffect(() => {
    clearInterval(timerRef.current);
    if (session?.status === 'ACTIVE') {
      setRemaining(session.remainingSec);
      timerRef.current = setInterval(() => {
        setRemaining((r) => {
          if (r <= 1) {
            clearInterval(timerRef.current);
            handleFinish(true);
            return 0;
          }
          return r - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id, session?.status]);

  /* ── Sarah speaks the current question ── */
  const sarahSpeakQuestion = useCallback(async (text) => {
    if (sarahMuted || !text) return;
    await speakText(
      text,
      () => setSarahSpeaking(true),
      () => setSarahSpeaking(false),
    );
  }, [sarahMuted]);

  // Speak when question changes
  useEffect(() => {
    if (session?.status === 'ACTIVE' && session?.currentQuestion?.text) {
      sarahSpeakQuestion(session.currentQuestion.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.currentQuestion?.text, session?.currentQuestion?.idx]);

  /* ── webcam ── */
  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      webcamStreamRef.current = stream;
      if (webcamRef.current) {
        webcamRef.current.srcObject = stream;
      }
      setCameraReady(true);
      setMicReady(true);
      return true;
    } catch {
      showToast('error', 'Camera and microphone access is required for the interview.');
      return false;
    }
  };

  const stopWebcam = () => {
    webcamStreamRef.current?.getTracks().forEach((t) => t.stop());
    webcamStreamRef.current = null;
    if (webcamRef.current) webcamRef.current.srcObject = null;
    setCameraReady(false);
    setMicReady(false);
  };

  const toggleCamera = () => {
    const tracks = webcamStreamRef.current?.getVideoTracks();
    if (tracks) {
      tracks.forEach((t) => { t.enabled = !t.enabled; });
      setCameraOn((v) => !v);
    }
  };

  const toggleMic = () => {
    const tracks = webcamStreamRef.current?.getAudioTracks();
    if (tracks) {
      tracks.forEach((t) => { t.enabled = !t.enabled; });
      setMicOn((v) => !v);
    }
  };

  /* ── setup phase (before interview starts) ── */
  const beginSetup = () => {
    setSetupPhase(true);
  };

  const completeSetup = async () => {
    const ok = await startWebcam();
    if (!ok) return;
    setSetupPhase(false);
    await begin();
  };

  /* ── interview lifecycle ── */
  const begin = async () => {
    try {
      const s = await startInterview();
      setSession(s);
      setAnswer('');
      questionCountRef.current = 0;
      questionStartRef.current = Date.now();
      // Sarah greets naturally
      await speakText(
        "Hello! I'm Sarah, and I'll be conducting your interview today. " +
        "Before we dive into the technical questions, I'd like to get to know you a little. " +
        "Let me start with the first question.",
        () => setSarahSpeaking(true),
        () => setSarahSpeaking(false),
      );
    } catch (err) {
      showToast('error', err.message);
    }
  };

  /* ── Browser Speech Recognition (no server needed) ── */
  const startRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast('error', 'Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    let finalText = '';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += transcript + ' ';
          setAnswer((prev) => (prev ? prev + transcript + ' ' : transcript + ' '));
        } else {
          interim = transcript;
        }
      }
      setLiveTranscript(interim);
    };

    recognition.onerror = (event) => {
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        showToast('error', `Speech recognition error: ${event.error}. Try speaking louder or check your mic.`);
      }
    };

    recognition.onend = () => {
      setRecording(false);
      setLiveTranscript('');
    };

    recognition.start();
    recognitionRef.current = recognition;
    setRecording(true);
    setLiveTranscript('');
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setRecording(false);
    setLiveTranscript('');
  };

  /* ── varied Sarah transitions for a natural interview feel ── */
  const sarahTransitions = [
    "Alright, interesting answer. Let's move on to the next topic.",
    "Got it, thank you. Here's another one for you.",
    "Okay, that's helpful. Let me ask you something else now.",
    "Thanks for explaining that. Let's continue with the next question.",
    "I see. Let's explore a different area now.",
    "Understood. Moving on, I'd like to test your knowledge on something else.",
    "Right, good attempt. Let me follow up with this.",
    "Okay, noted. Here's what I'd like to ask next.",
    "Thank you for your response. Let's switch gears a bit.",
    "Alright, let's keep going. Here's the next one.",
  ];

  /* ── submit answer (no per-question score shown) ── */
  const submitAnswer = async () => {
    if (!session || !answer.trim()) return;
    // Stop any ongoing recording first
    if (recording) stopRecording();
    setSubmitting(true);
    const answerSeconds = Math.round((Date.now() - questionStartRef.current) / 1000);
    try {
      const result = await answerInterview(session.id, answer.trim(), answerSeconds);
      // Do NOT show per-question evaluation — score only at the end
      setSession(result.session);
      setAnswer('');
      setLiveTranscript('');
      questionStartRef.current = Date.now();
      if (result.done) {
        stopWebcam();
        window.speechSynthesis?.cancel();
        await load();
        // Sarah says goodbye
        const goodbyes = result.expired
          ? [
              "Time is up. Thank you for your effort today. Let me compile your results.",
              "We've run out of time, but you did well. I'll prepare your evaluation now.",
            ]
          : [
              "That wraps up our interview. You've done a great job. Let me prepare your detailed report.",
              "Great, we've covered everything I wanted to ask. I'll put together your results now.",
              "Excellent, that's all from my side. Let me finalize your performance report.",
            ];
        const bye = goodbyes[Math.floor(Math.random() * goodbyes.length)];
        await speakText(
          bye,
          () => setSarahSpeaking(true),
          () => setSarahSpeaking(false),
        );
        showToast(result.expired ? 'error' : 'success', result.expired ? 'Time is up — interview ended.' : 'Interview complete!');
      } else {
        // Sarah transitions naturally with varied dialogue
        questionCountRef.current += 1;
        const transition = sarahTransitions[questionCountRef.current % sarahTransitions.length];
        await speakText(
          transition,
          () => setSarahSpeaking(true),
          () => setSarahSpeaking(false),
        );
      }
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinish = async (silent = false) => {
    if (!session) return;
    try {
      const result = await finishInterview(session.id);
      stopWebcam();
      window.speechSynthesis?.cancel();
      if (result.cancelled) {
        setSession(null);
        showToast('error', 'Interview cancelled — no answers were submitted, attempt not used.');
      } else {
        setSession(result);
        if (!silent) showToast('success', 'Interview ended.');
      }
      await load();
    } catch (err) {
      showToast('error', err.message);
    }
  };

  // Cleanup webcam + recognition on unmount
  useEffect(() => {
    return () => {
      stopWebcam();
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const canStart = quota && quota.remaining > 0;

  /* ──────────────────── RENDER ──────────────────── */

  return (
    <>
      {/* ── Header ── */}
      <div style={{ marginBottom: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Sparkles size={24} color="var(--accent-purple)" />
        <div>
          <h2 style={{ fontSize: '2rem', fontWeight: '800' }}>AI Mock Interview</h2>
          <p style={{ color: 'var(--text-secondary)' }}>A live interview with Sarah — voice-based, just like the real thing.</p>
        </div>
      </div>

      {/* ── Loading state ── */}
      {loading ? (
        <div className="glass-card" style={{ padding: '4rem', textAlign: 'center', background: '#ffffff' }}>
          <p style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>Loading…</p>
        </div>

      /* ── Lobby / overview ── */
      ) : !session ? (
        <div className="glass-card" style={{ padding: '3rem', background: '#ffffff' }}>
          {/* Sarah introduction card */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '1.5rem', padding: '2rem',
            background: 'linear-gradient(135deg, #f0f4ff 0%, #e8ecff 100%)',
            borderRadius: '20px', marginBottom: '2rem', border: '1px solid rgba(37,99,235,0.1)',
          }}>
            <img
              src="/sarah_avatar.jpg"
              alt="Sarah — AI Interviewer"
              style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', border: '3px solid #2563eb', boxShadow: '0 4px 16px rgba(37,99,235,0.2)' }}
            />
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '0.3rem' }}>Meet Sarah, your interviewer</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                Sarah will conduct a live, voice-based technical interview covering DSA, DBMS, OS, and your resume.
                You'll need your <strong>camera</strong> and <strong>microphone</strong> turned on — just like a real interview.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2rem' }}>
            <div>
              <p style={{ fontWeight: '700' }}>Attempts remaining: {quota?.remaining ?? 0} / {quota?.quota ?? 0}</p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Each attempt has a {Math.round((quota?.timeLimitSec ?? 1200) / 60)}-minute limit once started.</p>
            </div>
            <button
              type="button"
              className="btn-blue"
              disabled={!canStart}
              onClick={beginSetup}
              style={{
                cursor: canStart ? 'pointer' : 'not-allowed',
                opacity: canStart ? 1 : 0.5,
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                padding: '1rem 2.5rem', fontSize: '1.05rem',
              }}
            >
              <Video size={20} /> Join Interview
            </button>
          </div>
          {!canStart && (
            <div style={{ padding: '1rem 1.5rem', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '14px', display: 'flex', gap: '0.7rem', alignItems: 'center' }}>
              <AlertTriangle size={18} color="#ef4444" />
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>You've used all your attempts. Ask your placement cell for more.</span>
            </div>
          )}

          {/* Past attempts */}
          {history.length > 0 && (
            <div style={{ marginTop: '2.5rem' }}>
              <p style={{ fontWeight: '800', marginBottom: '1rem' }}>Past attempts</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {history.map((h) => (
                  <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', background: 'rgba(15,23,42,0.03)', borderRadius: '14px' }}>
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{new Date(h.startedAt).toLocaleString()} · {h.questions} questions</span>
                    <span style={{ fontWeight: '800', color: h.overallScore >= 70 ? '#22c55e' : h.overallScore >= 50 ? '#f59e0b' : '#ef4444' }}>
                      {h.status === 'ACTIVE' ? 'In progress' : h.overallScore !== null ? `${h.overallScore}/100` : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      /* ── Completed interview report ── */
      ) : session.status !== 'ACTIVE' ? (
        <div className="glass-card" style={{ padding: '3rem', background: '#ffffff' }}>
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            {/* Sarah sign-off */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '1.5rem' }}>
              <img src="/sarah_avatar.jpg" alt="Sarah" style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #2563eb' }} />
              <span style={{ fontWeight: '700', color: 'var(--text-secondary)' }}>Sarah's Interview Report</span>
            </div>
            <h3 style={{ fontSize: '1.4rem', fontWeight: '800', marginBottom: '0.5rem' }}>Interview Complete</h3>
            <div style={{ fontSize: '3.5rem', fontWeight: '800', color: session.overallScore >= 70 ? '#22c55e' : session.overallScore >= 50 ? '#f59e0b' : '#ef4444' }}>
              {session.overallScore ?? '—'}/100
            </div>
            {session.report?.summary && <p style={{ color: 'var(--text-secondary)', marginTop: '0.75rem', maxWidth: '600px', margin: '0.75rem auto 0' }}>{session.report.summary}</p>}
          </div>

          {session.report?.competencies?.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
              {session.report.competencies.map((c) => (
                <div key={c.topic} style={{ padding: '1.25rem', background: 'rgba(15,23,42,0.03)', borderRadius: '14px', textAlign: 'center' }}>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>{c.topic}</p>
                  <p style={{ fontSize: '1.5rem', fontWeight: '800', marginTop: '0.3rem' }}>{c.score}</p>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
            {session.report?.strengths?.length > 0 && (
              <div>
                <p style={{ fontWeight: '800', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><CheckCircle2 size={16} color="#22c55e" /> Strengths</p>
                <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  {session.report.strengths.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            )}
            {session.report?.weaknesses?.length > 0 && (
              <div>
                <p style={{ fontWeight: '800', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><XCircle size={16} color="#ef4444" /> Focus areas</p>
                <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  {session.report.weaknesses.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            )}
          </div>

          {session.report?.study_plan?.length > 0 && (
            <div style={{ marginBottom: '2rem' }}>
              <p style={{ fontWeight: '800', marginBottom: '0.6rem' }}>Suggested study plan</p>
              <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                {session.report.study_plan.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          )}

          <button type="button" className="btn-blue" onClick={() => { setSession(null); load(); }} style={{ cursor: 'pointer' }}>
            Back to overview
          </button>
        </div>

      /* ── ACTIVE interview room ── */
      ) : (
        <div>
          {/* Top bar with topic + timer */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{
              fontSize: '0.85rem', fontWeight: '800', padding: '0.4rem 0.9rem',
              background: 'var(--accent-glow)', color: 'var(--accent)', borderRadius: '100px',
            }}>
              {session.currentQuestion?.topic} · {session.currentQuestion?.difficulty}
            </span>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
              fontWeight: '800', color: remaining < 60 ? '#ef4444' : 'var(--text-primary)',
              padding: '0.4rem 1rem', background: remaining < 60 ? 'rgba(239,68,68,0.08)' : 'rgba(15,23,42,0.04)',
              borderRadius: '100px',
            }}>
              <Clock size={16} /> {fmt(remaining)}
              {remaining < 60 && <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ef4444', animation: 'liveDot 1s infinite' }} />}
            </span>
          </div>

          {/* Video panels — Sarah + Candidate side-by-side */}
          <div style={styles.interviewRoom}>
            {/* Sarah's panel */}
            <div style={{ ...styles.videoPanel, ...(sarahSpeaking ? styles.videoPanelActive : {}) }}>
              <img src="/sarah_avatar.jpg" alt="Sarah" style={styles.sarahImage} />
              {sarahSpeaking && <div style={styles.sarahSpeakingRing} />}
              <div style={styles.nameTag}>
                <Volume2 size={14} color={sarahSpeaking ? '#22c55e' : '#94a3b8'} />
                Sarah · Interviewer
                {sarahSpeaking && (
                  <div style={styles.waveformContainer}>
                    {[0, 1, 2, 3].map((i) => <div key={i} style={styles.waveBar(i)} />)}
                  </div>
                )}
              </div>
            </div>

            {/* Candidate's webcam */}
            <div style={{ ...styles.videoPanel, ...(recording ? styles.videoPanelActive : {}) }}>
              <video
                ref={webcamRef}
                autoPlay
                playsInline
                muted
                style={{
                  ...styles.webcamVideo,
                  display: cameraOn && cameraReady ? 'block' : 'none',
                }}
              />
              {(!cameraOn || !cameraReady) && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', color: '#64748b' }}>
                  <VideoOff size={40} />
                  <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>Camera off</span>
                </div>
              )}
              {recording && (
                <div style={{
                  position: 'absolute', top: '12px', right: '12px',
                  background: 'rgba(239,68,68,0.9)', color: 'white',
                  padding: '4px 12px', borderRadius: '100px', fontSize: '0.75rem',
                  fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px',
                }}>
                  <div style={{ ...styles.recordingDot, width: '6px', height: '6px' }} />
                  REC
                </div>
              )}
              <div style={styles.nameTag}>
                {micOn ? <Mic size={14} color={recording ? '#22c55e' : '#94a3b8'} /> : <MicOff size={14} color="#ef4444" />}
                You
              </div>
            </div>
          </div>

          {/* Control bar */}
          <div style={styles.controlBar}>
            <button
              type="button"
              title={micOn ? 'Mute mic' : 'Unmute mic'}
              onClick={toggleMic}
              style={{
                ...styles.controlBtn,
                background: micOn ? 'rgba(15,23,42,0.06)' : '#ef4444',
                color: micOn ? 'var(--text-primary)' : 'white',
              }}
            >
              {micOn ? <Mic size={20} /> : <MicOff size={20} />}
            </button>
            <button
              type="button"
              title={cameraOn ? 'Turn off camera' : 'Turn on camera'}
              onClick={toggleCamera}
              style={{
                ...styles.controlBtn,
                background: cameraOn ? 'rgba(15,23,42,0.06)' : '#ef4444',
                color: cameraOn ? 'var(--text-primary)' : 'white',
              }}
            >
              {cameraOn ? <Video size={20} /> : <VideoOff size={20} />}
            </button>
            <button
              type="button"
              title={sarahMuted ? "Unmute Sarah" : "Mute Sarah"}
              onClick={() => {
                setSarahMuted((v) => !v);
                if (!sarahMuted) window.speechSynthesis?.cancel();
              }}
              style={{
                ...styles.controlBtn,
                background: sarahMuted ? '#f59e0b' : 'rgba(15,23,42,0.06)',
                color: sarahMuted ? 'white' : 'var(--text-primary)',
              }}
            >
              {sarahMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
            <div style={{ width: '1px', height: '28px', background: 'var(--border)', margin: '0 8px' }} />
            <button
              type="button"
              title="End interview"
              onClick={() => handleFinish(false)}
              style={{
                ...styles.controlBtn,
                background: '#ef4444',
                color: 'white',
                width: '56px', height: '56px',
              }}
            >
              <PhoneOff size={22} />
            </button>
          </div>

          {/* Question bubble from Sarah */}
          <div style={styles.questionBubble}>
            <div style={styles.questionLabel}>
              <img src="/sarah_avatar.jpg" alt="Sarah" style={styles.sarahAvatar} />
              <div>
                <span style={{ fontWeight: '800', fontSize: '0.9rem' }}>Sarah</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginLeft: '8px' }}>
                  Question {(session.answeredCount ?? 0) + 1}
                </span>
              </div>
              {sarahSpeaking && (
                <div style={{ ...styles.waveformContainer, marginLeft: 'auto' }}>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div key={i} style={{ ...styles.waveBar(i), background: '#2563eb' }} />
                  ))}
                </div>
              )}
            </div>
            <p style={{ fontSize: '1.15rem', fontWeight: '600', lineHeight: 1.6, color: 'var(--text-primary)' }}>
              {session.currentQuestion?.text}
            </p>
          </div>

          {/* Answer section */}
          <div className="glass-card" style={{ padding: '1.5rem 2rem', background: '#ffffff' }}>
            <p style={{ fontWeight: '700', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Your Answer {recording && <span style={{ color: '#ef4444', fontWeight: '800' }}>● LISTENING</span>}
            </p>

            {/* Live speech transcript display */}
            <div style={{
              ...styles.transcriptArea,
              minHeight: '80px',
              border: recording ? '2px solid rgba(34,197,94,0.4)' : '1px solid var(--border)',
              background: recording ? 'rgba(34,197,94,0.03)' : 'rgba(255,255,255,0.8)',
              transition: 'all 0.3s ease',
            }}>
              {answer || liveTranscript ? (
                <>
                  <span>{answer}</span>
                  {liveTranscript && (
                    <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>{liveTranscript}</span>
                  )}
                </>
              ) : (
                <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  {recording ? 'Listening… speak your answer now' : 'Click the mic button and start speaking your answer'}
                </span>
              )}
            </div>

            {/* Recording controls */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginTop: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {!recording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    disabled={sarahSpeaking || submitting}
                    style={{
                      ...styles.controlBtn,
                      width: 'auto', borderRadius: '100px',
                      padding: '12px 24px', fontSize: '0.9rem',
                      background: sarahSpeaking ? 'rgba(15,23,42,0.04)' : 'linear-gradient(135deg, #22c55e, #16a34a)',
                      color: sarahSpeaking ? 'var(--text-muted)' : 'white',
                      fontWeight: '700',
                      cursor: sarahSpeaking ? 'not-allowed' : 'pointer',
                      opacity: sarahSpeaking ? 0.5 : 1,
                      display: 'inline-flex', alignItems: 'center', gap: '8px',
                    }}
                  >
                    <Mic size={18} />
                    {sarahSpeaking ? 'Wait for Sarah…' : 'Start Speaking'}
                  </button>
                ) : (
                  <>
                    <div style={styles.recordingIndicator}>
                      <div style={styles.recordingDot} />
                      Listening…
                      <div style={styles.waveformContainer}>
                        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} style={styles.waveBar(i)} />)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={stopRecording}
                      style={{
                        ...styles.controlBtn,
                        width: 'auto', borderRadius: '100px',
                        padding: '10px 20px', fontSize: '0.85rem',
                        background: '#ef4444', color: 'white',
                        fontWeight: '700',
                        display: 'inline-flex', alignItems: 'center', gap: '6px',
                      }}
                    >
                      <Square size={14} /> Done Speaking
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                className="btn-blue"
                disabled={submitting || !answer.trim()}
                onClick={submitAnswer}
                style={{
                  cursor: submitting || !answer.trim() ? 'not-allowed' : 'pointer',
                  opacity: submitting || !answer.trim() ? 0.6 : 1,
                  display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                }}
              >
                <Send size={16} /> {submitting ? 'Submitting…' : 'Submit Answer'}
              </button>
            </div>

            {/* Fallback: type answer */}
            <details style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
              <summary style={{ fontSize: '0.78rem', color: 'var(--text-muted)', cursor: 'pointer', fontWeight: '600' }}>
                Having trouble with voice? Click to type instead
              </summary>
              <textarea
                className="form-input"
                rows={3}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your answer here…"
                style={{ resize: 'vertical', fontSize: '0.9rem', marginTop: '0.5rem' }}
              />
            </details>
          </div>
        </div>
      )}

      {/* ── Setup overlay ── */}
      <AnimatePresence>
        {setupPhase && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={styles.setupOverlay}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              style={styles.setupCard}
            >
              <img
                src="/sarah_avatar.jpg"
                alt="Sarah"
                style={{ width: '72px', height: '72px', borderRadius: '50%', objectFit: 'cover', border: '3px solid #2563eb', margin: '0 auto 1.5rem', display: 'block' }}
              />
              <h3 style={{ fontSize: '1.4rem', fontWeight: '800', marginBottom: '0.5rem' }}>Before we begin…</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '2rem', lineHeight: 1.6 }}>
                Sarah needs access to your <strong>camera</strong> and <strong>microphone</strong> to conduct the interview.
                Please allow access when prompted by your browser.
              </p>

              <div style={{ textAlign: 'left', marginBottom: '2rem' }}>
                <div style={{ ...styles.permissionItem, ...(cameraReady ? styles.permGranted : styles.permPending) }}>
                  {cameraReady ? <CheckCircle2 size={22} color="#22c55e" /> : <Camera size={22} color="#f59e0b" />}
                  <div>
                    <p style={{ fontWeight: '700', fontSize: '0.95rem' }}>Camera</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{cameraReady ? 'Connected' : 'Required for interview'}</p>
                  </div>
                </div>
                <div style={{ ...styles.permissionItem, ...(micReady ? styles.permGranted : styles.permPending) }}>
                  {micReady ? <CheckCircle2 size={22} color="#22c55e" /> : <Mic size={22} color="#f59e0b" />}
                  <div>
                    <p style={{ fontWeight: '700', fontSize: '0.95rem' }}>Microphone</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{micReady ? 'Connected' : 'Required for voice answers'}</p>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => setSetupPhase(false)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontWeight: '700', cursor: 'pointer', padding: '0.85rem 1.5rem' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-blue"
                  onClick={completeSetup}
                  style={{ cursor: 'pointer', padding: '0.85rem 2.5rem', fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                >
                  <Video size={18} /> Allow & Start
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Toast ── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            style={{
              position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 3000,
              background: toast.type === 'success' ? '#22c55e' : '#ef4444',
              color: 'white', padding: '1.2rem 2.2rem', borderRadius: '16px', fontWeight: '700',
            }}
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default StudentInterview;
