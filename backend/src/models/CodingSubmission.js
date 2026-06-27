const mongoose = require('mongoose');

const CodingSubmissionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  session: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'InterviewSession'
  },
  problemTitle: {
    type: String,
    required: true
  },
  code: {
    type: String,
    required: true
  },
  language: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['Accepted', 'Wrong Answer', 'Compile Error', 'Time Limit Exceeded', 'Runtime Error'],
    default: 'Accepted'
  },
  executionTime: {
    type: Number, // In milliseconds
    default: 0
  },
  memoryUsage: {
    type: Number, // In KB
    default: 0
  },
  complexityAnalysis: {
    timeComplexity: String,
    spaceComplexity: String
  },
  aiReview: {
    correctness: Number,
    readability: Number,
    optimization: Number,
    suggestions: [String],
    optimizedSolution: String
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

module.exports = mongoose.model('CodingSubmission', CodingSubmissionSchema);
