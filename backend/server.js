const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Mock database setup
const mockDb = require('./mockDb');
const dbConfig = require('./config/dbConfig');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// MongoDB Connection with fallback to mock database
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/oralvis', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 5000
})
.then(() => {
  console.log('MongoDB connected successfully');
  dbConfig.setMockDbStatus(false);
})
.catch(err => {
  console.error('MongoDB connection error:', err);
  console.log('Falling back to mock database');
  dbConfig.setMockDbStatus(true);
  console.log('Mock database initialized and ready');
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/patient', require('./routes/patient'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ message: 'OralVis Backend is running!', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!', error: err.message });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Create demo users
const createDemoUsers = async () => {
  try {
    if (dbConfig.getMockDbStatus()) {
      console.log('Using mock database - demo users are pre-loaded');
      console.log('Demo patient account: patient@demo.com / demo123');
      console.log('Demo admin account: admin@demo.com / demo123');
      return;
    }
    
    const User = require('./models/User');
    const bcrypt = require('bcryptjs');
    
    // Check if demo users already exist
    const existingPatient = await User.findOne({ email: 'patient@demo.com' });
    const existingAdmin = await User.findOne({ email: 'admin@demo.com' });
    
    if (!existingPatient) {
      const hashedPassword = await bcrypt.hash('demo123', 12);
      const demoPatient = new User({
        name: 'Demo Patient',
        email: 'patient@demo.com',
        password: hashedPassword,
        role: 'patient',
        phone: '+1234567890'
      });
      await demoPatient.save();
      console.log('Demo patient account created: patient@demo.com / demo123');
    }
    
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('demo123', 12);
      const demoAdmin = new User({
        name: 'Demo Admin',
        email: 'admin@demo.com',
        password: hashedPassword,
        role: 'admin',
        phone: '+1234567891'
      });
      await demoAdmin.save();
      console.log('Demo admin account created: admin@demo.com / demo123');
    }
  } catch (error) {
    console.log('Demo users already exist or error creating them:', error.message);
  }
};



// Socket.IO authentication middleware
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication error'));
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    socket.userId = decoded.userId;
    socket.userRole = decoded.role;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.userId} (${socket.userRole})`);
  
  // Join user to their role-based room
  socket.join(socket.userRole);
  socket.join(`user_${socket.userId}`);
  
  // Handle real-time events
  socket.on('join_admin_room', () => {
    if (socket.userRole === 'admin') {
      socket.join('admin_dashboard');
      console.log(`Admin ${socket.userId} joined admin dashboard room`);
    }
  });
  
  socket.on('join_patient_room', () => {
    if (socket.userRole === 'patient') {
      socket.join('patient_dashboard');
      console.log(`Patient ${socket.userId} joined patient dashboard room`);
    }
  });
  
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.userId}`);
  });
});

// Helper function to emit notifications
const emitNotification = (io, userId, notification) => {
  io.to(`user_${userId}`).emit('newNotification', {
    id: Date.now().toString(),
    title: notification.title,
    message: notification.message,
    type: notification.type || 'info',
    read: false,
    createdAt: new Date().toISOString()
  });
};

// Helper function to emit notification updates
const emitNotificationUpdate = (io, userId, notification) => {
  io.to(`user_${userId}`).emit('notificationUpdate', notification);
};

// Make helper functions available globally
global.emitNotification = emitNotification;
global.emitNotificationUpdate = emitNotificationUpdate;

// Make io available to routes
app.set('io', io);

server.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  console.log('Socket.IO server initialized');
  // Create demo users after server starts and DB connection is established
  setTimeout(createDemoUsers, 8000);
});