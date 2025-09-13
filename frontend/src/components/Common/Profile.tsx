import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from './Toast';
import Header from './Header';
import Navbar from './Navbar';
import Footer from './Footer';
import LoadingSpinner from './LoadingSpinner';
import axios from 'axios';
import '../../styles/Profile.css';

interface UserProfile {
  name: string;
  email: string;
  phone?: string;
  bio?: string;
  avatar?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  };
  emergencyContact?: {
    name?: string;
    phone?: string;
    relationship?: string;
  };
}

interface ProfileStats {
  totalSubmissions: number;
  completedAnalyses: number;
  pendingReviews: number;
  joinDate: string;
  lastLogin: string;
}

const Profile: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState<UserProfile>({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    bio: '',
    dateOfBirth: '',
    gender: '',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: ''
    },
    emergencyContact: {
      name: '',
      phone: '',
      relationship: ''
    }
  });
  const [stats, setStats] = useState<ProfileStats>({
    totalSubmissions: 0,
    completedAnalyses: 0,
    pendingReviews: 0,
    joinDate: '',
    lastLogin: ''
  });

  useEffect(() => {
    fetchProfile();
    fetchProfileStats();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/profile', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (response.data.profile) {
        setProfile({ ...profile, ...response.data.profile });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProfileStats = async () => {
    try {
      const response = await axios.get('/api/profile/stats', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (response.data.stats) {
        setStats(response.data.stats);
      }
    } catch (error) {
      console.error('Error fetching profile stats:', error);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      await axios.put('/api/profile', 
        { profile },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      setEditing(false);
      showToast({
        type: 'success',
        title: 'Success',
        message: 'Profile updated successfully'
      });
    } catch (error: any) {
      console.error('Error updating profile:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to update profile'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string, section?: string) => {
    if (section) {
      const currentSection = profile[section as keyof UserProfile] as Record<string, any> || {};
      setProfile({
        ...profile,
        [section]: {
          ...currentSection,
          [field]: value
        }
      });
    } else {
      setProfile({
        ...profile,
        [field]: value
      });
    }
  };

  if (loading && !profile.name) {
    return <LoadingSpinner />;
  }

  return (
    <div className="profile-page">
      <Header />
      <Navbar />
      
      <div className="profile-container">
        <div className="profile-header">
          <div className="profile-avatar-section">
            <div className="profile-avatar-large">
              {profile.name?.charAt(0) || user?.name?.charAt(0) || 'U'}
            </div>
            <div className="profile-info">
              <h1>{profile.name || user?.name}</h1>
              <p className="profile-email">{profile.email || user?.email}</p>
              <span className="profile-role">{user?.role}</span>
            </div>
          </div>
          
          <div className="profile-actions">
            {!editing ? (
              <button 
                className="btn-edit"
                onClick={() => setEditing(true)}
              >
                ✏️ Edit Profile
              </button>
            ) : (
              <div className="edit-actions">
                <button 
                  className="btn-save"
                  onClick={handleProfileUpdate}
                  disabled={loading}
                >
                  💾 Save Changes
                </button>
                <button 
                  className="btn-cancel"
                  onClick={() => {
                    setEditing(false);
                    fetchProfile();
                  }}
                >
                  ❌ Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="profile-content">
          <div className="profile-main">
            <div className="profile-section">
              <h2>Personal Information</h2>
              
              <form onSubmit={handleProfileUpdate}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Full Name</label>
                    <input 
                      type="text"
                      value={profile.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      disabled={!editing}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input 
                      type="email"
                      value={profile.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      disabled={!editing}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Phone</label>
                    <input 
                      type="tel"
                      value={profile.phone || ''}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      disabled={!editing}
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>
                  <div className="form-group">
                    <label>Date of Birth</label>
                    <input 
                      type="date"
                      value={profile.dateOfBirth || ''}
                      onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
                      disabled={!editing}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Gender</label>
                    <select 
                      value={profile.gender || ''}
                      onChange={(e) => handleInputChange('gender', e.target.value)}
                      disabled={!editing}
                    >
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer-not-to-say">Prefer not to say</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Bio</label>
                  <textarea 
                    value={profile.bio || ''}
                    onChange={(e) => handleInputChange('bio', e.target.value)}
                    disabled={!editing}
                    placeholder="Tell us about yourself..."
                    rows={4}
                  />
                </div>
              </form>
            </div>

            <div className="profile-section">
              <h2>Address Information</h2>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Street Address</label>
                  <input 
                    type="text"
                    value={profile.address?.street || ''}
                    onChange={(e) => handleInputChange('street', e.target.value, 'address')}
                    disabled={!editing}
                    placeholder="123 Main Street"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>City</label>
                  <input 
                    type="text"
                    value={profile.address?.city || ''}
                    onChange={(e) => handleInputChange('city', e.target.value, 'address')}
                    disabled={!editing}
                    placeholder="New York"
                  />
                </div>
                <div className="form-group">
                  <label>State</label>
                  <input 
                    type="text"
                    value={profile.address?.state || ''}
                    onChange={(e) => handleInputChange('state', e.target.value, 'address')}
                    disabled={!editing}
                    placeholder="NY"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>ZIP Code</label>
                  <input 
                    type="text"
                    value={profile.address?.zipCode || ''}
                    onChange={(e) => handleInputChange('zipCode', e.target.value, 'address')}
                    disabled={!editing}
                    placeholder="10001"
                  />
                </div>
                <div className="form-group">
                  <label>Country</label>
                  <input 
                    type="text"
                    value={profile.address?.country || ''}
                    onChange={(e) => handleInputChange('country', e.target.value, 'address')}
                    disabled={!editing}
                    placeholder="United States"
                  />
                </div>
              </div>
            </div>

            <div className="profile-section">
              <h2>Emergency Contact</h2>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Contact Name</label>
                  <input 
                    type="text"
                    value={profile.emergencyContact?.name || ''}
                    onChange={(e) => handleInputChange('name', e.target.value, 'emergencyContact')}
                    disabled={!editing}
                    placeholder="John Doe"
                  />
                </div>
                <div className="form-group">
                  <label>Contact Phone</label>
                  <input 
                    type="tel"
                    value={profile.emergencyContact?.phone || ''}
                    onChange={(e) => handleInputChange('phone', e.target.value, 'emergencyContact')}
                    disabled={!editing}
                    placeholder="+1 (555) 987-6543"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Relationship</label>
                <select 
                  value={profile.emergencyContact?.relationship || ''}
                  onChange={(e) => handleInputChange('relationship', e.target.value, 'emergencyContact')}
                  disabled={!editing}
                >
                  <option value="">Select Relationship</option>
                  <option value="spouse">Spouse</option>
                  <option value="parent">Parent</option>
                  <option value="child">Child</option>
                  <option value="sibling">Sibling</option>
                  <option value="friend">Friend</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
          </div>

          <div className="profile-sidebar">
            <div className="stats-card">
              <h3>Profile Statistics</h3>
              <div className="stat-item">
                <span className="stat-label">Total Submissions</span>
                <span className="stat-value">{stats.totalSubmissions}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Completed Analyses</span>
                <span className="stat-value">{stats.completedAnalyses}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Pending Reviews</span>
                <span className="stat-value">{stats.pendingReviews}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Member Since</span>
                <span className="stat-value">
                  {stats.joinDate ? new Date(stats.joinDate).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Last Login</span>
                <span className="stat-value">
                  {stats.lastLogin ? new Date(stats.lastLogin).toLocaleDateString() : 'N/A'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
};

export default Profile;