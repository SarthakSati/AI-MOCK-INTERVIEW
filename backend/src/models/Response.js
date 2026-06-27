const mongoose = require('mongoose');

const ResponseSchema = new mongoose.Schema({
  session: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'InterviewSession',
    required: true
  },
  question: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question'
  },
  questionText: {
    type: String,
    required: true
  },
  textAnswer: {
    type: String,
    default: ''
  },
  audioUrl: {
    type: String
  },
  videoUrl: {
    type: String
  },
  duration: {
    type: Number, // In seconds taken to answer
    default: 0
  },
  timestamp: {
    type: Date,
    default: Date.now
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

module.exports = mongoose.model('Response', ResponseSchema);
