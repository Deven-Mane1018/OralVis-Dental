const express = require('express');
const path = require('path');
const fs = require('fs');
const PDFDocument = require('pdfkit');
const { createCanvas, loadImage } = require('canvas');
const { body, validationResult } = require('express-validator');
const Submission = require('../models/Submission');
const User = require('../models/User');
const { auth, adminAuth } = require('../middleware/auth');
const mockDb = require('../mockDb');
const dbConfig = require('../config/dbConfig');

const router = express.Router();

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin)
router.get('/dashboard', auth, adminAuth, async (req, res) => {
  try {
    // Try MongoDB first, fallback to mock database
    let totalPatients, pendingSubmissions, reportsGenerated, totalSubmissions, recentSubmissions;
    
    try {
      totalPatients = await User.countDocuments({ role: 'patient' });
      pendingSubmissions = await Submission.countDocuments({ status: 'uploaded' });
      reportsGenerated = await Submission.countDocuments({ status: 'reported' });
      totalSubmissions = await Submission.countDocuments();

      // Get recent submissions for quick access
      recentSubmissions = await Submission.find()
        .populate('patient', 'name email')
        .sort({ submissionDate: -1 })
        .limit(5)
        .select('patientName patientId status submissionDate');
    } catch (mongoError) {
      console.log('MongoDB operation failed, falling back to mock DB');
      
      // Use mock database
      const data = mockDb.readData();
      const users = data.users || [];
      const submissions = data.submissions || [];
      
      totalPatients = users.filter(user => user.role === 'patient').length;
      pendingSubmissions = submissions.filter(sub => sub.status === 'uploaded').length;
      reportsGenerated = submissions.filter(sub => sub.status === 'reported').length;
      totalSubmissions = submissions.length;
      
      // Get recent submissions (mock data)
      recentSubmissions = submissions
        .sort((a, b) => new Date(b.submissionDate || b.createdAt) - new Date(a.submissionDate || a.createdAt))
        .slice(0, 5);
    }

    res.json({
      success: true,
      statistics: {
        totalPatients,
        pendingSubmissions,
        reportsGenerated,
        totalSubmissions
      },
      recentSubmissions: recentSubmissions.map(sub => ({
        id: sub._id,
        patientName: sub.patientName || 'Demo Patient',
        patientId: sub.patientId || sub._id,
        status: sub.status || 'uploaded',
        submissionDate: sub.submissionDate || sub.createdAt
      }))
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching dashboard data'
    });
  }
});

// @route   GET /api/admin/submissions
// @desc    Get all submissions for admin
// @access  Private (Admin)
router.get('/submissions', auth, adminAuth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;
    let submissions, total;

    if (dbConfig.getMockDbStatus()) {
      // Use mock database
      const data = mockDb.readData();
      let allSubmissions = data.submissions || [];

      // Filter by status if provided
      if (status && ['uploaded', 'annotated', 'reported'].includes(status)) {
        allSubmissions = allSubmissions.filter(sub => sub.status === status);
      }

      // Search by patient name or ID
      if (search) {
        const searchLower = search.toLowerCase();
        allSubmissions = allSubmissions.filter(sub => 
          (sub.patientName && sub.patientName.toLowerCase().includes(searchLower)) ||
          (sub.patientId && sub.patientId.toLowerCase().includes(searchLower))
        );
      }

      // Sort by submission date (newest first)
      allSubmissions.sort((a, b) => {
        const dateA = new Date(a.submissionDate || a.createdAt);
        const dateB = new Date(b.submissionDate || b.createdAt);
        return dateB - dateA;
      });

      total = allSubmissions.length;
      const startIndex = (page - 1) * limit;
      submissions = allSubmissions.slice(startIndex, startIndex + parseInt(limit));

      // Format submissions for response
      submissions = submissions.map(sub => ({
        _id: sub._id || sub.id,
        id: sub._id || sub.id,
        patientName: sub.patientName,
        patientId: sub.patientId,
        patientInfo: {
          name: sub.patientName,
          age: sub.patientInfo?.age || 'N/A',
          gender: sub.patientInfo?.gender || 'N/A'
        },
        email: sub.email,
        phone: sub.phone,
        status: sub.status,
        images: sub.images || [],
        imageCount: (sub.images && sub.images.length) || 0,
        submissionDate: sub.submissionDate || sub.createdAt,
        createdAt: sub.submissionDate || sub.createdAt,
        annotatedBy: sub.annotatedBy?.name,
        annotatedAt: sub.annotatedAt,
        reportGeneratedAt: sub.reportGeneratedAt,
        notes: sub.notes
      }));
    } else {
      // Use MongoDB
      const query = {};

      // Filter by status if provided
      if (status && ['uploaded', 'annotated', 'reported'].includes(status)) {
        query.status = status;
      }

      // Search by patient name or ID
      if (search) {
        query.$or = [
          { patientName: { $regex: search, $options: 'i' } },
          { patientId: { $regex: search, $options: 'i' } }
        ];
      }

      const mongoSubmissions = await Submission.find(query)
        .populate('patient', 'name email')
        .populate('annotatedBy', 'name')
        .sort({ submissionDate: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .select('-annotations'); // Exclude annotations for performance

      total = await Submission.countDocuments(query);

      submissions = mongoSubmissions.map(sub => ({
        _id: sub._id,
        id: sub._id,
        patientName: sub.patientName,
        patientId: sub.patientId,
        patientInfo: {
          name: sub.patientName,
          age: sub.patientInfo?.age || 'N/A',
          gender: sub.patientInfo?.gender || 'N/A'
        },
        email: sub.email,
        phone: sub.phone,
        status: sub.status,
        images: sub.images || [],
        imageCount: (sub.images && sub.images.length) || 0,
        submissionDate: sub.submissionDate,
        createdAt: sub.submissionDate,
        annotatedBy: sub.annotatedBy?.name,
        annotatedAt: sub.annotatedAt,
        reportGeneratedAt: sub.reportGeneratedAt,
        notes: sub.notes
      }));
    }

    res.json({
      success: true,
      submissions,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Get submissions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching submissions'
    });
  }
});

// @route   GET /api/admin/submissions/:id/annotate
// @desc    Get a specific submission for annotation
// @access  Private (Admin)
router.get('/submissions/:id/annotate', auth, adminAuth, async (req, res) => {
  try {
    let submission;
    
    if (dbConfig.useDatabase) {
      submission = await Submission.findById(req.params.id)
        .populate('patient', 'name email')
        .populate('annotatedBy', 'name');
    } else {
      submission = mockDb.findSubmissionById(req.params.id);
    }

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    res.json({
      success: true,
      submission: {
        _id: submission._id,
        patientName: submission.patientName,
        patientId: submission.patientId,
        patientInfo: submission.patientInfo,
        email: submission.email,
        phone: submission.phone,
        symptoms: submission.symptoms,
        pastHistory: submission.pastHistory,
        notes: submission.notes,
        status: submission.status,
        submissionDate: submission.submissionDate,
        images: submission.images,
        originalImage: submission.originalImage,
        annotatedImage: submission.annotatedImage,
        annotations: submission.annotations || [],
        aiInsights: submission.aiInsights,
        treatmentRecommendations: submission.treatmentRecommendations,
        annotatedBy: submission.annotatedBy?.name,
        annotatedAt: submission.annotatedAt,
        reportGeneratedAt: submission.reportGeneratedAt,
        createdAt: submission.createdAt,
        updatedAt: submission.updatedAt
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

// @route   PUT /api/admin/submissions/:id/annotate
// @desc    Save annotation for a submission
// @access  Private (Admin)
router.put('/submissions/:id/annotate', auth, adminAuth, [
  body('annotations').exists().withMessage('Annotations data is required'),
  body('annotatedImageData').exists().withMessage('Annotated image data is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { annotations, annotatedImageData, aiInsights, treatmentRecommendations } = req.body;

    let submission;
    if (dbConfig.useDatabase) {
      submission = await Submission.findById(req.params.id);
    } else {
      submission = mockDb.findSubmissionById(req.params.id);
    }
    
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    // Save annotated image
    const annotatedImageBuffer = Buffer.from(annotatedImageData.split(',')[1], 'base64');
    const annotatedImageFilename = `annotated-${Date.now()}-${submission._id}.png`;
    const annotatedImagePath = path.join(__dirname, '../uploads', annotatedImageFilename);
    
    // Save the image file
    const fs = require('fs');
    fs.writeFileSync(annotatedImagePath, annotatedImageBuffer);

    // Prepare update data
    const updateData = {
      annotations: annotations,
      annotatedImage: {
        filename: annotatedImageFilename,
        path: annotatedImagePath
      },
      aiInsights: aiInsights || {
        stains: { status: 'Normal', description: 'No significant staining observed' },
        attrition: { status: 'Normal', description: 'Normal wear patterns' },
        crowns: { status: 'Normal', description: 'No crown issues detected' },
        inflammedGums: { detected: false, description: 'Gums appear healthy' },
        malaligned: { detected: false, description: 'Teeth alignment appears normal' },
        recedingGums: { detected: false, description: 'No gum recession observed' }
      },
      treatmentRecommendations: treatmentRecommendations || [],
      status: 'annotated',
      annotatedBy: req.user.id,
      annotatedAt: new Date()
    };

    // Update submission
    if (dbConfig.useDatabase) {
      Object.assign(submission, updateData);
      await submission.save();
    } else {
      submission = mockDb.updateSubmission(req.params.id, updateData);
    }

    // Emit real-time events to patient and admin dashboards
    const io = req.app.get('io');
    if (io) {
      // Notify the patient about annotation completion
      io.to(`user_${submission.patient}`).emit('submissionUpdated', {
        id: submission._id,
        status: submission.status,
        annotatedAt: submission.annotatedAt,
        message: 'Your submission has been reviewed and annotated'
      });
      
      // Notify all admins about the annotation completion
      io.to('admin').emit('submissionAnnotated', {
        id: submission._id,
        patientName: submission.patientName,
        status: submission.status,
        annotatedBy: req.user.name,
        annotatedAt: submission.annotatedAt
      });
      
      // Update admin dashboard stats
      io.to('admin_dashboard').emit('dashboardUpdate', {
        type: 'submission_annotated',
        data: {
          pendingReviews: -1, // decrement
          completedAnalyses: 1 // increment
        }
      });
    }

    res.json({
      success: true,
      message: 'Annotation saved successfully',
      submission: {
        id: submission._id,
        status: submission.status,
        annotatedAt: submission.annotatedAt
      }
    });
  } catch (error) {
    console.error('Annotation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error saving annotation'
    });
  }
});

// @route   POST /api/admin/submissions/:id/generate-report
// @desc    Generate PDF report for a submission
// @access  Private (Admin)
router.post('/submissions/:id/generate-report', auth, adminAuth, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    if (submission.status !== 'annotated') {
      return res.status(400).json({
        success: false,
        message: 'Submission must be annotated before generating report'
      });
    }

    // Create PDF with custom styling to match the attached image
    const doc = new PDFDocument({ margin: 30, size: 'A4' });
    const reportFilename = `report-${submission.patientId}-${Date.now()}.pdf`;
    const reportPath = path.join(__dirname, '../uploads', reportFilename);
    
    doc.pipe(fs.createWriteStream(reportPath));

    // Purple header background
    doc.rect(0, 0, doc.page.width, 80).fill('#8B5CF6');
    
    // Header text
    doc.fillColor('white')
       .fontSize(24)
       .font('Helvetica-Bold')
       .text('Oral Health Screening', 50, 25, { align: 'center' });
    doc.fontSize(18)
       .text('Report', 50, 50, { align: 'center' });

    // Reset position and color
    doc.fillColor('black').fontSize(12);
    let yPosition = 110;

    // Patient Information Header
    doc.fontSize(12)
       .text(`Name: ${submission.patientName || 'John'}`, 50, yPosition)
       .text(`Phone: ${submission.phone || '9786111111'}`, 250, yPosition)
       .text(`Date: ${new Date(submission.submissionDate).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' }) || '09.09.25'}`, 450, yPosition);
    
    yPosition += 40;

    // Screening Report Section
    doc.fontSize(14).font('Helvetica-Bold').text('SCREENING REPORT:', 50, yPosition);
    yPosition += 30;

    // Create a container for the three dental images
    const imageWidth = 150;
    const imageHeight = 120;
    const imageSpacing = 20;
    const startX = 50;
    
    // Draw image containers with labels
    const imageLabels = ['Upper Teeth', 'Front Teeth', 'Lower Teeth'];
    const imagePaths = [];
    
    // Get images from submission
    if (submission.images && submission.images.length > 0) {
      submission.images.forEach((img, index) => {
        if (index < 3) {
          const imgPath = path.join(__dirname, '../uploads', img.filename);
          if (fs.existsSync(imgPath)) {
            imagePaths.push(imgPath);
          }
        }
      });
    }
    
    // If we have annotated image, use it for the middle position
    if (submission.annotatedImage && fs.existsSync(submission.annotatedImage.path)) {
      if (imagePaths.length >= 2) {
        imagePaths[1] = submission.annotatedImage.path;
      } else {
        imagePaths.push(submission.annotatedImage.path);
      }
    }

    // Draw the three image sections
    for (let i = 0; i < 3; i++) {
      const xPos = startX + (i * (imageWidth + imageSpacing));
      
      // Draw image container
      doc.rect(xPos, yPosition, imageWidth, imageHeight).stroke();
      
      // Add image if available
      if (imagePaths[i]) {
        try {
          doc.image(imagePaths[i], xPos + 5, yPosition + 5, { 
            width: imageWidth - 10, 
            height: imageHeight - 25,
            fit: [imageWidth - 10, imageHeight - 25]
          });
        } catch (error) {
          console.log('Error adding image:', error);
          doc.fontSize(10).text('Image not available', xPos + 10, yPosition + 50);
        }
      } else {
        doc.fontSize(10).text('Image not available', xPos + 10, yPosition + 50);
      }
      
      // Add label button
      const labelY = yPosition + imageHeight - 20;
      const labelColors = ['#DC2626', '#F59E0B', '#DC2626']; // Red, Orange, Red
      doc.rect(xPos + 20, labelY, imageWidth - 40, 15).fill(labelColors[i]);
      doc.fillColor('white').fontSize(10).font('Helvetica-Bold')
         .text(imageLabels[i], xPos + 20, labelY + 3, { width: imageWidth - 40, align: 'center' });
    }
    
    yPosition += imageHeight + 40;
    
    // Legend section
    doc.fillColor('black').fontSize(10).font('Helvetica');
    const legendY = yPosition;
    const legendItems = [
      { color: '#8B4513', label: 'Inflamed / Red gums' },
      { color: '#FFD700', label: 'Malaligned' },
      { color: '#8B4513', label: 'Receded gums' },
      { color: '#FF0000', label: 'Stains' },
      { color: '#00FFFF', label: 'Attrition' },
      { color: '#FF69B4', label: 'Crowns' }
    ];
    
    // Draw legend in two columns
    for (let i = 0; i < legendItems.length; i++) {
      const col = Math.floor(i / 3);
      const row = i % 3;
      const x = 50 + (col * 250);
      const y = legendY + (row * 20);
      
      drawLegendBox(doc, x, y, legendItems[i].color, legendItems[i].label);
    }
    
    yPosition += 80;
    
    // Treatment Recommendations Section
    doc.fontSize(14).font('Helvetica-Bold').fillColor('black')
       .text('TREATMENT RECOMMENDATIONS:', 50, yPosition);
    yPosition += 25;
    
    // Treatment recommendations with colored indicators
    const treatments = [
      { color: '#8B4513', condition: 'Inflamed or Red gums', treatment: 'Scaling' },
      { color: '#FFD700', condition: 'Malaligned', treatment: 'Braces or Clear Aligner' },
      { color: '#8B4513', condition: 'Receded gums', treatment: 'Gum Surgery' },
      { color: '#FF0000', condition: 'Stains', treatment: 'Teeth cleaning and polishing' },
      { color: '#00FFFF', condition: 'Attrition', treatment: 'Filling Night Guard' },
      { color: '#FF69B4', condition: 'Crowns', treatment: 'If the crown is loose or broken, better get it checked. Teeth coloured caps are the best ones.' }
    ];
    
    doc.fontSize(10).font('Helvetica');
    treatments.forEach((item, index) => {
      const itemY = yPosition + (index * 20);
      
      // Draw colored indicator
      doc.rect(50, itemY, 12, 12).fill(item.color).stroke('#000000');
      
      // Add condition and treatment text
      doc.fillColor('black')
         .text(`${item.condition}`, 70, itemY + 2)
         .text(':', 180, itemY + 2)
         .text(item.treatment, 190, itemY + 2, { width: 350 });
    });
    
    // Add some spacing at the bottom
    yPosition += treatments.length * 20 + 40;
    
    // Footer (if there's space)
    if (yPosition < doc.page.height - 100) {
      doc.fontSize(8).fillColor('#666666')
         .text('This report was generated by OralVerse AI system. Please consult with a dental professional for proper diagnosis and treatment.', 
               50, doc.page.height - 50, { align: 'center', width: doc.page.width - 100 });
    }

    doc.end();

    // Wait for PDF to be written
    await new Promise((resolve) => {
      doc.on('end', resolve);
    });

    // Update submission
    submission.reportUrl = `uploads/${reportFilename}`;
    submission.status = 'reported';
    submission.reportGeneratedAt = new Date();
    await submission.save();

    res.json({
      success: true,
      message: 'Report generated successfully',
      reportUrl: `/api/admin/download-report/${submission._id}`
    });
  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error generating report'
    });
  }
});

// Helper function to draw colored legend boxes
function drawLegendBox(doc, x, y, color, label) {
  doc.rect(x, y, 12, 12).fillAndStroke(color, '#000000');
  doc.fillColor('#000000').fontSize(10).text(label, x + 18, y + 2);
}

// @route   PUT /api/admin/submissions/:id/status
// @desc    Update submission status
// @access  Private (Admin)
router.put('/submissions/:id/status', auth, adminAuth, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['uploaded', 'under_review', 'annotated', 'reported', 'completed'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    const oldStatus = submission.status;
    submission.status = status;
    submission.updatedAt = new Date();
    await submission.save();

    // Emit real-time events
    const io = req.app.get('io');
    if (io) {
      // Notify the patient about status change
      io.to(`user_${submission.patient}`).emit('submissionStatusChanged', {
        id: submission._id,
        oldStatus,
        newStatus: status,
        updatedAt: submission.updatedAt,
        message: `Your submission status has been updated to ${status}`
      });
      
      // Notify all admins about the status change
      io.to('admin').emit('submissionStatusUpdated', {
        id: submission._id,
        patientName: submission.patientName,
        oldStatus,
        newStatus: status,
        updatedBy: req.user.name,
        updatedAt: submission.updatedAt
      });
      
      // Update dashboard stats based on status change
      let statsUpdate = {};
      if (oldStatus === 'uploaded' && status === 'under_review') {
        statsUpdate = { pendingReviews: -1 };
      } else if (oldStatus === 'under_review' && status === 'completed') {
        statsUpdate = { completedAnalyses: 1 };
      }
      
      if (Object.keys(statsUpdate).length > 0) {
        io.to('admin_dashboard').emit('dashboardUpdate', {
          type: 'status_change',
          data: statsUpdate
        });
      }
    }

    res.json({
      success: true,
      message: 'Status updated successfully',
      submission: {
        id: submission._id,
        status: submission.status,
        updatedAt: submission.updatedAt
      }
    });
  } catch (error) {
    console.error('Status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating status'
    });
  }
});

// @route   GET /api/admin/download-report/:id
// @desc    Download generated report
// @access  Private (Admin)
router.get('/download-report/:id', auth, adminAuth, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission || !submission.reportUrl) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    const reportPath = path.join(__dirname, '../', submission.reportUrl);
    if (!fs.existsSync(reportPath)) {
      return res.status(404).json({
        success: false,
        message: 'Report file not found'
      });
    }

    res.download(reportPath, `dental-report-${submission.patientId}.pdf`);
  } catch (error) {
    console.error('Download report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error downloading report'
    });
  }
});

module.exports = router;