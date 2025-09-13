const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  patientName: {
    type: String,
    required: true,
    trim: true
  },
  patientId: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    trim: true
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  originalImage: {
    filename: String,
    path: String,
    mimetype: String,
    size: Number,
    s3Url: String // For S3 storage
  },
  annotatedImage: {
    filename: String,
    path: String,
    s3Url: String // For S3 storage
  },
  annotations: {
    type: mongoose.Schema.Types.Mixed, // JSON data for canvas annotations
    default: null
  },
  status: {
    type: String,
    enum: ['uploaded', 'annotated', 'reported'],
    default: 'uploaded'
  },
  reportUrl: {
    type: String,
    default: null
  },
  reportS3Url: {
    type: String,
    default: null
  },
  aiInsights: {
    stains: {
      status: { type: String, enum: ['Normal', 'Needs Attention', 'Critical'], default: 'Normal' },
      description: String
    },
    attrition: {
      status: { type: String, enum: ['Normal', 'Slight', 'Moderate', 'Severe'], default: 'Normal' },
      description: String
    },
    crowns: {
      status: { type: String, enum: ['Normal', 'Critical'], default: 'Normal' },
      description: String
    },
    inflammedGums: {
      detected: { type: Boolean, default: false },
      description: String
    },
    malaligned: {
      detected: { type: Boolean, default: false },
      description: String
    },
    recedingGums: {
      detected: { type: Boolean, default: false },
      description: String
    }
  },
  treatmentRecommendations: [{
    condition: String,
    recommendation: String
  }],
  submissionDate: {
    type: Date,
    default: Date.now
  },
  annotatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  annotatedAt: {
    type: Date,
    default: null
  },
  reportGeneratedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Index for efficient queries
submissionSchema.index({ patient: 1, status: 1 });
submissionSchema.index({ submissionDate: -1 });
submissionSchema.index({ patientId: 1 });

module.exports = mongoose.model('Submission', submissionSchema);