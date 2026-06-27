const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');

// Calculate profile completion percentage helper
const calculateCompletion = (user, profile) => {
  let score = 20; // Default score for name & email being populated

  if (profile.phone) score += 10;
  if (profile.course) score += 10;
  if (profile.college) score += 10;
  if (profile.branch) score += 10;
  if (profile.year) score += 10;
  if (profile.skills && profile.skills.length > 0) score += 15;
  if (profile.targetRole) score += 15;

  return score;
};

// @desc    Get current user profile details
// @route   GET /api/users/profile
// @access  Private
exports.getProfile = async (req, res) => {
  try {
    let profile = await CandidateProfile.findOne({ user: req.user.id }).populate('user', 'name email role');
    
    // If profile doesn't exist (e.g. recruiter/admin/placement officer logging in), return basic user info
    if (!profile) {
      return res.status(200).json({
        success: true,
        data: {
          user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role
          }
        }
      });
    }

    return res.status(200).json({
      success: true,
      data: profile
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update user profile details
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, college, branch, course, year, skills, targetRole } = req.body;

    // Update User model (name)
    if (name) {
      await User.findByIdAndUpdate(req.user.id, { name });
    }

    // Find and update CandidateProfile
    let profile = await CandidateProfile.findOne({ user: req.user.id });

    if (!profile) {
      // If recruiter/admin updates profile parameters
      profile = await CandidateProfile.create({
        user: req.user.id,
        phone,
        college,
        branch,
        course,
        year,
        skills: skills || [],
        targetRole
      });
    } else {
      if (phone !== undefined) profile.phone = phone;
      if (college !== undefined) profile.college = college;
      if (branch !== undefined) profile.branch = branch;
      if (course !== undefined) profile.course = course;
      if (year !== undefined) profile.year = year;
      if (skills !== undefined) profile.skills = skills;
      if (targetRole !== undefined) profile.targetRole = targetRole;
    }

    // Recalculate profile completion
    const userObj = await User.findById(req.user.id);
    profile.profileCompletion = calculateCompletion(userObj, profile);

    await profile.save();

    const updatedProfile = await CandidateProfile.findOne({ user: req.user.id }).populate('user', 'name email role');

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedProfile
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
