const mongoose = require('mongoose');

const PracticePlanSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  weakAreas: [{
    type: String
  }],
  planStructure: [{
    week: Number,
    topic: String,
    tasks: [String],
    completed: {
      type: Boolean,
      default: false
    }
  }],
  status: {
    type: String,
    default: 'active' // active, completed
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

module.exports = mongoose.model('PracticePlan', PracticePlanSchema);
