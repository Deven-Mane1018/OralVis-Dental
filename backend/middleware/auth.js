const jwt = require('jsonwebtoken');
const User = require('../models/User');
const mockDb = require('../mockDb');
const dbConfig = require('../config/dbConfig');

// Authentication middleware
const auth = async (req, res, next) => {
  try {
    // Get token from header
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided, authorization denied'
      });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      console.log('JWT verification error:', error.message);
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }
    
    // Get user from token
    let user;
    
    if (dbConfig.getMockDbStatus()) {
      // Use mock database
      user = mockDb.findUser({ _id: decoded.userId });
      if (user) {
        // Remove password from user object
        const { password, ...userWithoutPassword } = user;
        user = userWithoutPassword;
      }
    } else {
      // Use MongoDB only if connected
      try {
        user = await User.findById(decoded.userId).select('-password');
      } catch (mongoError) {
        console.log('MongoDB operation failed, falling back to mock DB');
        user = mockDb.findUser({ _id: decoded.userId });
        if (user) {
          const { password, ...userWithoutPassword } = user;
          user = userWithoutPassword;
        }
      }
    }
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Token is not valid'
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    req.user = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      patientId: user.patientId
    };
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Server error in authentication'
    });
  }
};

// Admin authorization middleware
const adminAuth = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.'
    });
  }
};

// Patient authorization middleware
const patientAuth = (req, res, next) => {
  if (req.user && req.user.role === 'patient') {
    next();
  } else {
    res.status(403).json({
      success: false,
      message: 'Access denied. Patient privileges required.'
    });
  }
};

module.exports = { auth, adminAuth, patientAuth };