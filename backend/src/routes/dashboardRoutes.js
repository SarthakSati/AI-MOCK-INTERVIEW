const express = require('express');
const router = express.Router();
const {
  getAdminStats,
  getRecruiterStats,
  getUsers,
  deactivateUser
} = require('../controllers/dashboardController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect);

router.get('/admin/stats', restrictTo('admin'), getAdminStats);
router.get('/recruiter/stats', restrictTo('admin', 'recruiter', 'placement-officer'), getRecruiterStats);
router.get('/users', restrictTo('admin', 'placement-officer'), getUsers);
router.put('/users/:id/deactivate', restrictTo('admin'), deactivateUser);

module.exports = router;
