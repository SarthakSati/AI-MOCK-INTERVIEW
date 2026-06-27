const mongoose = require('mongoose');

const InterviewTemplateSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  targetCompany: {
    type: String,
    default: 'Standard'
  },
  targetRole: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['HR', 'Technical', 'DSA', 'System Design', 'Behavioral', 'Company-Specific'],
    required: true
  },
  difficulty: {
    type: String,
    enum: ['fresher', 'experienced', 'easy', 'medium', 'hard'],
    default: 'medium'
  },
  numQuestions: {
    type: Number,
    default: 5
  },
  rules: {
    type: String,
    default: ''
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

module.exports = mongoose.model('InterviewTemplate', InterviewTemplateSchema);
