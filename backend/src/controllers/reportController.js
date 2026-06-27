const FeedbackReport = require('../models/FeedbackReport');
const PracticePlan = require('../models/PracticePlan');
const Roadmap = require('../models/Roadmap');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const aiService = require('../services/aiService');

// @desc    Get all feedback reports for the user
// @route   GET /api/reports
// @access  Private
exports.getReports = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'candidate') {
      query.user = req.user.id;
    }
    
    const reports = await FeedbackReport.find(query)
      .populate('session')
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: reports
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single report details
// @route   GET /api/reports/:id
// @access  Private
exports.getReportById = async (req, res) => {
  try {
    const report = await FeedbackReport.findById(req.params.id)
      .populate('session')
      .populate('user', 'name email');

    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    return res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get latest practice prep plan
// @route   GET /api/practice-plan
// @access  Private
exports.getPracticePlan = async (req, res) => {
  try {
    const plan = await PracticePlan.findOne({ user: req.user.id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      data: plan || null
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Generate a custom practice prep plan manually
// @route   POST /api/practice-plan/generate
// @access  Private
exports.generatePracticePlan = async (req, res) => {
  try {
    const { weakAreas } = req.body;
    if (!weakAreas || weakAreas.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide weakAreas' });
    }

    const aiPlan = await aiService.generatePracticePlan(weakAreas);
    const plan = await PracticePlan.create({
      user: req.user.id,
      weakAreas,
      planStructure: aiPlan.planStructure,
      createdBy: req.user.id
    });

    // Track analytics
    await AnalyticsEvent.create({
      user: req.user.id,
      eventType: 'practice_plan_generated'
    });

    return res.status(200).json({
      success: true,
      message: 'Practice plan generated successfully',
      data: plan
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get career learning roadmap
// @route   GET /api/roadmap
// @access  Private
exports.getRoadmap = async (req, res) => {
  try {
    const roadmap = await Roadmap.findOne({ user: req.user.id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      data: roadmap || null
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Generate a customized learning roadmap
// @route   POST /api/roadmap/generate
// @access  Private
exports.generateRoadmap = async (req, res) => {
  try {
    const { targetRole, currentSkills, missingSkills } = req.body;
    if (!targetRole) {
      return res.status(400).json({ success: false, message: 'Please provide targetRole' });
    }

    const aiRoadmap = await aiService.generateRoadmap(targetRole, currentSkills || [], missingSkills || []);
    const roadmap = await Roadmap.create({
      user: req.user.id,
      targetRole,
      currentSkills: currentSkills || [],
      missingSkills: missingSkills || [],
      milestones: aiRoadmap.milestones,
      createdBy: req.user.id
    });

    return res.status(200).json({
      success: true,
      message: 'Roadmap generated successfully',
      data: roadmap
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
