const express = require('express');
const router = express.Router();
const {
  getReports,
  getReportById,
  getPracticePlan,
  generatePracticePlan,
  getRoadmap,
  generateRoadmap
} = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', getReports);

router.route('/practice-plan')
  .get(getPracticePlan)
  .post(generatePracticePlan);

router.route('/roadmap')
  .get(getRoadmap)
  .post(generateRoadmap);

router.get('/:id', getReportById);

module.exports = router;
