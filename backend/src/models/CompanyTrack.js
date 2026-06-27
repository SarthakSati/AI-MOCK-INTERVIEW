const mongoose = require('mongoose');

const CompanyTrackSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true
  },
  icon: {
    type: String,
    default: '🏢'
  },
  description: {
    type: String
  },
  difficultyPattern: {
    type: String,
    default: 'Medium'
  },
  rounds: [{
    roundKey: String, // technical, hr, aptitude, coding
    name: String,
    numQuestions: Number,
    description: String
  }],
  commonTopics: [{
    type: String
  }],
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

module.exports = mongoose.model('CompanyTrack', CompanyTrackSchema);
