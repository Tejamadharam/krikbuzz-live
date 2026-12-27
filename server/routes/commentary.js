const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Get AI commentary for a match
router.get('/:matchId', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ball_seq, commentary, created_at
       FROM match_commentary
       WHERE match_id = $1
       ORDER BY ball_seq DESC
       LIMIT 50`,
      [req.params.matchId]
    );

    res.json({
      success: true,
      commentary: result.rows
    });

  } catch (error) {
    console.error('Commentary API error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Unable to fetch commentary'
    });
  }
});

module.exports = router;