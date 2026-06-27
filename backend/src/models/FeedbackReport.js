const mongoose = require('mongoose');

const FeedbackReportSchema = new mongoose.Schema({
  session: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'InterviewSession',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  overallScore: {
    type: Number,
    required: true
  },
  technicalScore: {
    type: Number,
    required: true
  },
  hrScore: {
    type: Number,
    required: true
  },
  aptitudeScore: {
    type: Number,
    default: 0
  },
  communicationScore: {
    type: Number,
    required: true
  },
  confidenceScore: {
    type: Number,
    required: true
  },
  problemSolvingScore: {
    type: Number,
    default: 0
  },
  integrityScore: {
    type: Number,
    default: 100
  },
  strengths: [{
    type: String
  }],
  weaknesses: [{
    type: String
  }],
  suggestions: [{
    type: String
  }],
  improvedSummary: String,
  placementReadinessScore: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    default: 'active'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  metadata: {
    type: Map,
    of: String,
    default: {}
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('FeedbackReport', FeedbackReportSchema);
