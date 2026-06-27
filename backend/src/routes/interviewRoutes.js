const express = require('express');
const router = express.Router();
const {
  getTemplates,
  startInterview,
  submitAnswer,
  completeInterview,
  getSession,
  skipRound
} = require('../controllers/interviewController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/templates', getTemplates);
router.get('/session/:sessionId', getSession);
router.post('/start', startInterview);
router.post('/answer', submitAnswer);
router.post('/complete', completeInterview);
router.post('/skip-round', skipRound);

// Alias config to start for full-stack consistency
router.post('/configure', startInterview);

module.exports = router;

