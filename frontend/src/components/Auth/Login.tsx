import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../Common/Toast';
import LoadingSpinner from '../Common/LoadingSpinner';


const Login: React.FC = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{email?: string; password?: string; general?: string}>({});
  
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const validateForm = () => {
    const newErrors: {email?: string; password?: string} = {};
    
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    setErrors({});

    try {
      await login(formData.email, formData.password);
      showToast({
        type: 'success',
        title: 'Success',
        message: 'Login successful! Welcome back.'
      });
      // Navigate to dashboard - DashboardRedirect will handle role-based routing
      navigate('/dashboard');
    } catch (err: any) {
      console.error('Login failed:', err);
      const errorMessage = err.response?.data?.message || 'Login failed. Please check your credentials.';
      setErrors({ general: errorMessage });
      showToast({
        type: 'error',
        title: 'Login Failed',
        message: errorMessage
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      padding: '20px',
      position: 'relative'
    }}>
      {/* Floating Elements */}
      <div style={{
        position: 'absolute',
        top: '10%',
        left: '10%',
        width: '80px',
        height: '80px',
        background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(240, 147, 251, 0.1))',
        borderRadius: '50%',
        animation: 'float 6s ease-in-out infinite',
        zIndex: 0
      }} />
      <div style={{
        position: 'absolute',
        top: '70%',
        right: '15%',
        width: '60px',
        height: '60px',
        background: 'linear-gradient(135deg, rgba(118, 75, 162, 0.1), rgba(102, 126, 234, 0.1))',
        borderRadius: '50%',
        animation: 'float 8s ease-in-out infinite reverse',
        zIndex: 0
      }} />
      <div style={{
        position: 'absolute',
        bottom: '20%',
        left: '20%',
        width: '40px',
        height: '40px',
        background: 'linear-gradient(135deg, rgba(240, 147, 251, 0.15), rgba(245, 87, 108, 0.1))',
        borderRadius: '50%',
        animation: 'float 10s ease-in-out infinite',
        zIndex: 0
      }} />
      <div className="card" style={{ 
        maxWidth: '600px', 
        width: '100%',
        position: 'relative',
        overflow: 'hidden',
        zIndex: 10
      }}>
        {/* Decorative elements */}
        <div style={{
          position: 'absolute',
          top: '-60px',
          right: '-60px',
          width: '120px',
          height: '120px',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          borderRadius: '50%',
          opacity: 0.08,
          animation: 'float 12s ease-in-out infinite'
        }} />
        <div style={{
          position: 'absolute',
          bottom: '-40px',
          left: '-40px',
          width: '80px',
          height: '80px',
          background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          borderRadius: '50%',
          opacity: 0.08,
          animation: 'float 15s ease-in-out infinite reverse'
        }} />
        <div style={{
          position: 'absolute',
          top: '20%',
          left: '-20px',
          width: '40px',
          height: '40px',
          background: 'linear-gradient(135deg, #667eea 0%, #f093fb 100%)',
          borderRadius: '50%',
          opacity: 0.06,
          animation: 'float 18s ease-in-out infinite'
        }} />
        
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <h1 style={{ 
              fontSize: '32px',
              fontWeight: '800',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              marginBottom: '8px'
            }}>
              OralVis
            </h1>
            <p style={{ 
              color: '#6b7280', 
              fontSize: '16px',
              fontWeight: '500',
              margin: '0 0 30px 0'
            }}>
              AI-Powered Oral Health Analysis
            </p>
            <h2 style={{ 
              fontSize: '24px',
              fontWeight: '600',
              color: '#374151',
              margin: 0
            }}>
              Welcome Back
            </h2>
          </div>
          

          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                name="email"
                className={`form-control ${errors.email ? 'input-error' : ''}`}
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => {
                  handleChange(e);
                  if (errors.email) {
                    setErrors(prev => ({ ...prev, email: undefined }));
                  }
                }}
                required
              />
              {errors.email && <div className="form-error">{errors.email}</div>}
            </div>
            
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                className={`form-control ${errors.password ? 'input-error' : ''}`}
                placeholder="Enter your password"
                value={formData.password}
                onChange={(e) => {
                  handleChange(e);
                  if (errors.password) {
                    setErrors(prev => ({ ...prev, password: undefined }));
                  }
                }}
                required
              />
              {errors.password && <div className="form-error">{errors.password}</div>}
            </div>
            
            {errors.general && (
              <div className="form-error" style={{ textAlign: 'center', marginBottom: '1rem' }}>
                {errors.general}
              </div>
            )}
            
            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ 
                width: '100%', 
                padding: '16px',
                fontSize: '16px',
                marginTop: '10px'
              }}
              disabled={loading}
            >
              {loading ? (
                <LoadingSpinner size="small" />
              ) : (
                'Sign In'
              )}
            </button>
          </form>
          
          <div style={{ 
            textAlign: 'center', 
            marginTop: '30px',
            padding: '20px 0',
            borderTop: '1px solid rgba(0,0,0,0.1)'
          }}>
            <p style={{ 
              color: '#6b7280', 
              fontSize: '14px',
              margin: 0
            }}>
              Don't have an account?{' '}
              <Link 
                to="/register" 
                style={{
                  color: '#667eea',
                  textDecoration: 'none',
                  fontWeight: '600'
                }}
              >
                Create Account
              </Link>
            </p>
          </div>
          
          {/* Demo credentials */}
          <div style={{
            background: 'rgba(102, 126, 234, 0.1)',
            padding: '15px',
            borderRadius: '12px',
            marginTop: '20px'
          }}>
            <h4 style={{
              fontSize: '14px',
              fontWeight: '600',
              color: '#667eea',
              margin: '0 0 10px 0',
              textAlign: 'center'
            }}>
              Demo Credentials
            </h4>
            <div style={{ fontSize: '12px', color: '#4b5563' }}>
              <p style={{ margin: '5px 0' }}><strong>Patient:</strong> patient@demo.com / demo123</p>
              <p style={{ margin: '5px 0' }}><strong>Admin:</strong> admin@demo.com / demo123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;