const Question = require('../models/Question');
const AuditLog = require('../models/AuditLog');

// @desc    Create new question
// @route   POST /api/questions
// @access  Private/Admin,Recruiter
exports.createQuestion = async (req, res) => {
  try {
    const { text, roleId, roundKey, difficulty, type, expectedAnswerPoints, rubric } = req.body;

    const question = await Question.create({
      text,
      roleId,
      roundKey,
      difficulty,
      type,
      expectedAnswerPoints,
      rubric,
      createdBy: req.user.id
    });

    // Log action
    await AuditLog.create({
      user: req.user.id,
      action: 'create_question',
      details: `Created question: ${question.text.substring(0, 40)}...`
    });

    return res.status(201).json({
      success: true,
      message: 'Question created successfully',
      data: question
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get questions with filters
// @route   GET /api/questions
// @access  Private
exports.getQuestions = async (req, res) => {
  try {
    const { roleId, roundKey, difficulty, type } = req.query;
    let query = { status: 'active' };

    if (roleId) query.roleId = roleId;
    if (roundKey) query.roundKey = roundKey;
    if (difficulty) query.difficulty = difficulty;
    if (type) query.type = type;

    const questions = await Question.find(query);

    return res.status(200).json({
      success: true,
      data: questions
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single question
// @route   GET /api/questions/:id
// @access  Private
exports.getQuestionById = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    return res.status(200).json({
      success: true,
      data: question
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update question
// @route   PUT /api/questions/:id
// @access  Private/Admin,Recruiter
exports.updateQuestion = async (req, res) => {
  try {
    let question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    question = await Question.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    // Log action
    await AuditLog.create({
      user: req.user.id,
      action: 'update_question',
      details: `Updated question: ${question.text.substring(0, 40)}...`
    });

    return res.status(200).json({
      success: true,
      message: 'Question updated successfully',
      data: question
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete question
// @route   DELETE /api/questions/:id
// @access  Private/Admin,Recruiter
exports.deleteQuestion = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    // Soft delete by marking inactive
    question.status = 'inactive';
    await question.save();

    // Log action
    await AuditLog.create({
      user: req.user.id,
      action: 'delete_question',
      details: `Deleted question: ${question.text.substring(0, 40)}...`
    });

    return res.status(200).json({
      success: true,
      message: 'Question deleted successfully'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
