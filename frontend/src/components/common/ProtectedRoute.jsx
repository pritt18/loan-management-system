import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-slate-500 font-medium">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect based on current role
    if (user.role === 'APPLICANT') {
      return <Navigate to="/applicant/dashboard" replace />;
    }
    if (user.role === 'LOAN_OFFICER') {
      return <Navigate to="/officer/queue" replace />;
    }
    if (user.role === 'ADMIN') {
      return <Navigate to="/admin/pipeline" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return children;
};
