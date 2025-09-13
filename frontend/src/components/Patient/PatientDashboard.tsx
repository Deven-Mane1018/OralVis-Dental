import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../Common/Toast';
import { useSocket } from '../../context/SocketContext';
import Header from '../Common/Header';
import Navbar from '../Common/Navbar';
import Footer from '../Common/Footer';
import PatientUpload from './PatientUpload';
import StartScreeningModal from '../Common/StartScreeningModal';
import axios from 'axios';
import '../../styles/PatientDashboard.css';

interface Stats {
  totalSubmissions: number;
  pendingReviews: number;
  completedAnalyses: number;
  lastUpload: string;
}

interface Submission {
  id: string;
  date: string;
  status: string;
  type: string;
  doctor: string;
  patientInfo?: {
    age: number;
    gender: string;
     symptoms: string;
   };
   imageCount?: number;
}

const PatientDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const { socket } = useSocket();
  const location = useLocation();
  const [stats, setStats] = useState<Stats>({
    totalSubmissions: 0,
    pendingReviews: 0,
    completedAnalyses: 0,
    lastUpload: ''
  });
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showStartScreeningModal, setShowStartScreeningModal] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);

  const fetchDashboardData = useCallback(async () => {
    try {
      setError(null);
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [statsResponse, submissionsResponse] = await Promise.all([
        axios.get('/api/patient/stats', { headers }),
        axios.get('/api/patient/submissions', { headers })
      ]);
      setStats(statsResponse.data);
      setSubmissions(submissionsResponse.data);
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error);
      const errorMessage = error.response?.data?.message || 'Failed to load dashboard data';
      
      // Handle authentication errors
      if (error.response?.status === 401) {
        console.log('Authentication failed, logging out...');
        logout();
        window.location.href = '/login';
        return;
      }
      
      setError(errorMessage);
      showToast({
        type: 'error',
        title: 'Error',
        message: errorMessage
      });
    } finally {
      // Loading state removed
    }
  }, [logout, showToast]);

  useEffect(() => {
    fetchDashboardData();
  }, [location.pathname, fetchDashboardData]); // Re-fetch when navigating to dashboard

  // Set up real-time event listeners
  useEffect(() => {
    if (!socket) return;

    // Join patient dashboard room
    socket.emit('join_patient_room');

    // Listen for submission creation confirmation
    socket.on('submissionCreated', (data) => {
      showToast({
        type: 'success',
        title: 'Upload Successful',
        message: data.message || 'Your submission has been uploaded successfully'
      });
      // Refresh dashboard data to show new submission
      fetchDashboardData();
    });

    // Listen for submission updates (annotations, etc.)
    socket.on('submissionUpdated', (data) => {
      showToast({
        type: 'success',
        title: 'Submission Updated',
        message: data.message || 'Your submission has been updated'
      });
      // Refresh dashboard data to show updated status
      fetchDashboardData();
    });

    // Listen for status changes
    socket.on('submissionStatusChanged', (data) => {
      showToast({
        type: 'info',
        title: 'Status Update',
        message: data.message || `Status changed from ${data.oldStatus} to ${data.newStatus}`
      });
      // Refresh dashboard data to show new status
      fetchDashboardData();
    });

    return () => {
      socket.off('submissionCreated');
      socket.off('submissionUpdated');
      socket.off('submissionStatusChanged');
    };
  }, [socket, showToast, fetchDashboardData]);

  // Re-fetch data when component becomes visible again
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchDashboardData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchDashboardData]);

  const handleDownloadReport = async (submissionId: string) => {
    try {
      const response = await axios.get(`/api/patient/submissions/${submissionId}/report`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `report-${submissionId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error downloading report:', error);
    }
  };

  return (
    <div className="patient-dashboard">
      <Header />
      <Navbar />
      
      <main className="dashboard-main">
        <div className="dashboard-container">
          {/* Welcome Header */}
          <div className="dashboard-header">
            <h1 className="dashboard-title">Hello, {user?.name || 'Dev'}</h1>
          </div>

          {error ? (
            <div className="error-container">
              <div className="error-card">
                <div className="error-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <h3>Unable to Load Dashboard</h3>
                <p>{error}</p>
                <button className="retry-btn" onClick={fetchDashboardData}>
                  <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Try Again
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Statistics Cards */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Total Submissions</div>
                    <div className="stat-number">{stats.totalSubmissions}</div>
                  </div>
                </div>
                
                <div className="stat-card">
                  <div className="stat-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Reports Ready</div>
                    <div className="stat-number">{stats.completedAnalyses}</div>
                  </div>
                </div>
                
                <div className="stat-card">
                  <div className="stat-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Pending Reviews</div>
                    <div className="stat-number">{stats.pendingReviews}</div>
                  </div>
                </div>
              </div>
              
              {/* Start New Screening Button */}
              <button 
                className="new-screening-btn"
                onClick={() => setShowStartScreeningModal(true)}
              >
                <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Start New Screening
              </button>
              
              {/* My Submissions */}
              <div className="submissions-section">
                <h2 className="section-title">My Submissions</h2>
                
                <div className="submissions-table">
                  <div className="table-header">
                    <div className="header-cell">Date</div>
                    <div className="header-cell">Status</div>
                    <div className="header-cell">Report</div>
                    <div className="header-cell">Action</div>
                  </div>
                  
                  {submissions.length > 0 ? (
                    submissions.slice(0, 5).map((submission, index) => (
                      <div key={submission.id} className="table-row">
                        <div className="table-cell date-cell">
                          {new Date(submission.date).toLocaleDateString('en-GB', { 
                            day: '2-digit', 
                            month: 'short', 
                            year: 'numeric'
                          })}
                        </div>
                        <div className="table-cell status-cell">
                          <span className={`status-badge ${submission.status.toLowerCase().replace(' ', '-')}`}>
                            {submission.status}
                          </span>
                        </div>
                        <div className="table-cell report-cell">
                          {submission.status === 'Report Ready' ? (
                            <button 
                              className="download-btn"
                              onClick={() => handleDownloadReport(submission.id)}
                            >
                              Download PDF
                            </button>
                          ) : (
                            <span className="report-status">Pending</span>
                          )}
                        </div>
                        <div className="table-cell action-cell">
                          <button 
                            className="action-arrow"
                            onClick={() => setSelectedSubmission(submission)}
                          >
                            →
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="empty-state">
                      <p>No submissions yet</p>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Dental Tip */}
              <div className="tip-section">
                <div className="tip-card">
                  <div className="tip-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <div className="tip-content">
                    <h3>Dental Tip of the Day</h3>
                    <p>Brush gently twice daily for gum health.</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
      
      {/* Start Screening Modal */}
      {showStartScreeningModal && (
        <StartScreeningModal 
          onClose={() => setShowStartScreeningModal(false)}
        />
      )}
      
      {/* Upload Modal */}
      {showUploadModal && (
        <PatientUpload 
          onUploadComplete={() => {
            setShowUploadModal(false);
            fetchDashboardData();
          }}
        />
      )}
      
      {/* Submission Details Modal */}
      {selectedSubmission && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Submission Details</h3>
              <button 
                className="modal-close"
                onClick={() => setSelectedSubmission(null)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-row">
                <strong>Date:</strong> {new Date(selectedSubmission.date).toLocaleDateString()}
              </div>
              <div className="detail-row">
                <strong>Status:</strong> {selectedSubmission.status}
              </div>
              <div className="detail-row">
                <strong>Type:</strong> {selectedSubmission.type}
              </div>
              <div className="detail-row">
                <strong>Doctor:</strong> {selectedSubmission.doctor}
              </div>
              {selectedSubmission.patientInfo && (
                <>
                  <div className="detail-row">
                    <strong>Age:</strong> {selectedSubmission.patientInfo.age}
                  </div>
                  <div className="detail-row">
                    <strong>Gender:</strong> {selectedSubmission.patientInfo.gender}
                  </div>
                  <div className="detail-row">
                    <strong>Symptoms:</strong> {selectedSubmission.patientInfo.symptoms}
                  </div>
                </>
              )}
              {selectedSubmission.imageCount && (
                <div className="detail-row">
                  <strong>Images Uploaded:</strong> {selectedSubmission.imageCount}
                </div>
              )}
              <div className="modal-actions">
                {selectedSubmission.status === 'Report Ready' && (
                  <button 
                    className="btn btn-primary"
                    onClick={() => handleDownloadReport(selectedSubmission.id)}
                  >
                    Download Report
                  </button>
                )}
                <button 
                  className="btn btn-secondary"
                  onClick={() => setSelectedSubmission(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <Footer />
    </div>
  );
};

export default PatientDashboard;