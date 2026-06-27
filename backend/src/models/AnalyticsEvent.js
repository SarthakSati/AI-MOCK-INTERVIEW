const mongoose = require('mongoose');

const AnalyticsEventSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  eventType: {
    type: String,
    required: true // e.g. account_registered, profile_completed, resume_uploaded, ats_generated, interview_started, answer_submitted, evaluation_completed, report_viewed, report_downloaded, practice_plan_generated
  },
  status: {
    type: String,
    default: 'success'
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

module.exports = mongoose.model('AnalyticsEvent', AnalyticsEventSchema);
