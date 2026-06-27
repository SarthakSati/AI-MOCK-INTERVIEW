const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true
  },
  roleId: {
    type: String,
    required: true // e.g. software-engineer, web-developer, data-analyst
  },
  roundKey: {
    type: String,
    enum: ['technical', 'hr', 'aptitude', 'dsa', 'system-design', 'behavioral'],
    required: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  type: {
    type: String,
    default: 'Conceptual' // Conceptual, Practical, Coding, Quantitative, Behavioral
  },
  expectedAnswerPoints: [{
    type: String
  }],
  rubric: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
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

module.exports = mongoose.model('Question', QuestionSchema);
