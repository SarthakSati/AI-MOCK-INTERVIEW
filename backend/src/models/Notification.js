const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  message: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['interview_completed', 'report_generated', 'practice_reminder', 'low_score', 'roadmap_updated', 'system'],
    default: 'system'
  },
  read: {
    type: Boolean,
    default: false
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

module.exports = mongoose.model('Notification', NotificationSchema);
