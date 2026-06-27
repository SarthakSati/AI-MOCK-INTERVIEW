const express = require('express');
const router = express.Router();
const { handleChat } = require('../controllers/chatController');
const { protect } = require('../middleware/auth');
const guardrail = require('../middleware/guardrail');

// Protect all chat endpoints with user auth and prompt injection security guardrails
router.use(protect);

router.post('/', guardrail, handleChat);

module.exports = router;
