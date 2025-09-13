const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { body, validationResult } = require('express-validator');
const Submission = require('../models/Submission');
const mockDb = require('../mockDb');
const dbConfig = require('../config/dbConfig');
const router = express.Router();
const { auth, patientAuth, adminAuth } = require('../middleware/auth');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'teeth-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Accept only image files
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 10 // Maximum 10 files
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|bmp|tiff|dcm/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype) || file.mimetype === 'application/dicom';
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, BMP, TIFF) and DICOM files are allowed!'));
    }
  }
});

// Multer error handling middleware
const handleMulterError = (err, req, res, next) => {
  console.log('Multer error occurred:', err);
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum size is 50MB per file.'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files. Maximum is 10 files.'
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected file field.'
      });
    }
  }
  if (err.message.includes('Only image files')) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  next(err);
};

// @route   POST /api/submissions/upload
// @desc    Upload a new submission with multiple files
// @access  Private (Patient)
router.post('/upload', auth, patientAuth, upload.array('files', 10), handleMulterError, async (req, res) => {
  try {
    console.log('Upload route hit - User:', req.user);
    console.log('Files received:', req.files ? req.files.length : 0);
    console.log('Body received:', req.body);
    
    // Check if files were uploaded
    if (!req.files || req.files.length === 0) {
      console.log('No files uploaded');
      return res.status(400).json({
        success: false,
        message: 'Please upload at least one file'
      });
    }

    // Parse patient information
    let patientInfo;
    try {
      patientInfo = JSON.parse(req.body.patientInfo || '{}');
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: 'Invalid patient information format'
      });
    }

    const { age, gender, symptoms, medicalHistory } = patientInfo;

    // Validate required fields
    if (!age || !gender) {
      // Delete uploaded files if validation fails
      req.files.forEach(file => {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
      return res.status(400).json({
        success: false,
        message: 'Age and gender are required'
      });
    }

    // Process uploaded files
    const images = req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      mimetype: file.mimetype,
      size: file.size
    }));

    // Create new submission
    let submission;
    
    if (dbConfig.getMockDbStatus()) {
      // Use mock database
      const submissionData = {
        id: Date.now().toString(),
        patient: req.user.id,
        patientName: req.user.name,
        patientId: req.user.patientId || req.user.id,
        email: req.user.email,
        patientInfo: {
          age: parseInt(age),
          gender,
          symptoms: symptoms || '',
          medicalHistory: medicalHistory || ''
        },
        images: images,
        status: 'uploaded',
        submissionDate: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      submission = await mockDb.createSubmission(submissionData);
    } else {
      // Use MongoDB
      submission = new Submission({
        patient: req.user.id,
        patientName: req.user.name,
        patientId: req.user.patientId || req.user.id,
        email: req.user.email,
        patientInfo: {
          age: parseInt(age),
          gender,
          symptoms: symptoms || '',
          medicalHistory: medicalHistory || ''
        },
        images: images,
        status: 'uploaded',
        submissionDate: new Date()
      });
      
      await submission.save();
    }

    // Emit real-time event to admin dashboard and patient
    const io = req.app.get('io');
    if (io) {
      // Notify all admins about new submission
      io.to('admin').emit('newSubmission', {
        id: submission._id,
        patientName: submission.patientName,
        patientId: submission.patientId,
        email: submission.email,
        status: submission.status,
        submissionDate: submission.submissionDate,
        imageCount: images.length
      });
      
      // Notify the patient about successful upload
      io.to(`user_${req.user.id}`).emit('submissionCreated', {
        id: submission._id,
        status: submission.status,
        submissionDate: submission.submissionDate,
        message: 'Your submission has been uploaded successfully'
      });
      
      // Broadcast to admin dashboard room for real-time updates
      io.to('admin_dashboard').emit('dashboardUpdate', {
        type: 'new_submission',
        data: {
          totalSubmissions: 1, // increment
          pendingReviews: 1 // increment
        }
      });
    }

    res.status(201).json({
      success: true,
      message: 'Files uploaded successfully',
      submissionId: submission._id,
      submission: {
        id: submission._id,
        patientName: submission.patientName,
        patientId: submission.patientId,
        email: submission.email,
        patientInfo: submission.patientInfo,
        status: submission.status,
        submissionDate: submission.submissionDate,
        imageCount: images.length
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    
    // Delete uploaded files if database save fails
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        try {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        } catch (unlinkError) {
          console.error('Error deleting file:', unlinkError);
        }
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Server error during upload',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/submissions/my-submissions
// @desc    Get current patient's submissions
// @access  Private (Patient)
router.get('/my-submissions', auth, patientAuth, async (req, res) => {
  try {
    const submissions = await Submission.find({ patient: req.user.id })
      .sort({ submissionDate: -1 })
      .select('-annotations'); // Exclude annotations for performance

    res.json({
      success: true,
      count: submissions.length,
      submissions: submissions.map(sub => ({
        id: sub._id,
        patientName: sub.patientName,
        patientId: sub.patientId,
        status: sub.status,
        submissionDate: sub.submissionDate,
        reportUrl: sub.reportUrl,
        notes: sub.notes
      }))
    });
  } catch (error) {
    console.error('Get submissions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching submissions'
    });
  }
});

// @route   GET /api/submissions/:id
// @desc    Get a specific submission
// @access  Private (Patient - own submissions only)
router.get('/:id', auth, patientAuth, async (req, res) => {
  try {
    const submission = await Submission.findOne({
      _id: req.params.id,
      patient: req.user.id
    });

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    res.json({
      success: true,
      submission: {
        id: submission._id,
        patientName: submission.patientName,
        patientId: submission.patientId,
        email: submission.email,
        phone: submission.phone,
        notes: submission.notes,
        status: submission.status,
        submissionDate: submission.submissionDate,
        reportUrl: submission.reportUrl,
        aiInsights: submission.aiInsights,
        treatmentRecommendations: submission.treatmentRecommendations,
        annotatedAt: submission.annotatedAt,
        reportGeneratedAt: submission.reportGeneratedAt
      }
    });
  } catch (error) {
    console.error('Get submission error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching submission'
    });
  }
});

// @route   GET /api/submissions/download/:id
// @desc    Download report PDF
// @access  Private (Patient - own submissions only)
router.get('/download/:id', auth, patientAuth, async (req, res) => {
  try {
    const submission = await Submission.findOne({
      _id: req.params.id,
      patient: req.user.id
    });

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    if (!submission.reportUrl) {
      return res.status(404).json({
        success: false,
        message: 'Report not yet generated'
      });
    }

    const reportPath = path.join(__dirname, '../', submission.reportUrl);
    
    if (!fs.existsSync(reportPath)) {
      return res.status(404).json({
        success: false,
        message: 'Report file not found'
      });
    }

    res.download(reportPath, `dental-report-${submission.patientId}-${submission._id}.pdf`);
  } catch (error) {
    console.error('Download report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error downloading report'
    });
  }
});

// Get user statistics
router.get('/stats', auth, patientAuth, async (req, res) => {
  try {
    const totalSubmissions = await Submission.countDocuments({ patient: req.user.id });
    const pendingReviews = await Submission.countDocuments({ 
      patient: req.user.id, 
      status: 'Under Review' 
    });
    const completedAnalyses = await Submission.countDocuments({ 
      patient: req.user.id, 
      status: 'Completed' 
    });
    
    // Get last upload date
    const lastSubmission = await Submission.findOne({ patient: req.user.id })
      .sort({ createdAt: -1 })
      .select('createdAt');
    
    const stats = {
      totalSubmissions,
      pendingReviews,
      completedAnalyses,
      lastUpload: lastSubmission ? lastSubmission.createdAt : null
    };
    
    res.json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get user submissions
router.get('/', auth, patientAuth, async (req, res) => {
  try {
    const submissions = await Submission.find({ patient: req.user.id })
      .sort({ createdAt: -1 })
      .select('patientInfo images status createdAt');
    
    const formattedSubmissions = submissions.map(submission => ({
      id: submission._id,
      date: submission.createdAt,
      status: submission.status || 'Uploaded',
      type: 'Dental Analysis',
      doctor: 'Dr. Smith', // Mock doctor assignment
      patientInfo: submission.patientInfo,
      imageCount: submission.images ? submission.images.length : 0
    }));
    
    res.json(formattedSubmissions);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;