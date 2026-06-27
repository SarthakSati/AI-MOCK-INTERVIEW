const express = require('express');
const router = express.Router();
const {
  uploadResume,
  analyzeResume,
  getReport,
  downloadReport
} = require('../controllers/resumeController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

router.post('/upload', upload.single('resume'), uploadResume);
router.post('/analyze', analyzeResume);
router.get('/report/:id', getReport);
router.get('/download/:id', downloadReport);

module.exports = router;
