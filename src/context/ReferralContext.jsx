import React, { createContext, useState, useEffect, useCallback, useRef } from 'react';

export const ReferralContext = createContext();

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function readJson(res) {
  const text = await res.text();
  if (!text) {
    if (!res.ok) {
      throw new Error(
        res.status === 502 || res.status === 504 || res.status === 0
          ? 'API server is not running. In a terminal run: npm run dev:server (or npm run dev:all)'
          : `Server returned empty response (${res.status})`
      );
    }
    return {};
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Invalid response from server. Is the API running on port 5000?');
  }
}

async function parseError(res) {
  const data = await readJson(res);
  const err = new Error(data.error || data.message || 'Request failed');
  err.status = res.status;
  throw err;
}

export const ReferralProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('reffjob_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [authToken, setAuthToken] = useState(() => localStorage.getItem('reffjob_token') || null);
  const [refreshToken, setRefreshToken] = useState(() => localStorage.getItem('reffjob_refresh') || null);
  const [sessionExpired, setSessionExpired] = useState(false);

  // Refs so the fetch wrapper always sees the latest tokens without re-creating itself every render.
  const authTokenRef = useRef(authToken);
  const refreshTokenRef = useRef(refreshToken);
  authTokenRef.current = authToken;
  refreshTokenRef.current = refreshToken;
  const refreshInFlight = useRef(null);

  const [jobs, setJobs] = useState([]);
  const [requests, setRequests] = useState([]);
  const [adminStats, setAdminStats] = useState({ userCount: 0, requestCount: 0, jobCount: 0, leadCount: 0 });

  useEffect(() => {
    if (currentUser && authToken) {
      localStorage.setItem('reffjob_user', JSON.stringify(currentUser));
      localStorage.setItem('reffjob_token', authToken);
      if (refreshToken) localStorage.setItem('reffjob_refresh', refreshToken);
    } else {
      localStorage.removeItem('reffjob_user');
      localStorage.removeItem('reffjob_token');
      localStorage.removeItem('reffjob_refresh');
    }
  }, [currentUser, authToken, refreshToken]);

  const clearSession = useCallback(() => {
    setCurrentUser(null);
    setAuthToken(null);
    setRefreshToken(null);
  }, []);

  const doRefresh = useCallback(async () => {
    const rt = refreshTokenRef.current;
    if (!rt) return null;
    if (!refreshInFlight.current) {
      refreshInFlight.current = fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      })
        .then(async (res) => {
          if (!res.ok) return null;
          return readJson(res);
        })
        .catch(() => null)
        .finally(() => {
          refreshInFlight.current = null;
        });
    }
    const data = await refreshInFlight.current;
    if (data?.token) {
      setAuthToken(data.token);
      setRefreshToken(data.refreshToken);
      if (data.user) setCurrentUser((u) => (u ? { ...u, ...data.user } : data.user));
      return data.token;
    }
    return null;
  }, []);

  /** Authenticated fetch: retries once with a refreshed access token on a 401. */
  const apiFetch = useCallback(
    async (path, options = {}) => {
      const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
      const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
      const buildHeaders = (token) => ({
        ...(isForm ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      });

      let res = await fetch(url, { ...options, headers: buildHeaders(authTokenRef.current) });
      if (res.status === 401 && refreshTokenRef.current) {
        const newToken = await doRefresh();
        if (newToken) {
          res = await fetch(url, { ...options, headers: buildHeaders(newToken) });
        } else {
          clearSession();
          setSessionExpired(true);
        }
      }
      return res;
    },
    [doRefresh, clearSession]
  );

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
  });

  const fetchJobs = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/jobs`);
      if (res.ok) setJobs(await res.json());
    } catch (err) {
      console.error('Failed to fetch jobs:', err);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchReferrals = async () => {
    if (!authToken) return;
    try {
      const res = await apiFetch('/referrals');
      if (res.ok) setRequests(await res.json());
    } catch (err) {
      console.error('Failed to fetch referrals:', err);
    }
  };

  useEffect(() => {
    if (currentUser) fetchReferrals();
  }, [currentUser, authToken]);

  const fetchAdminData = async () => {
    if (!authToken || currentUser?.role !== 'admin') return;
    try {
      const statsRes = await apiFetch('/admin/stats');
      if (statsRes.ok) setAdminStats(await statsRes.json());
    } catch (err) {
      console.error('Failed to fetch admin data:', err);
    }
  };

  useEffect(() => {
    if (currentUser?.role === 'admin') fetchAdminData();
  }, [currentUser, authToken]);

  const applyAuth = (data) => {
    setSessionExpired(false);
    setCurrentUser(data.user);
    setAuthToken(data.token);
    if (data.refreshToken) setRefreshToken(data.refreshToken);
    return data.user;
  };

  // ───────────────────────── auth ─────────────────────────

  const registerUser = async (name, email, password, role, companyOrCollege) => {
    if (role === 'admin') throw new Error('Admin accounts cannot be registered publicly');
    const res = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password: password || 'signup', role, companyOrCollege }),
    });
    const data = await readJson(res);
    if (res.status === 202 && data.requiresOtp) {
      return { requiresOtp: true, message: data.message || `Verification code sent to ${email}` };
    }
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    return applyAuth(data);
  };

  const requestOtp = async (email, role, purpose, name = '', companyOrCollege = '') => {
    const res = await fetch(`${API_BASE_URL}/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role, purpose, name, companyOrCollege }),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error || data.message || 'Failed to send OTP');
    return data.message || `Verification code sent to ${email}`;
  };

  const verifyOtpUser = async (email, code, role) => {
    const res = await fetch(`${API_BASE_URL}/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code, role }),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error || 'Invalid or expired code');
    return applyAuth(data);
  };

  const loginUser = async (email, password, role) => {
    const endpoint = role === 'admin' ? `${API_BASE_URL}/auth/admin/login` : `${API_BASE_URL}/auth/login`;
    const body = role === 'admin' ? { email, password } : { email, password, role };
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error || 'Authentication failed');
    return applyAuth(data);
  };

  const loginWithGoogle = async (credential, role) => {
    const res = await fetch(`${API_BASE_URL}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential, role }),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error || 'Google sign-in failed');
    return applyAuth(data);
  };

  const startPasswordReset = async (email, role) => {
    const res = await fetch(`${API_BASE_URL}/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role, purpose: 'password_reset' }),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error || data.message || 'Failed to send OTP');
    return data.message || `Verification code sent to ${email}`;
  };

  const completePasswordReset = async (email, role, code, newPassword) => {
    const res = await fetch(`${API_BASE_URL}/auth/password/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role, code, newPassword }),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error || 'Password reset failed');
    return data;
  };

  const startChangePassword = async (role) => {
    const res = await apiFetch('/auth/password/change/start', { method: 'POST', body: JSON.stringify({ role }) });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error || data.message || 'Failed to send OTP');
    return data.message || 'OTP sent';
  };

  const completeChangePassword = async (role, code, newPassword) => {
    const res = await apiFetch('/auth/password/change/complete', {
      method: 'POST',
      body: JSON.stringify({ role, code, newPassword }),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error || 'Password change failed');
    return data;
  };

  const openProtectedPdf = async (downloadUrl, fileName = 'resume.pdf', { download = false } = {}) => {
    if (!authToken) throw new Error('Authentication required');
    if (!downloadUrl) throw new Error('Resume URL is missing');
    let path = downloadUrl;
    if (!path.startsWith('http')) {
      if (path.startsWith(API_BASE_URL)) {
        path = path.slice(API_BASE_URL.length);
      } else if (API_BASE_URL.endsWith('/api') && path.startsWith('/api/')) {
        path = path.slice('/api'.length);
      }
    }
    const res = await apiFetch(path);
    if (!res.ok) await parseError(res);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const win = download ? null : window.open(url, '_blank');
    if (!win) {
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const logoutUser = async () => {
    if (refreshToken) {
      try {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        /* ignore */
      }
    }
    clearSession();
  };

  // ───────────────────────── student ─────────────────────────

  const submitReferralRequest = async (requestData) => submitStudentRequest(requestData);

  const fetchStudentDashboard = async () => {
    const res = await apiFetch('/student/dashboard');
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const toQueryString = (params = {}) => {
    const entries = Object.entries(params).filter(
      ([, v]) => v !== undefined && v !== null && v !== ''
    );
    return new URLSearchParams(entries).toString();
  };

  const fetchStudentRequests = async (params = {}) => {
    const qs = toQueryString(params);
    const res = await apiFetch(qs ? `/student/requests?${qs}` : '/student/requests');
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const submitStudentRequest = async (payload) => {
    if (!authToken) throw new Error('Authentication required');
    const body = {
      company: payload.company,
      jobTitle: payload.jobTitle || payload.role || 'Referral Position',
      jobId: payload.jobId || payload.jobUrl || '',
      jobUrl: payload.jobUrl || undefined,
      message: payload.message || payload.msg,
      studentNote: payload.studentNote,
      resume: payload.resume,
    };
    const res = await apiFetch('/student/request', { method: 'POST', body: JSON.stringify(body) });
    if (!res.ok) await parseError(res);
    const data = await readJson(res);
    void fetchReferrals();
    return { data };
  };

  const resubmitStudentRequest = async (id, studentNote) => {
    const res = await apiFetch(`/student/request/${id}/resubmit`, {
      method: 'POST',
      body: JSON.stringify({ studentNote }),
    });
    if (!res.ok) await parseError(res);
    const data = await readJson(res);
    void fetchReferrals();
    return data;
  };

  const fetchStudentActivity = async () => {
    const res = await apiFetch('/student/activity');
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const fetchStudentResume = async () => {
    const res = await apiFetch('/student/resume');
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const uploadStudentResume = async (file) => {
    const form = new FormData();
    form.append('cv', file);
    const res = await apiFetch('/student/resume', { method: 'POST', body: form });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const fetchStudentNotifications = async () => {
    const res = await apiFetch('/student/notifications');
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const fetchStudentProfile = async () => {
    const res = await apiFetch('/student/profile');
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const updateStudentProfile = async (profile) => {
    const res = await apiFetch('/student/profile', { method: 'PATCH', body: JSON.stringify(profile) });
    if (!res.ok) await parseError(res);
    const data = await readJson(res);
    setCurrentUser((u) => ({ ...u, ...data }));
    return data;
  };

  const updateStudentSettings = async (settings) => {
    const res = await apiFetch('/student/settings', { method: 'PATCH', body: JSON.stringify(settings) });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const markNotificationsRead = async () => {
    await apiFetch('/student/notifications/read', { method: 'PATCH' });
  };

  // ───────────────────────── AI (Module B) ─────────────────────────

  const fetchAiStatus = async () => {
    const res = await apiFetch('/ai/status');
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const fetchLatestCvAnalysis = async () => {
    const res = await apiFetch('/ai/cv/latest');
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const analyzeCv = async (force = false) => {
    const res = await apiFetch('/ai/cv/analyze', { method: 'POST', body: JSON.stringify({ force }) });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const matchJd = async (file, jobDescription) => {
    const body = new FormData();
    body.append('cv', file);
    body.append('job_description', jobDescription);
    const res = await apiFetch('/ai/cv/jd-match', { method: 'POST', body });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const fetchInterviews = async () => {
    const res = await apiFetch('/ai/interviews');
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const startInterview = async () => {
    const res = await apiFetch('/ai/interviews', { method: 'POST' });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const fetchInterview = async (id) => {
    const res = await apiFetch(`/ai/interviews/${id}`);
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const answerInterview = async (id, answer, answerSeconds) => {
    const res = await apiFetch(`/ai/interviews/${id}/answer`, {
      method: 'POST',
      body: JSON.stringify({ answer, answerSeconds }),
    });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const finishInterview = async (id) => {
    const res = await apiFetch(`/ai/interviews/${id}/finish`, { method: 'POST' });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const transcribeAudio = async (blob) => {
    const form = new FormData();
    form.append('audio', blob, 'answer.webm');
    const res = await apiFetch('/ai/transcribe', { method: 'POST', body: form });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  // ───────────────────────── shared ─────────────────────────

  const submitJobListing = async (jobData) => {
    if (!authToken) return;
    const res = await apiFetch('/jobs', { method: 'POST', body: JSON.stringify(jobData) });
    if (!res.ok) await parseError(res);
    const data = await res.json();
    await fetchJobs();
    return data;
  };

  const updateRequestStatus = async (id, status, feedback) => {
    if (!authToken) return;
    const res = await apiFetch(`/referrals/${id}`, { method: 'PUT', body: JSON.stringify({ status, feedback }) });
    if (!res.ok) await parseError(res);
    const data = await res.json();
    await fetchReferrals();
    return data;
  };

  const setReferralOutcome = async (id, outcome, note) => {
    const res = await apiFetch(`/referrals/${id}/outcome`, { method: 'POST', body: JSON.stringify({ outcome, note }) });
    if (!res.ok) await parseError(res);
    const data = await res.json();
    await fetchReferrals();
    return data;
  };

  // ───────────────────────── admin ─────────────────────────

  const fetchAdminDashboard = async () => {
    const res = await apiFetch('/admin/dashboard');
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const fetchAdminRequests = async (filter = 'all') => {
    const res = await apiFetch(`/admin/requests?filter=${encodeURIComponent(filter)}`);
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const fetchAdminRequestDetail = async (id) => {
    const res = await apiFetch(`/admin/request/${id}`);
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const fetchAdminAlumni = async (company) => {
    const q = company ? `?company=${encodeURIComponent(company)}` : '';
    const res = await apiFetch(`/admin/alumni${q}`);
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const adminVerifyRequest = async (id, note) => {
    const res = await apiFetch(`/admin/request/${id}/verify`, { method: 'POST', body: JSON.stringify({ note }) });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const adminForwardRequest = async (id, alumniId, note) => {
    const res = await apiFetch(`/admin/request/${id}/forward`, { method: 'POST', body: JSON.stringify({ alumniId, note }) });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const adminImprovementRequest = async (id, note) => {
    const res = await apiFetch(`/admin/request/${id}/improvement`, { method: 'POST', body: JSON.stringify({ note }) });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const adminRejectRequest = async (id, note) => {
    const res = await apiFetch(`/admin/request/${id}/reject`, { method: 'POST', body: JSON.stringify({ note }) });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const fetchAdminAnalytics = async () => {
    const res = await apiFetch('/admin/analytics');
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const fetchAlumniDirectory = async (params = {}) => {
    const qs = toQueryString(params);
    const res = await apiFetch(qs ? `/admin/alumni-directory?${qs}` : '/admin/alumni-directory');
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const updateAlumniAdmin = async (id, patch) => {
    const res = await apiFetch(`/admin/alumni-directory/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const clearAllAlumniAdmin = async () => {
    const res = await apiFetch('/admin/alumni-directory', { method: 'DELETE' });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const fetchStudentsAdmin = async (q = '') => {
    const res = await apiFetch(`/admin/students?q=${encodeURIComponent(q)}`);
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const setStudentExtraInterviews = async (id, extra) => {
    const res = await apiFetch(`/admin/students/${id}/interviews`, { method: 'PATCH', body: JSON.stringify({ extra }) });
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  const importCsv = async (kind, file, { dryRun = true, sendInvites = false } = {}) => {
    const form = new FormData();
    form.append('file', file);
    const res = await apiFetch(
      `/admin/import/${kind}?dryRun=${dryRun}&sendInvites=${sendInvites}`,
      { method: 'POST', body: form }
    );
    if (!res.ok) await parseError(res);
    return readJson(res);
  };

  return (
    <ReferralContext.Provider
      value={{
        currentUser,
        authToken,
        sessionExpired,
        dismissSessionExpired: () => setSessionExpired(false),
        jobs,
        requests,
        adminStats,
        registerUser,
        requestOtp,
        verifyOtpUser,
        loginUser,
        loginWithGoogle,
        logoutUser,
        startPasswordReset,
        completePasswordReset,
        startChangePassword,
        completeChangePassword,
        openProtectedPdf,
        submitReferralRequest,
        submitStudentRequest,
        resubmitStudentRequest,
        fetchStudentDashboard,
        fetchStudentRequests,
        fetchStudentActivity,
        fetchStudentResume,
        uploadStudentResume,
        fetchStudentNotifications,
        fetchStudentProfile,
        updateStudentProfile,
        updateStudentSettings,
        markNotificationsRead,
        fetchAiStatus,
        fetchLatestCvAnalysis,
        apiFetch,
        analyzeCv,
        matchJd,
        fetchInterviews,
        startInterview,
        fetchInterview,
        answerInterview,
        finishInterview,
        transcribeAudio,
        submitJobListing,
        updateRequestStatus,
        setReferralOutcome,
        fetchJobs,
        fetchReferrals,
        fetchAdminData,
        fetchAdminDashboard,
        fetchAdminRequests,
        fetchAdminRequestDetail,
        fetchAdminAlumni,
        adminVerifyRequest,
        adminForwardRequest,
        adminImprovementRequest,
        adminRejectRequest,
        fetchAdminAnalytics,
        fetchAlumniDirectory,
        updateAlumniAdmin,
        clearAllAlumniAdmin,
        fetchStudentsAdmin,
        setStudentExtraInterviews,
        importCsv,
      }}
    >
      {children}
    </ReferralContext.Provider>
  );
};
