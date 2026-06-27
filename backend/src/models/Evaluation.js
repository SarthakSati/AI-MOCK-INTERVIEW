const mongoose = require('mongoose');

const EvaluationSchema = new mongoose.Schema({
  response: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Response',
    required: true
  },
  score: {
    type: Number,
    required: true
  },
  technicalAccuracy: {
    type: Number,
    required: true
  },
  communication: {
    type: Number,
    required: true
  },
  confidence: {
    type: Number,
    required: true
  },
  grammar: {
    type: Number,
    required: true
  },
  depth: {
    type: Number,
    required: true
  },
  strengths: [{
    type: String
  }],
  weaknesses: [{
    type: String
  }],
  missingPoints: [{
    type: String
  }],
  improvedAnswer: {
    type: String,
    default: ''
  },
  followUpQuestion: {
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

module.exports = mongoose.model('Evaluation', EvaluationSchema);
