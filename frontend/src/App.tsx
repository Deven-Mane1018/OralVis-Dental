import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import PatientDashboard from './components/Patient/PatientDashboard';
import AdminDashboard from './components/Admin/AdminDashboard';
import AdminSubmissionDetail from './components/Admin/AdminSubmissionDetail';
import AnnotationInterface from './components/Admin/AnnotationInterface';
import PatientUpload from './components/Patient/PatientUpload';
import PatientHistory from './components/Patient/PatientHistory';
import Settings from './components/Common/Settings';
import Profile from './components/Common/Profile';
import Insights from './components/Common/Insights';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { LanguageProvider } from './context/LanguageContext';
import { ToastProvider } from './components/Common/Toast';
import ErrorBoundary from './components/Common/ErrorBoundary';
import ProtectedRoute from './components/Common/ProtectedRoute';
import DashboardRedirect from './components/Common/DashboardRedirect';
import './App.css';

function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <SocketProvider>
            <ToastProvider>
            <Router>
              <div className="App">
                <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route 
                  path="/patient/dashboard" 
                  element={
                    <ProtectedRoute role="patient">
                      <PatientDashboard />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/patient/upload" 
                  element={
                    <ProtectedRoute role="patient">
                      <PatientUpload />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/patient/history" 
                  element={
                    <ProtectedRoute role="patient">
                      <PatientHistory />
                    </ProtectedRoute>
                  } 
                />
                <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                <Route 
                  path="/admin/dashboard" 
                  element={
                    <ProtectedRoute role="admin">
                      <AdminDashboard />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/submissions/:submissionId" 
                  element={
                    <ProtectedRoute role="admin">
                      <AdminSubmissionDetail />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/annotations/:submissionId" 
                  element={
                    <ProtectedRoute role="admin">
                      <AnnotationInterface />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/submissions" 
                  element={
                    <ProtectedRoute role="admin">
                      <AdminDashboard />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/users" 
                  element={
                    <ProtectedRoute role="admin">
                      <AdminDashboard />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/admin/analytics" 
                  element={
                    <ProtectedRoute role="admin">
                      <AdminDashboard />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/settings" 
                  element={
                    <ProtectedRoute>
                      <Settings />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/profile" 
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/insights" 
                  element={
                    <ProtectedRoute>
                      <Insights />
                    </ProtectedRoute>
                  } 
                />
                <Route path="/dashboard" element={<DashboardRedirect />} />
                <Route path="/" element={<DashboardRedirect />} />
                </Routes>
              </div>
            </Router>
             </ToastProvider>
           </SocketProvider>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}

export default App;