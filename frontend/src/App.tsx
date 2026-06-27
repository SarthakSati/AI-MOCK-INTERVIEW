import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

// Import pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import ATSPage from './pages/ATSPage';
import ConfigureInterviewPage from './pages/ConfigureInterviewPage';
import InterviewSessionPage from './pages/InterviewSessionPage';
import CodingPage from './pages/CodingPage';
import ReportPage from './pages/ReportPage';
import PracticePlanPage from './pages/PracticePlanPage';
import RoadmapPage from './pages/RoadmapPage';
import AdminPage from './pages/AdminPage';
import RecruiterPage from './pages/RecruiterPage';

const App: React.FC = () => {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Candidate / Student Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['candidate']}>
              <DashboardLayout>
                <DashboardPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={['candidate']}>
              <DashboardLayout>
                <ProfilePage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/ats"
          element={
            <ProtectedRoute allowedRoles={['candidate']}>
              <DashboardLayout>
                <ATSPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/interview/configure"
          element={
            <ProtectedRoute allowedRoles={['candidate']}>
              <DashboardLayout>
                <ConfigureInterviewPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        {/* Test sessions are proctored without sidebar navigation links */}
        <Route
          path="/interview/session/:sessionId"
          element={
            <ProtectedRoute allowedRoles={['candidate']}>
              <InterviewSessionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coding"
          element={
            <ProtectedRoute allowedRoles={['candidate']}>
              <DashboardLayout>
                <CodingPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/report/:reportId"
          element={
            <ProtectedRoute allowedRoles={['candidate']}>
              <DashboardLayout>
                <ReportPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/practice"
          element={
            <ProtectedRoute allowedRoles={['candidate']}>
              <DashboardLayout>
                <PracticePlanPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/roadmap"
          element={
            <ProtectedRoute allowedRoles={['candidate']}>
              <DashboardLayout>
                <RoadmapPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        {/* Recruiter / Placement Officer Routes */}
        <Route
          path="/recruiter"
          element={
            <ProtectedRoute allowedRoles={['recruiter', 'placement-officer', 'admin']}>
              <DashboardLayout>
                <RecruiterPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        {/* Admin Dashboard */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <AdminPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        {/* Catch-all Redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
