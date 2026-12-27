const express = require('express');
const router = express.Router();

const { askMatch } = require('../services/aiService');

// Ask a question about a match
router.post('/:matchId', async (req, res) => {
  try {
    const { matchId } = req.params;
    const question = String(req.body.question || '').trim();

    if (!question) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a question.'
      });
    }

    if (question.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Question must not exceed 500 characters.'
      });
    }

    const answer = await askMatch(matchId, question);

    res.json({
      success: true,
      question,
      answer
    });

  } catch (error) {
    console.error('Ask Match route error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to answer your question right now.'
    });
  }
});

module.exports = router;