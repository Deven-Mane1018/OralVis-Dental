import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from './Toast';
import Header from './Header';
import Navbar from './Navbar';
import Footer from './Footer';
import LoadingSpinner from './LoadingSpinner';
import axios from 'axios';
import '../../styles/Settings.css';

interface UserSettings {
  notifications: {
    email: boolean;
    push: boolean;
    sms: boolean;
  };
  privacy: {
    profileVisibility: 'public' | 'private';
    dataSharing: boolean;
  };
  preferences: {
    theme: 'light' | 'dark' | 'auto';
    language: string;
    timezone: string;
  };
}

const Settings: React.FC = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'notifications' | 'privacy' | 'account'>('general');
  const [settings, setSettings] = useState<UserSettings>({
    notifications: {
      email: true,
      push: true,
      sms: false
    },
    privacy: {
      profileVisibility: 'private',
      dataSharing: false
    },
    preferences: {
      theme: 'light',
      language: language,
      timezone: 'UTC'
    }
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    fetchUserSettings();
  }, []);

  const fetchUserSettings = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/profile/settings', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (response.data.settings) {
        setSettings(response.data.settings);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSettingsUpdate = async (section: keyof UserSettings, data: any) => {
    try {
      const updatedSettings = {
        ...settings,
        [section]: { ...settings[section], ...data }
      };
      
      await axios.put('/api/profile/settings', 
        { settings: updatedSettings },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      setSettings(updatedSettings);
      showToast({
        type: 'success',
        title: 'Success',
        message: 'Settings updated successfully'
      });
    } catch (error: any) {
      console.error('Error updating settings:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to update settings'
      });
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      showToast({
        type: 'error',
        title: 'Error',
        message: 'New passwords do not match'
      });
      return;
    }

    try {
      await axios.put('/api/profile/change-password',
        {
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast({
        type: 'success',
        title: 'Success',
        message: 'Password changed successfully'
      });
    } catch (error: any) {
      console.error('Error changing password:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: error.response?.data?.message || 'Failed to change password'
      });
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="settings-page">
      <Header />
      <Navbar />
      
      <div className="settings-container">
        <div className="settings-header">
          <h1>Settings</h1>
          <p>Manage your account settings and preferences</p>
        </div>

        <div className="settings-content">
          <div className="settings-sidebar">
            <nav className="settings-nav">
              <button 
                className={`settings-nav-item ${activeTab === 'general' ? 'active' : ''}`}
                onClick={() => setActiveTab('general')}
              >
                🎛️ General
              </button>
              <button 
                className={`settings-nav-item ${activeTab === 'notifications' ? 'active' : ''}`}
                onClick={() => setActiveTab('notifications')}
              >
                🔔 Notifications
              </button>
              <button 
                className={`settings-nav-item ${activeTab === 'privacy' ? 'active' : ''}`}
                onClick={() => setActiveTab('privacy')}
              >
                🔒 Privacy
              </button>
              <button 
                className={`settings-nav-item ${activeTab === 'account' ? 'active' : ''}`}
                onClick={() => setActiveTab('account')}
              >
                👤 Account
              </button>
            </nav>
          </div>

          <div className="settings-main">
            {activeTab === 'general' && (
              <div className="settings-section">
                <h2>General Preferences</h2>
                
                <div className="setting-group">
                  <label>Theme</label>
                  <select 
                    value={settings.preferences.theme}
                    onChange={(e) => handleSettingsUpdate('preferences', { theme: e.target.value })}
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="auto">Auto</option>
                  </select>
                </div>

                <div className="setting-group">
                  <label>Language</label>
                  <select 
                    value={settings.preferences.language}
                    onChange={(e) => {
                      handleSettingsUpdate('preferences', { language: e.target.value });
                    }}
                  >
                    <option value="en">English</option>
                    <option value="es">Español</option>
                    <option value="fr">Français</option>
                  </select>
                </div>

                <div className="setting-group">
                  <label>Timezone</label>
                  <select 
                    value={settings.preferences.timezone}
                    onChange={(e) => handleSettingsUpdate('preferences', { timezone: e.target.value })}
                  >
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">Eastern Time</option>
                    <option value="America/Chicago">Central Time</option>
                    <option value="America/Denver">Mountain Time</option>
                    <option value="America/Los_Angeles">Pacific Time</option>
                  </select>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="settings-section">
                <h2>Notification Preferences</h2>
                
                <div className="setting-group">
                  <div className="setting-toggle">
                    <label>
                      <input 
                        type="checkbox"
                        checked={settings.notifications.email}
                        onChange={(e) => handleSettingsUpdate('notifications', { email: e.target.checked })}
                      />
                      <span>Email Notifications</span>
                    </label>
                    <p>Receive notifications via email</p>
                  </div>
                </div>

                <div className="setting-group">
                  <div className="setting-toggle">
                    <label>
                      <input 
                        type="checkbox"
                        checked={settings.notifications.push}
                        onChange={(e) => handleSettingsUpdate('notifications', { push: e.target.checked })}
                      />
                      <span>Push Notifications</span>
                    </label>
                    <p>Receive push notifications in your browser</p>
                  </div>
                </div>

                <div className="setting-group">
                  <div className="setting-toggle">
                    <label>
                      <input 
                        type="checkbox"
                        checked={settings.notifications.sms}
                        onChange={(e) => handleSettingsUpdate('notifications', { sms: e.target.checked })}
                      />
                      <span>SMS Notifications</span>
                    </label>
                    <p>Receive notifications via text message</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="settings-section">
                <h2>Privacy Settings</h2>
                
                <div className="setting-group">
                  <label>Profile Visibility</label>
                  <select 
                    value={settings.privacy.profileVisibility}
                    onChange={(e) => handleSettingsUpdate('privacy', { profileVisibility: e.target.value })}
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                  <p>Control who can see your profile information</p>
                </div>

                <div className="setting-group">
                  <div className="setting-toggle">
                    <label>
                      <input 
                        type="checkbox"
                        checked={settings.privacy.dataSharing}
                        onChange={(e) => handleSettingsUpdate('privacy', { dataSharing: e.target.checked })}
                      />
                      <span>Data Sharing</span>
                    </label>
                    <p>Allow anonymous data sharing for research purposes</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'account' && (
              <div className="settings-section">
                <h2>Account Settings</h2>
                
                <div className="account-info">
                  <h3>Account Information</h3>
                  <div className="info-item">
                    <label>Name:</label>
                    <span>{user?.name}</span>
                  </div>
                  <div className="info-item">
                    <label>Email:</label>
                    <span>{user?.email}</span>
                  </div>
                  <div className="info-item">
                    <label>Role:</label>
                    <span className="role-badge">{user?.role}</span>
                  </div>
                </div>

                <div className="password-section">
                  <h3>Change Password</h3>
                  <form onSubmit={handlePasswordChange}>
                    <div className="form-group">
                      <label>Current Password</label>
                      <input 
                        type="password"
                        value={passwordData.currentPassword}
                        onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>New Password</label>
                      <input 
                        type="password"
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                        required
                        minLength={6}
                      />
                    </div>
                    <div className="form-group">
                      <label>Confirm New Password</label>
                      <input 
                        type="password"
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                        required
                        minLength={6}
                      />
                    </div>
                    <button type="submit" className="btn-primary">
                      Change Password
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
};

export default Settings;