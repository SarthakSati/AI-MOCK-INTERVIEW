const aiService = require('../services/aiService');

const guardrail = async (req, res, next) => {
  // Collect all text strings from request body to inspect
  let textToInspect = '';
  if (req.body) {
    for (const key of Object.keys(req.body)) {
      if (typeof req.body[key] === 'string' && req.body[key].trim().length > 0) {
        // Skip code inputs for compile/run if they don't contain command phrases,
        // but we scan them anyway to prevent code-injection instruction overrides.
        textToInspect += req.body[key] + '\n';
      }
    }
  }

  textToInspect = textToInspect.trim();

  // If there is no text content to inspect, bypass
  if (!textToInspect) {
    return next();
  }

  try {
    const checkResult = await aiService.detectPromptInjection(textToInspect);
    if (checkResult && checkResult.isInjection && checkResult.threatLevel !== 'None') {
      console.warn(`🚨 Security Guardrail Blocked Injection! Threat Level: ${checkResult.threatLevel}. Reason: ${checkResult.reason}`);
      return res.status(400).json({
        success: false,
        isSecurityBlock: true,
        message: 'Security Block: Potential prompt injection or instructions override attempt detected.',
        reason: checkResult.reason
      });
    }
    next();
  } catch (error) {
    console.error('⚠️ Security Guardrail check failed. Bypassing guardrail to ensure continuity:', error.message);
    next();
  }
};

module.exports = guardrail;
