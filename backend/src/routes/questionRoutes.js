const express = require('express');
const router = express.Router();
const {
  createQuestion,
  getQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion
} = require('../controllers/questionController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getQuestions)
  .post(restrictTo('admin', 'recruiter', 'placement-officer'), createQuestion);

router.route('/:id')
  .get(getQuestionById)
  .put(restrictTo('admin', 'recruiter', 'placement-officer'), updateQuestion)
  .delete(restrictTo('admin', 'recruiter', 'placement-officer'), deleteQuestion);

module.exports = router;
