import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

const Navbar: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <nav className="navbar">
      <div className="container">
        <div className="nav-content">
          <div className="nav-links">
            {user?.role === 'patient' && (
              <>
                <Link 
                  to="/patient/dashboard" 
                  className={`nav-link ${isActive('/patient/dashboard') ? 'active' : ''}`}
                >
                  {t('nav.dashboard')}
                </Link>
                <Link 
                  to="/patient/upload" 
                  className={`nav-link ${isActive('/patient/upload') ? 'active' : ''}`}
                >
                  {t('nav.upload')}
                </Link>
                <Link 
                  to="/patient/history" 
                  className={`nav-link ${isActive('/patient/history') ? 'active' : ''}`}
                >
                  {t('nav.history')}
                </Link>
              </>
            )}
            {user?.role === 'admin' && (
              <>
                <Link 
                  to="/admin/dashboard" 
                  className={`nav-link ${isActive('/admin/dashboard') ? 'active' : ''}`}
                >
                  {t('nav.dashboard')}
                </Link>
                <Link 
                  to="/admin/submissions" 
                  className={`nav-link ${isActive('/admin/submissions') ? 'active' : ''}`}
                >
                  {t('nav.submissions')}
                </Link>
                <Link 
                  to="/admin/users" 
                  className={`nav-link ${isActive('/admin/users') ? 'active' : ''}`}
                >
                  {t('nav.users')}
                </Link>
                <Link 
                  to="/admin/analytics" 
                  className={`nav-link ${isActive('/admin/analytics') ? 'active' : ''}`}
                >
                  {t('nav.analytics')}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;