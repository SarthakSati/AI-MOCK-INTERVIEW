const express = require('express');
const router = express.Router();
const {
  startCoding,
  runCode,
  submitCode,
  reviewCode,
  getProblems,
  getSolution,
  getHint,
  explainCode,
  scanSecurity,
  checkPlagiarism
} = require('../controllers/codingController');
const { protect } = require('../middleware/auth');
const guardrail = require('../middleware/guardrail');

router.use(protect);

router.get('/problems', getProblems);
router.post('/start', startCoding);
router.post('/run', guardrail, runCode);
router.post('/submit', guardrail, submitCode);
router.post('/review', guardrail, reviewCode);
router.post('/solution', getSolution);
router.post('/hint', guardrail, getHint);
router.post('/explain', guardrail, explainCode);
router.post('/scan-security', scanSecurity); // Bypass guardrail to allow scanning vulnerable code inputs
router.post('/check-plagiarism', guardrail, checkPlagiarism);

module.exports = router;
