import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface Submission {
  _id: string;
  patientInfo: {
    name: string;
    age: number;
    gender: string;
    medicalHistory: string;
  };
  images: Array<{
    filename: string;
    originalName: string;
    size: number;
  }>;
  status: string;
  createdAt: string;
  updatedAt: string;
  analysisResult?: {
    diagnosis: string;
    confidence: number;
    recommendations: string[];
  };
}

const PatientHistory: React.FC = () => {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date');

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/patient/submissions', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSubmissions(response.data);
    } catch (error) {
      console.error('Error fetching submissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = async (submissionId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`/api/patient/submissions/${submissionId}/report`, {
        headers: { Authorization: `Bearer ${token}` },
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

  const filteredSubmissions = submissions.filter(submission => {
    if (filter === 'all') return true;
    return submission.status.toLowerCase().includes(filter.toLowerCase());
  });

  const sortedSubmissions = [...filteredSubmissions].sort((a, b) => {
    if (sortBy === 'date') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (sortBy === 'status') {
      return a.status.localeCompare(b.status);
    }
    return 0;
  });

  const getStatusBadge = (status: string) => {
    const statusClass = status.toLowerCase().replace(' ', '-');
    return <span className={`status-badge status-${statusClass}`}>{status}</span>;
  };

  if (loading) {
    return (
      <div className="patient-history">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading your submission history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="patient-history">
      <div className="history-header">
        <h1>📋 Submission History</h1>
        <p>View and manage all your dental image submissions</p>
      </div>

      <div className="history-controls">
        <div className="filter-controls">
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Submissions</option>
            <option value="pending">Pending</option>
            <option value="under review">Under Review</option>
            <option value="completed">Completed</option>
          </select>
          
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select"
          >
            <option value="date">Sort by Date</option>
            <option value="status">Sort by Status</option>
          </select>
        </div>
        
        <div className="history-stats">
          <span className="stat-item">
            Total: <strong>{submissions.length}</strong>
          </span>
          <span className="stat-item">
            Completed: <strong>{submissions.filter(s => s.status === 'Completed').length}</strong>
          </span>
        </div>
      </div>

      <div className="submissions-list">
        {sortedSubmissions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>No submissions found</h3>
            <p>You haven't submitted any dental images yet.</p>
            <button 
              onClick={() => window.location.href = '/patient/upload'}
              className="btn btn-primary"
            >
              Upload Your First Images
            </button>
          </div>
        ) : (
          sortedSubmissions.map((submission) => (
            <div key={submission._id} className="submission-card">
              <div className="submission-header">
                <div className="submission-info">
                  <h3>{submission.patientInfo.name}</h3>
                  <p className="submission-date">
                    {new Date(submission.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                {getStatusBadge(submission.status)}
              </div>
              
              <div className="submission-details">
                <div className="detail-item">
                  <span className="label">Images:</span>
                  <span className="value">{submission.images.length} files</span>
                </div>
                <div className="detail-item">
                  <span className="label">Age:</span>
                  <span className="value">{submission.patientInfo.age} years</span>
                </div>
                <div className="detail-item">
                  <span className="label">Gender:</span>
                  <span className="value">{submission.patientInfo.gender}</span>
                </div>
              </div>
              
              {submission.analysisResult && (
                <div className="analysis-preview">
                  <h4>Analysis Result</h4>
                  <p><strong>Diagnosis:</strong> {submission.analysisResult.diagnosis}</p>
                  <p><strong>Confidence:</strong> {(submission.analysisResult.confidence * 100).toFixed(1)}%</p>
                </div>
              )}
              
              <div className="submission-actions">
                <button 
                  onClick={() => setSelectedSubmission(submission)}
                  className="btn btn-outline"
                >
                  View Details
                </button>
                {submission.status === 'Completed' && (
                  <button 
                    onClick={() => handleDownloadReport(submission._id)}
                    className="btn btn-primary"
                  >
                    📄 Download Report
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Submission Details Modal */}
      {selectedSubmission && (
        <div className="modal-overlay" onClick={() => setSelectedSubmission(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Submission Details</h2>
              <button 
                onClick={() => setSelectedSubmission(null)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            
            <div className="modal-body">
              <div className="detail-section">
                <h3>Patient Information</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <span className="label">Name:</span>
                    <span className="value">{selectedSubmission.patientInfo.name}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Age:</span>
                    <span className="value">{selectedSubmission.patientInfo.age} years</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Gender:</span>
                    <span className="value">{selectedSubmission.patientInfo.gender}</span>
                  </div>
                  <div className="detail-item full-width">
                    <span className="label">Medical History:</span>
                    <span className="value">{selectedSubmission.patientInfo.medicalHistory || 'None provided'}</span>
                  </div>
                </div>
              </div>
              
              <div className="detail-section">
                <h3>Uploaded Images ({selectedSubmission.images.length})</h3>
                <div className="images-list">
                  {selectedSubmission.images.map((image, index) => (
                    <div key={index} className="image-item">
                      <span className="image-name">{image.originalName}</span>
                      <span className="image-size">{(image.size / 1024 / 1024).toFixed(2)} MB</span>
                    </div>
                  ))}
                </div>
              </div>
              
              {selectedSubmission.analysisResult && (
                <div className="detail-section">
                  <h3>Analysis Results</h3>
                  <div className="analysis-details">
                    <div className="detail-item">
                      <span className="label">Diagnosis:</span>
                      <span className="value">{selectedSubmission.analysisResult.diagnosis}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Confidence:</span>
                      <span className="value">{(selectedSubmission.analysisResult.confidence * 100).toFixed(1)}%</span>
                    </div>
                    <div className="detail-item full-width">
                      <span className="label">Recommendations:</span>
                      <ul className="recommendations-list">
                        {selectedSubmission.analysisResult.recommendations.map((rec, index) => (
                          <li key={index}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <div className="modal-footer">
              {selectedSubmission.status === 'Completed' && (
                <button 
                  onClick={() => handleDownloadReport(selectedSubmission._id)}
                  className="btn btn-primary"
                >
                  📄 Download Report
                </button>
              )}
              <button 
                onClick={() => setSelectedSubmission(null)}
                className="btn btn-outline"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientHistory;