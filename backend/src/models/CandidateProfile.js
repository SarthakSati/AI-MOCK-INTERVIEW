const mongoose = require('mongoose');

const CandidateProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  phone: {
    type: String,
    trim: true
  },
  college: {
    type: String,
    trim: true
  },
  branch: {
    type: String,
    trim: true
  },
  course: {
    type: String,
    trim: true
  },
  year: {
    type: Number
  },
  skills: [{
    type: String,
    trim: true
  }],
  targetRole: {
    type: String,
    trim: true
  },
  resumeUrl: {
    type: String
  },
  profileCompletion: {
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

module.exports = mongoose.model('CandidateProfile', CandidateProfileSchema);
