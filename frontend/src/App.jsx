import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/common/Navbar';
import { ProtectedRoute } from './components/common/ProtectedRoute';

import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';

// Applicant Pages
import { ApplicantDashboard } from './pages/applicant/ApplicantDashboard';
import { NewApplication } from './pages/applicant/NewApplication';
import { ApplicationDetails } from './pages/applicant/ApplicationDetails';

// Staff & Admin Pages
import { ReviewQueue } from './pages/staff/ReviewQueue';
import { StaffApplicationView } from './pages/staff/StaffApplicationView';
import { UserManagement } from './pages/admin/UserManagement';

const RootRedirect = () => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role === 'APPLICANT') {
    return <Navigate to="/applicant/dashboard" replace />;
  }

  if (user?.role === 'LOAN_OFFICER') {
    return <Navigate to="/officer/queue" replace />;
  }

  if (user?.role === 'ADMIN') {
    return <Navigate to="/admin/pipeline" replace />;
  }

  return <Navigate to="/login" replace />;
};

const Layout = ({ children }) => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar />
      <main className="flex-1 pb-16">{children}</main>
    </div>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Authentication Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Root Redirect */}
          <Route path="/" element={<RootRedirect />} />

          {/* Applicant Protected Routes */}
          <Route
            path="/applicant/dashboard"
            element={
              <ProtectedRoute allowedRoles={['APPLICANT']}>
                <Layout>
                  <ApplicantDashboard />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/applicant/new"
            element={
              <ProtectedRoute allowedRoles={['APPLICANT']}>
                <Layout>
                  <NewApplication />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/applicant/applications/:id"
            element={
              <ProtectedRoute allowedRoles={['APPLICANT']}>
                <Layout>
                  <ApplicationDetails />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Loan Officer Protected Routes */}
          <Route
            path="/officer/queue"
            element={
              <ProtectedRoute allowedRoles={['LOAN_OFFICER', 'ADMIN']}>
                <Layout>
                  <ReviewQueue />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/applications/:id"
            element={
              <ProtectedRoute allowedRoles={['LOAN_OFFICER', 'ADMIN']}>
                <Layout>
                  <StaffApplicationView />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Admin Protected Routes */}
          <Route
            path="/admin/pipeline"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <Layout>
                  <ReviewQueue />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/applications/:id"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <Layout>
                  <StaffApplicationView />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <Layout>
                  <UserManagement />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Catch-all redirect */}
          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
