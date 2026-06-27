const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');
const InterviewSession = require('../models/InterviewSession');
const AuditLog = require('../models/AuditLog');
const AnalyticsEvent = require('../models/AnalyticsEvent');

// @desc    Get system-wide analytics stats for Admin
// @route   GET /api/dashboard/admin/stats
// @access  Private/Admin
exports.getAdminStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalInterviews = await InterviewSession.countDocuments();
    
    // Average overall score
    const completedSessions = await InterviewSession.find({ status: 'completed' });
    const avgScore = completedSessions.length > 0 
      ? Math.round(completedSessions.reduce((s, c) => s + (c.overallScore || 0), 0) / completedSessions.length)
      : 0;

    // Fetch latest audit logs
    const auditLogs = await AuditLog.find()
      .populate('user', 'name email role')
      .sort({ createdAt: -1 })
      .limit(10);

    // Fetch analytics events count
    const totalEvents = await AnalyticsEvent.countDocuments();

    return res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalInterviews,
        avgScore,
        totalEvents,
        auditLogs
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get recruiter comparison metrics and candidate analytics
// @route   GET /api/dashboard/recruiter/stats
// @access  Private/Admin,Recruiter,Placement-Officer
exports.getRecruiterStats = async (req, res) => {
  try {
    // Fetch all candidate profiles and sessions
    const candidates = await CandidateProfile.find().populate('user', 'name email status');
    const sessions = await InterviewSession.find({ status: 'completed' }).populate('user', 'name email');

    // Calculate branch-wise analytics
    const branchStats = {};
    candidates.forEach(c => {
      if (c.branch) {
        if (!branchStats[c.branch]) {
          branchStats[c.branch] = { count: 0, totalScore: 0, avgScore: 0 };
        }
        branchStats[c.branch].count += 1;
      }
    });

    sessions.forEach(s => {
      const candidateProfile = candidates.find(c => String(c.user?._id) === String(s.user?._id));
      if (candidateProfile && candidateProfile.branch) {
        branchStats[candidateProfile.branch].totalScore += s.overallScore;
      }
    });

    Object.keys(branchStats).forEach(b => {
      const bObj = branchStats[b];
      bObj.avgScore = bObj.count > 0 ? Math.round(bObj.totalScore / bObj.count) : 0;
    });

    // Top candidates
    const topCandidates = [...sessions]
      .sort((a, b) => b.overallScore - a.overallScore)
      .slice(0, 5)
      .map(s => ({
        id: s._id,
        name: s.user?.name || 'Candidate',
        email: s.user?.email || 'N/A',
        overallScore: s.overallScore,
        technicalScore: s.technicalScore,
        hrScore: s.hrScore,
        date: s.completedAt || s.createdAt
      }));

    return res.status(200).json({
      success: true,
      data: {
        totalCandidates: candidates.length,
        avgScore: sessions.length > 0 ? Math.round(sessions.reduce((s, c) => s + c.overallScore, 0) / sessions.length) : 0,
        branchStats,
        topCandidates
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all users list
// @route   GET /api/dashboard/users
// @access  Private/Admin,Placement-Officer
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    const profiles = await CandidateProfile.find();

    const data = users.map(user => {
      const profile = profiles.find(p => String(p.user) === String(user._id));
      return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
        college: profile ? profile.college : 'N/A',
        branch: profile ? profile.branch : 'N/A',
        skills: profile ? profile.skills : [],
        profileCompletion: profile ? profile.profileCompletion : 0
      };
    });

    return res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Deactivate user account
// @route   PUT /api/dashboard/users/:id/deactivate
// @access  Private/Admin
exports.deactivateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.status = user.status === 'active' ? 'inactive' : 'active';
    await user.save();

    // Log action
    await AuditLog.create({
      user: req.user.id,
      action: 'deactivate_user',
      details: `${user.status === 'inactive' ? 'Deactivated' : 'Reactivated'} user: ${user.email}`
    });

    return res.status(200).json({
      success: true,
      message: `User status changed to ${user.status}`,
      data: user
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
