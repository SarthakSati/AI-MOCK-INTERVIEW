const mongoose = require('mongoose');

const RoadmapSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  targetRole: {
    type: String,
    required: true
  },
  currentSkills: [String],
  missingSkills: [String],
  milestones: [{
    phase: String,
    timeframe: String,
    skillsToLearn: [String],
    suggestedProjects: [{
      title: String,
      description: String,
      techStack: [String]
    }],
    resources: [{
      name: String,
      link: String
    }]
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

module.exports = mongoose.model('Roadmap', RoadmapSchema);
