const express = require('express');
const router = express.Router();
const { auth, patientAuth } = require('../middleware/auth');
const Submission = require('../models/Submission');
const mockDb = require('../mockDb');
const dbConfig = require('../config/dbConfig');
const path = require('path');
const fs = require('fs');

// Get patient statistics
router.get('/stats', auth, patientAuth, async (req, res) => {
  try {
    let stats;
    
    if (dbConfig.getMockDbStatus()) {
      // Use mock database
      const submissions = mockDb.findSubmissions({ patientId: req.user.id });
      const totalSubmissions = submissions.length;
      const pendingReviews = submissions.filter(sub => sub.status === 'Under Review').length;
      const completedAnalyses = submissions.filter(sub => sub.status === 'Completed').length;
      const lastSubmission = submissions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
      
      stats = {
        totalSubmissions,
        pendingReviews,
        completedAnalyses,
        lastUpload: lastSubmission ? lastSubmission.createdAt : null
      };
    } else {
      // Use MongoDB
      const totalSubmissions = await Submission.countDocuments({ patient: req.user.id });
      const pendingReviews = await Submission.countDocuments({ 
        patient: req.user.id, 
        status: 'Under Review' 
      });
      const completedAnalyses = await Submission.countDocuments({ 
        patient: req.user.id, 
        status: 'Completed' 
      });
      
      const lastSubmission = await Submission.findOne({ patient: req.user.id })
        .sort({ createdAt: -1 })
        .select('createdAt');
      
      stats = {
        totalSubmissions,
        pendingReviews,
        completedAnalyses,
        lastUpload: lastSubmission ? lastSubmission.createdAt : null
      };
    }
    
    res.json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get patient submissions
router.get('/submissions', auth, patientAuth, async (req, res) => {
  try {
    let submissions;
    
    if (dbConfig.getMockDbStatus()) {
      // Use mock database
      submissions = mockDb.findSubmissions({ patientId: req.user.id });
    } else {
      // Use MongoDB
      submissions = await Submission.find({ patient: req.user.id })
        .sort({ createdAt: -1 })
        .select('patientInfo images status createdAt updatedAt annotatedAt reportGeneratedAt');
    }
    
    const formattedSubmissions = submissions.map(submission => ({
      id: submission._id,
      date: submission.createdAt,
      status: submission.status || 'uploaded',
      type: 'Dental Analysis',
      doctor: 'Dr. Smith', // Mock doctor assignment
      patientInfo: submission.patientInfo,
      imageCount: submission.images ? submission.images.length : 0,
      updatedAt: submission.updatedAt,
      annotatedAt: submission.annotatedAt,
      reportGeneratedAt: submission.reportGeneratedAt
    }));
    
    // Emit real-time event to notify patient dashboard is active
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${req.user.id}`).emit('dashboardActive', {
        userId: req.user.id,
        timestamp: new Date().toISOString()
      });
    }
    
    res.json(formattedSubmissions);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get submission details
router.get('/submissions/:id', auth, patientAuth, async (req, res) => {
  try {
    const submission = await Submission.findOne({ 
      _id: req.params.id, 
      patient: req.user.id 
    });
    
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found' });
    }
    
    const formattedSubmission = {
      id: submission._id,
      date: submission.createdAt,
      status: submission.status || 'Uploaded',
      type: 'Dental Analysis',
      doctor: 'Dr. Smith',
      patientInfo: submission.patientInfo,
      images: submission.images,
      imageCount: submission.images ? submission.images.length : 0
    };
    
    res.json(formattedSubmission);
  } catch (error) {
    console.error('Error fetching submission details:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Download report (mock implementation)
router.get('/submissions/:id/report', auth, patientAuth, async (req, res) => {
  try {
    const submission = await Submission.findOne({ 
      _id: req.params.id, 
      patient: req.user.id 
    });
    
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found' });
    }
    
    if (submission.status !== 'Completed') {
      return res.status(400).json({ success: false, message: 'Report not ready yet' });
    }
    
    // Mock PDF report generation
    const reportContent = `
      DENTAL ANALYSIS REPORT
      ======================
      
      Patient: ${submission.patientInfo.name}
      Date: ${new Date(submission.createdAt).toLocaleDateString()}
      Age: ${submission.patientInfo.age}
      Gender: ${submission.patientInfo.gender}
      
      Symptoms: ${submission.patientInfo.symptoms}
      
      Analysis Results:
      - Images analyzed: ${submission.images ? submission.images.length : 0}
      - Status: ${submission.status}
      - Recommendations: Regular dental checkup recommended
      
      Generated on: ${new Date().toLocaleDateString()}
    `;
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=report-${req.params.id}.pdf`);
    res.send(Buffer.from(reportContent, 'utf8'));
  } catch (error) {
    console.error('Error downloading report:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;