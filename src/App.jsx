import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ReferralProvider } from './context/ReferralContext';
import Navbar from './components/Navbar';
import RequireRole from './components/RequireRole';
import Home from './pages/Home';
import Login from './pages/Login';
import StudentLayout from './components/student/StudentLayout';
import StudentDashboard from './pages/StudentDashboard';
import StudentNewRequest from './pages/student/StudentNewRequest';
import StudentProfile from './pages/student/StudentProfile';
import StudentNotifications from './pages/student/StudentNotifications';
import StudentSettings from './pages/student/StudentSettings';
import StudentCvScorer from './pages/student/StudentCvScorer';
import StudentInterview from './pages/student/StudentInterview';
import AlumniDashboard from './pages/AlumniDashboard';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <ReferralProvider>
      <Router>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/student"
            element={
              <RequireRole role="student">
                <StudentLayout />
              </RequireRole>
            }
          >
            <Route index element={<StudentDashboard />} />
            <Route path="new" element={<StudentNewRequest />} />
            <Route path="notifications" element={<StudentNotifications />} />
            <Route path="profile" element={<StudentProfile />} />
            <Route path="settings" element={<StudentSettings />} />
            <Route path="cv-scorer" element={<StudentCvScorer />} />
            <Route path="interview" element={<StudentInterview />} />
          </Route>
          <Route
            path="/alumni"
            element={
              <RequireRole role="alumni">
                <AlumniDashboard />
              </RequireRole>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireRole role="admin">
                <AdminDashboard />
              </RequireRole>
            }
          />
        </Routes>
      </Router>
    </ReferralProvider>
  );
}

export default App;
