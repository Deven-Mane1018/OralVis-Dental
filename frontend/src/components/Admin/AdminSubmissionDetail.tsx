import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../Common/Toast';
import LoadingSpinner from '../Common/LoadingSpinner';
import Header from '../Common/Header';
import Navbar from '../Common/Navbar';
import '../../styles/AdminSubmissionDetail.css';

interface SubmissionDetail {
  _id: string;
  patientId: {
    _id: string;
    name: string;
    email: string;
  };
  patientInfo: {
    name: string;
    age: number;
    gender: string;
    symptoms?: string;
    medicalHistory?: string;
  };
  images: Array<{
    filename: string;
    originalName: string;
    size: number;
  }>;
  imageCount: number;
  status: 'pending' | 'under_review' | 'completed';
  createdAt: string;
  updatedAt: string;
  analysisResult?: {
    diagnosis: string;
    confidence: number;
    recommendations: string[];
  };
  annotations?: any;
  notes?: string;
}

const AdminSubmissionDetail: React.FC = () => {
  const { submissionId } = useParams<{ submissionId: string }>();
  const { logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [submission, setSubmission] = useState<SubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [submissionStatus, setSubmissionStatus] = useState<'pending' | 'under_review' | 'completed'>('pending');

  useEffect(() => {
    fetchSubmissionDetail();
  }, [submissionId]);

  const fetchSubmissionDetail = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/admin/submissions/${submissionId}/annotate`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSubmission(response.data.submission);
      setSubmissionStatus(response.data.submission.status);
      setAdminNotes(response.data.submission.notes || '');
    } catch (error: any) {
      console.error('Error fetching submission detail:', error);
      if (error.response?.status === 401) {
        logout();
        navigate('/login');
        return;
      }
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to load submission details'
      });
      // Use mock data for demonstration
      setSubmission({
        _id: submissionId || 'mock1',
        patientId: { _id: 'p1', name: 'John Doe', email: 'john@example.com' },
        patientInfo: {
          name: 'John Doe',
          age: 35,
          gender: 'Male',
          symptoms: 'Tooth pain in upper right molar, sensitivity to cold drinks, occasional bleeding gums',
          medicalHistory: 'Previous dental work: Root canal on tooth #14 (2019), Regular cleanings, No known allergies'
        },
        images: [
          { filename: 'teeth-1757694414269-818808537.jpg', originalName: 'front_teeth.jpg', size: 2048576 },
          { filename: 'teeth-1757694761959-449321979.jpg', originalName: 'side_view.jpg', size: 1856432 }
        ],
        imageCount: 2,
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    try {
      await axios.put(`/api/admin/submissions/${submissionId}/status`, {
        status: submissionStatus,
        notes: adminNotes
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      showToast({
        type: 'success',
        title: 'Success',
        message: 'Submission updated successfully'
      });
      fetchSubmissionDetail();
    } catch (error) {
      console.error('Error updating submission:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to update submission'
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatFileSize = (bytes: number) => {
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#f59e0b';
      case 'under_review': return '#3b82f6';
      case 'completed': return '#10b981';
      default: return '#6b7280';
    }
  };

  if (loading) {
    return (
      <div className="admin-submission-detail">
        <Header />
        <Navbar />
        <div className="container">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="admin-submission-detail">
        <Header />
        <Navbar />
        <div className="container">
          <div className="error-state">
            <h2>Submission Not Found</h2>
            <p>The requested submission could not be found.</p>
            <Link to="/admin/dashboard" className="btn btn-primary">Back to Dashboard</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-submission-detail">
      <Header />
      <Navbar />
      
      <div className="container">
        <div className="detail-header">
          <div className="breadcrumb">
            <Link to="/admin/dashboard">Dashboard</Link>
            <span>/</span>
            <Link to="/admin/submissions">Submissions</Link>
            <span>/</span>
            <span>Detail</span>
          </div>
          
          <div className="header-actions">
            <Link 
              to={`/admin/annotations/${submission._id}`}
              className="btn btn-primary"
            >
              Open Annotation Tool
            </Link>
            <button 
              onClick={handleStatusUpdate}
              className="btn btn-success"
            >
              Save Changes
            </button>
          </div>
        </div>

        <div className="detail-content">
          <div className="detail-grid">
            {/* Patient Information */}
            <div className="detail-card patient-info">
              <h3>Patient Information</h3>
              <div className="info-grid">
                <div className="info-item">
                  <label>Name:</label>
                  <span>{submission.patientInfo.name}</span>
                </div>
                <div className="info-item">
                  <label>Email:</label>
                  <span>{submission.patientId.email}</span>
                </div>
                <div className="info-item">
                  <label>Age:</label>
                  <span>{submission.patientInfo.age} years</span>
                </div>
                <div className="info-item">
                  <label>Gender:</label>
                  <span>{submission.patientInfo.gender}</span>
                </div>
                <div className="info-item full-width">
                  <label>Symptoms:</label>
                  <span>{submission.patientInfo.symptoms || 'No symptoms reported'}</span>
                </div>
                <div className="info-item full-width">
                  <label>Medical History:</label>
                  <span>{submission.patientInfo.medicalHistory || 'No medical history provided'}</span>
                </div>
              </div>
            </div>

            {/* Submission Details */}
            <div className="detail-card submission-info">
              <h3>Submission Details</h3>
              <div className="info-grid">
                <div className="info-item">
                  <label>Submission ID:</label>
                  <span>{submission._id}</span>
                </div>
                <div className="info-item">
                  <label>Status:</label>
                  <select 
                    value={submissionStatus}
                    onChange={(e) => setSubmissionStatus(e.target.value as any)}
                    className="status-select"
                    style={{ color: getStatusColor(submissionStatus) }}
                  >
                    <option value="pending">Pending</option>
                    <option value="under_review">Under Review</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div className="info-item">
                  <label>Submitted:</label>
                  <span>{formatDate(submission.createdAt)}</span>
                </div>
                <div className="info-item">
                  <label>Last Updated:</label>
                  <span>{formatDate(submission.updatedAt)}</span>
                </div>
                <div className="info-item">
                  <label>Image Count:</label>
                  <span>{submission.imageCount} files</span>
                </div>
              </div>
            </div>
          </div>

          {/* Images Section */}
          <div className="detail-card images-section">
            <h3>Uploaded Images ({submission.images.length})</h3>
            <div className="images-grid">
              {submission.images.map((image, index) => (
                <div key={index} className="image-card">
                  <div className="image-container">
                    <img 
                      src={`http://localhost:5000/uploads/${image.filename}`}
                      alt={image.originalName}
                      onClick={() => setSelectedImage(`http://localhost:5000/uploads/${image.filename}`)}
                      className="thumbnail"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = '/placeholder-image.png';
                      }}
                    />
                  </div>
                  <div className="image-info">
                    <p className="image-name">{image.originalName}</p>
                    <p className="image-size">{formatFileSize(image.size)}</p>
                    <Link 
                      to={`/admin/submissions/${submission._id}/annotate?imageIndex=${index}`}
                      className="btn btn-primary btn-sm annotate-btn"
                    >
                      🖊️ Annotate
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Admin Notes */}
          <div className="detail-card notes-section">
            <h3>Admin Notes & Review</h3>
            <textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Add your professional notes, observations, and recommendations here..."
              className="notes-textarea"
              rows={6}
            />
          </div>

          {/* Analysis Results (if available) */}
          {submission.analysisResult && (
            <div className="detail-card analysis-section">
              <h3>Analysis Results</h3>
              <div className="analysis-grid">
                <div className="analysis-item">
                  <label>Diagnosis:</label>
                  <span>{submission.analysisResult.diagnosis}</span>
                </div>
                <div className="analysis-item">
                  <label>Confidence:</label>
                  <span>{(submission.analysisResult.confidence * 100).toFixed(1)}%</span>
                </div>
                <div className="analysis-item full-width">
                  <label>Recommendations:</label>
                  <ul className="recommendations-list">
                    {submission.analysisResult.recommendations.map((rec, index) => (
                      <li key={index}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Image Modal */}
      {selectedImage && (
        <div className="image-modal" onClick={() => setSelectedImage(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button 
              className="modal-close"
              onClick={() => setSelectedImage(null)}
            >
              ×
            </button>
            <img src={selectedImage} alt="Full size" className="modal-image" />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSubmissionDetail;