const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');

// Store recent message timestamps for rate limiting
const messageTimes = new Map();

// Send a chat message
router.post('/:matchId', verifyToken, async (req, res) => {
  try {
    const { matchId } = req.params;
    const message = req.body.message?.trim();

    if (!message || message.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Message must contain 1 to 500 characters'
      });
    }

    // Allow up to 5 messages in 10 seconds per user
    const now = Date.now();
    const userId = req.user.id;
    const recent = (messageTimes.get(userId) || [])
      .filter(time => now - time < 10000);

    if (recent.length >= 5) {
      return res.status(429).json({
        success: false,
        message: 'Too many messages. Please wait.'
      });
    }

    recent.push(now);
    messageTimes.set(userId, recent);

    const result = await pool.query(
      `INSERT INTO chat_messages (user_id, match_id, message)
       VALUES ($1, $2, $3)
       RETURNING id, user_id, match_id, message, created_at`,
      [userId, matchId, message]
    );

    res.status(201).json({
      success: true,
      message: 'Chat message sent',
      chat: result.rows[0]
    });

  } catch (error) {
    console.error('Chat error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to send message'
    });
  }
});

// Get recent chat messages
router.get('/:matchId', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.id, c.message, c.created_at, u.name
       FROM chat_messages c
       JOIN users u ON c.user_id = u.id
       WHERE c.match_id = $1
       ORDER BY c.created_at DESC
       LIMIT 50`,
      [req.params.matchId]
    );

    res.json({
      success: true,
      messages: result.rows.reverse()
    });

  } catch (error) {
    console.error('Chat fetch error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch chat messages'
    });
  }
});

module.exports = router;