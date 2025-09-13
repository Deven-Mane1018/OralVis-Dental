import React, { useState, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../Common/Toast';
import axios from 'axios';

interface UploadFile {
  id: string;
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  error?: string;
  preview?: string;
}

interface PatientUploadProps {
  onUploadComplete?: () => void;
}

const PatientUpload: React.FC<PatientUploadProps> = ({ onUploadComplete }) => {
  const { user, logout } = useAuth();
  const { socket } = useSocket();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [patientInfo, setPatientInfo] = useState({
    age: '',
    gender: '',
    symptoms: '',
    medicalHistory: ''
  });
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback((selectedFiles: FileList | null) => {
    if (!selectedFiles) return;
    
    const newFiles = Array.from(selectedFiles).map(file => {
      const id = Math.random().toString(36).substr(2, 9);
      const preview = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
      
      return {
        id,
        file,
        progress: 0,
        status: 'pending' as const,
        preview
      };
    });
    
    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const removeFile = (id: string) => {
    setFiles(prev => {
      const fileToRemove = prev.find(f => f.id === id);
      if (fileToRemove?.preview) {
        URL.revokeObjectURL(fileToRemove.preview);
      }
      return prev.filter(f => f.id !== id);
    });
  };

  const validateForm = () => {
    if (files.length === 0) {
      alert('Please select at least one file to upload.');
      return false;
    }
    
    if (!patientInfo.age || !patientInfo.gender) {
      alert('Please fill in required patient information (age and gender).');
      return false;
    }
    
    return true;
  };

  const uploadFiles = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    setIsUploading(true);
    setUploadProgress(0);
    
    try {
      const formData = new FormData();
      
      // Add patient information
      formData.append('patientInfo', JSON.stringify(patientInfo));
      
      // Add files
      files.forEach((fileItem) => {
        formData.append('files', fileItem.file);
      });
      
      const token = localStorage.getItem('token');
      
      const response = await axios.post('/api/submissions/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`
        },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round(
            (progressEvent.loaded * 100) / (progressEvent.total || 1)
          );
          setUploadProgress(progress);
          
          // Update individual file progress
          setFiles(prev => prev.map(file => ({
            ...file,
            progress,
            status: progress === 100 ? 'completed' : 'uploading'
          })));
        }
      });
      
      if (response.data.success) {
        // Mark all files as completed
        setFiles(prev => prev.map(file => ({
          ...file,
          status: 'completed',
          progress: 100
        })));
        
        showToast({
          type: 'success',
          title: 'Upload Successful',
          message: `Successfully uploaded ${files.length} file(s). Redirecting to dashboard...`
        });
        
        // Call completion callback if provided
        if (onUploadComplete) {
          setTimeout(() => {
            onUploadComplete();
          }, 1000);
        }
        
        setTimeout(() => {
          navigate('/patient/dashboard');
        }, 1500);
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      console.error('Error response:', error.response);
      console.error('Error response data:', error.response?.data);
      console.error('Error status:', error.response?.status);
      console.error('Error message:', error.message);
      
      // Mark files as error
      setFiles(prev => prev.map(file => ({
        ...file,
        status: 'error',
        error: error.response?.data?.message || 'Upload failed'
      })));
      
      showToast({
        type: 'error',
        title: 'Upload Failed',
        message: error.response?.data?.message || 'Upload failed. Please try again.'
      });
    } finally {
      setIsUploading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div>
      <nav className="navbar">
        <div className="container">
          <h1>OralVis Healthcare - Upload Images</h1>
          <div className="nav-links">
            <span>Welcome, {user?.name}</span>
            <Link to="/patient/dashboard">Dashboard</Link>
            <button onClick={logout} className="btn btn-secondary">Logout</button>
          </div>
        </div>
      </nav>
      
      <div className="container">
        <div className="card">
          <h2>Upload Oral Health Images</h2>
          <p>Upload your oral health images for AI analysis and professional review.</p>
          
          <form onSubmit={uploadFiles}>
            {/* Patient Information */}
            <div className="form-section">
              <h3>Patient Information</h3>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="age">Age *</label>
                  <input
                    type="number"
                    id="age"
                    value={patientInfo.age}
                    onChange={(e) => setPatientInfo(prev => ({ ...prev, age: e.target.value }))}
                    className="form-control"
                    placeholder="Enter age"
                    disabled={isUploading}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="gender">Gender *</label>
                  <select
                    id="gender"
                    value={patientInfo.gender}
                    onChange={(e) => setPatientInfo(prev => ({ ...prev, gender: e.target.value }))}
                    className="form-control"
                    disabled={isUploading}
                    required
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              
              <div className="form-group">
                <label htmlFor="symptoms">Symptoms</label>
                <textarea
                  id="symptoms"
                  value={patientInfo.symptoms}
                  onChange={(e) => setPatientInfo(prev => ({ ...prev, symptoms: e.target.value }))}
                  className="form-control"
                  placeholder="Describe any symptoms or concerns"
                  rows={3}
                  disabled={isUploading}
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="medicalHistory">Medical History</label>
                <textarea
                  id="medicalHistory"
                  value={patientInfo.medicalHistory}
                  onChange={(e) => setPatientInfo(prev => ({ ...prev, medicalHistory: e.target.value }))}
                  className="form-control"
                  placeholder="Any relevant medical history"
                  rows={3}
                  disabled={isUploading}
                />
              </div>
            </div>

            {/* File Upload Area */}
            <div className="form-group">
              <label>Upload Images *</label>
              <div
                className={`upload-area ${dragActive ? 'drag-active' : ''} ${isUploading ? 'disabled' : ''}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.dcm"
                  onChange={(e) => handleFiles(e.target.files)}
                  style={{ display: 'none' }}
                  disabled={isUploading}
                />
                <div className="upload-content">
                  <div className="upload-icon">📁</div>
                  <p className="upload-text">
                    {dragActive ? 'Drop files here' : 'Drag & drop files here or click to browse'}
                  </p>
                  <p className="upload-hint">
                    Supported formats: JPEG, PNG, BMP, TIFF, DICOM (Max 50MB per file)
                  </p>
                </div>
              </div>
            </div>

            {/* File List */}
            {files.length > 0 && (
              <div className="file-list">
                <h4>Selected Files ({files.length})</h4>
                {files.map((fileItem) => (
                  <div key={fileItem.id} className="file-item">
                    <div className="file-info">
                      {fileItem.preview && (
                        <img
                          src={fileItem.preview}
                          alt="Preview"
                          className="file-preview"
                        />
                      )}
                      <div className="file-details">
                        <p className="file-name">{fileItem.file.name}</p>
                        <p className="file-size">{formatFileSize(fileItem.file.size)}</p>
                      </div>
                    </div>
                    <div className="file-actions">
                      <span className={`file-status status-${fileItem.status}`}>
                        {fileItem.status === 'completed' ? '✓ Completed' :
                         fileItem.status === 'uploading' ? `${fileItem.progress}%` :
                         fileItem.status === 'error' ? '✗ Error' :
                         'Pending'}
                      </span>
                      {!isUploading && (
                        <button
                          type="button"
                          onClick={() => removeFile(fileItem.id)}
                          className="btn-remove"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    
                    {fileItem.status === 'uploading' && (
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{ width: `${fileItem.progress}%` }}
                        />
                      </div>
                    )}
                    
                    {fileItem.error && (
                      <p className="error-message">{fileItem.error}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Upload Progress */}
            {isUploading && (
              <div className="upload-progress">
                <div className="progress-info">
                  <span>Uploading...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
            
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={files.length === 0 || isUploading}
            >
              {isUploading ? 'Uploading...' : `Upload ${files.length} File${files.length !== 1 ? 's' : ''}`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PatientUpload;