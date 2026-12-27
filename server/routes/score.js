const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Get live scoreboard for the current innings
router.get('/:matchId', async (req, res) => {
  try {
    const { matchId } = req.params;

    // Find the latest innings containing a ball
    const inningsResult = await pool.query(
      `SELECT COALESCE(MAX(innings), 1) AS current_innings
       FROM balls
       WHERE match_id = $1`,
      [matchId]
    );

    const innings = Number(inningsResult.rows[0].current_innings);

    // Calculate score for that innings
    const result = await pool.query(
      `SELECT
        COALESCE(SUM(runs), 0) AS total_runs,
        COALESCE(SUM(wickets), 0) AS total_wickets,
        COUNT(*) FILTER (WHERE is_legal = TRUE) AS legal_balls
       FROM balls
       WHERE match_id = $1 AND innings = $2`,
      [matchId, innings]
    );

    const score = result.rows[0];
    const legalBalls = Number(score.legal_balls);

    const overs = Math.floor(legalBalls / 6);
    const remainingBalls = legalBalls % 6;

    const runRate = legalBalls > 0
      ? (Number(score.total_runs) / (legalBalls / 6)).toFixed(2)
      : '0.00';

    res.json({
      success: true,
      scoreboard: {
        innings: innings,
        runs: Number(score.total_runs),
        wickets: Number(score.total_wickets),
        overs: String(overs) + '.' + String(remainingBalls),
        run_rate: runRate
      }
    });

  } catch (error) {
    console.error('Scoreboard error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch scoreboard'
    });
  }
});

module.exports = router;