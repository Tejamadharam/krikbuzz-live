const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');

// Submit a prediction
router.post('/:matchId', verifyToken, async (req, res) => {
  try {
    const { matchId } = req.params;
    const { innings, over_number, bucket } = req.body;

    const validBuckets = ['0-5', '6-10', '11-15', '16+'];

    if (
      !Number.isInteger(innings) ||
      innings < 1 ||
      !Number.isInteger(over_number) ||
      over_number < 1 ||
      !validBuckets.includes(bucket)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid prediction details'
      });
    }

    // Check whether the requested over has already started
    const result = await pool.query(
      `SELECT COUNT(*) FILTER (WHERE is_legal = TRUE) AS legal_balls
       FROM balls
       WHERE match_id = $1 AND innings = $2`,
      [matchId, innings]
    );

    const legalBalls = Number(result.rows[0].legal_balls);
    const currentOver = Math.floor(legalBalls / 6) + 1;

    if (over_number !== currentOver || legalBalls % 6 !== 0) {
      return res.status(400).json({
        success: false,
        message: 'Predictions are closed for this over'
      });
    }

    const saved = await pool.query(
      `INSERT INTO predictions
       (user_id, match_id, innings, over_number, bucket)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [req.user.id, matchId, innings, over_number, bucket]
    );

    res.status(201).json({
      success: true,
      message: 'Prediction submitted successfully',
      prediction: saved.rows[0]
    });

  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'You already predicted for this over'
      });
    }

    console.error('Prediction error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to submit prediction'
    });
  }
});

// Get leaderboard
router.get('/leaderboard/:matchId', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, SUM(p.points) AS points
       FROM predictions p
       JOIN users u ON p.user_id = u.id
       WHERE p.match_id = $1
       GROUP BY u.id, u.name
       ORDER BY points DESC
       LIMIT 20`,
      [req.params.matchId]
    );

    res.json({
      success: true,
      leaderboard: result.rows
    });

  } catch (error) {
    console.error('Leaderboard error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leaderboard'
    });
  }
});

module.exports = router;