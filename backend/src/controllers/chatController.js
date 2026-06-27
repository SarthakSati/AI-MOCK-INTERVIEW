const aiService = require('../services/aiService');

const systemPrompt = `You are a helpful, encouraging AI Career & Technical Interview Prep Coach on our platform.
Your task is to help mock interview candidates:
1. Answer conceptual computer science, software engineering, and database questions.
2. Give guidance on standard behavioral, HR, and situational interview questions.
3. Suggest career progression advice, resume summary optimization tips, and placement prep advice.
4. Explain algorithms, data structures, and optimization techniques.

Guidelines:
- Keep your answers concise, practical, and highly relevant to placement prep (under 4-5 sentences where possible, unless explaining a complex algorithm).
- Never share the direct solution code to the active coding platform problems (like Two Sum, Longest Substring, etc.) unless they explicitly ask for custom pseudo-code, but do guide them conceptually.
- Maintain a warm, encouraging, professional mentor tone.`;

exports.handleChat = async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Message input is required.'
      });
    }

    // Build the thread array: history is expected to be an array of { role: 'user'|'assistant', content: String }
    const fullHistory = Array.isArray(history) ? [...history] : [];
    fullHistory.push({ role: 'user', content: message });

    // Restrict history to last 10 messages to save token contexts
    const prunedHistory = fullHistory.slice(-10);

    const chatResponse = await aiService.chatWithAI(systemPrompt, prunedHistory);

    return res.status(200).json({
      success: true,
      data: {
        response: chatResponse
      }
    });
  } catch (error) {
    console.error('Error in handleChat controller:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate chat response. Please try again.'
    });
  }
};
