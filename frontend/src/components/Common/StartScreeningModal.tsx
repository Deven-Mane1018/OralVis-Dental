import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from './Toast';
import '../../styles/StartScreeningModal.css';

interface StartScreeningModalProps {
  onClose: () => void;
}

const StartScreeningModal: React.FC<StartScreeningModalProps> = ({ onClose }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [selectedOption, setSelectedOption] = useState<'quick' | 'detailed' | ''>('');
  const [loading, setLoading] = useState(false);

  const handleStartScreening = async () => {
    if (!selectedOption) {
      showToast({
        type: 'warning',
        title: 'Selection Required',
        message: 'Please select a screening type to continue'
      });
      return;
    }

    setLoading(true);
    
    try {
      // Add a small delay for better UX
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Navigate to upload page with screening type parameter
      navigate(`/patient/upload?type=${selectedOption}`);
      onClose();
      
      showToast({
        type: 'success',
        title: 'Screening Started',
        message: `${selectedOption === 'quick' ? 'Quick' : 'Detailed'} screening initiated successfully`
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to start screening. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="modal-backdrop" onClick={handleBackdropClick}>
      <div className="screening-modal">
        <div className="modal-header">
          <h2>🦷 Start New Screening</h2>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        
        <div className="modal-content">
          <p className="modal-description">
            Choose the type of dental screening you'd like to perform. 
            Our AI-powered analysis will provide comprehensive insights based on your selection.
          </p>
          
          <div className="screening-options">
            <div 
              className={`screening-option ${selectedOption === 'quick' ? 'selected' : ''}`}
              onClick={() => setSelectedOption('quick')}
            >
              <div className="option-icon">⚡</div>
              <div className="option-content">
                <h3>Quick Screening</h3>
                <p>Fast analysis for routine checkups</p>
                <ul>
                  <li>Basic oral health assessment</li>
                  <li>Quick AI analysis (2-3 minutes)</li>
                  <li>Essential recommendations</li>
                  <li>Perfect for regular monitoring</li>
                </ul>
                <div className="option-time">⏱️ ~5 minutes</div>
              </div>
            </div>
            
            <div 
              className={`screening-option ${selectedOption === 'detailed' ? 'selected' : ''}`}
              onClick={() => setSelectedOption('detailed')}
            >
              <div className="option-icon">🔍</div>
              <div className="option-content">
                <h3>Detailed Screening</h3>
                <p>Comprehensive analysis with detailed insights</p>
                <ul>
                  <li>Complete oral health evaluation</li>
                  <li>Advanced AI analysis (5-10 minutes)</li>
                  <li>Detailed recommendations & treatment plans</li>
                  <li>Risk assessment and prevention tips</li>
                </ul>
                <div className="option-time">⏱️ ~15 minutes</div>
              </div>
            </div>
          </div>
          
          <div className="patient-info-preview">
            <h4>👤 Patient Information</h4>
            <div className="info-grid">
              <div className="info-item">
                <span className="info-label">Name:</span>
                <span className="info-value">{user?.name || 'Not specified'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Email:</span>
                <span className="info-value">{user?.email || 'Not specified'}</span>
              </div>
            </div>
            <p className="info-note">
              💡 You can update additional patient details during the upload process
            </p>
          </div>
        </div>
        
        <div className="modal-footer">
          <button 
            className="btn-cancel"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button 
            className="btn-start"
            onClick={handleStartScreening}
            disabled={!selectedOption || loading}
          >
            {loading ? (
              <>
                <span className="loading-spinner"></span>
                Starting...
              </>
            ) : (
              <>
                🚀 Start {selectedOption === 'quick' ? 'Quick' : selectedOption === 'detailed' ? 'Detailed' : ''} Screening
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default StartScreeningModal;