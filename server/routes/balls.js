const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, verifyAdmin } = require('../middleware/auth');
const scorePredictions = require('../services/predictionScoring');

// WebSocket instance
let wss;

function setWebSocket(serverSocket) {
  wss = serverSocket;
}

// Get ball-by-ball commentary
router.get('/:matchId', async (req, res) => {
  try {
    const { matchId } = req.params;

    const result = await pool.query(
      `SELECT * FROM balls
       WHERE match_id = $1
       ORDER BY seq ASC`,
      [matchId]
    );

    res.json({
      success: true,
      balls: result.rows
    });
  } catch (error) {
    console.error('Balls error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch ball data'
    });
  }
});

// Insert a new ball
router.post('/:matchId', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { matchId } = req.params;
    const {
      seq,
      innings,
      over_number,
      ball_number,
      runs,
      wickets,
      is_legal
    } = req.body;

    if (
      !Number.isInteger(seq) || seq < 1 ||
      !Number.isInteger(innings) || innings < 1 ||
      !Number.isInteger(over_number) || over_number < 1 ||
      !Number.isInteger(ball_number) || ball_number < 1 ||
      !Number.isInteger(runs) || runs < 0 ||
      !Number.isInteger(wickets) || wickets < 0 ||
      typeof is_legal !== 'boolean'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ball data'
      });
    }

    const result = await pool.query(
      `INSERT INTO balls
       (match_id, seq, innings, over_number, ball_number, runs, wickets, is_legal)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        matchId, seq, innings, over_number,
        ball_number, runs, wickets, is_legal
      ]
    );

    const ball = result.rows[0];
    const overResult = await pool.query(
  `SELECT COUNT(*) FILTER (WHERE is_legal = TRUE) AS legal_balls
   FROM balls
   WHERE match_id = $1
   AND innings = $2
   AND over_number = $3`,
  [matchId, innings, over_number]
);

if (Number(overResult.rows[0].legal_balls) === 6) {
  await scorePredictions(matchId, innings, over_number);
}

    if (wss) {
      wss.broadcastBall(ball);
    }

    res.status(201).json({
      success: true,
      ball
    });

  } catch (error) {
    console.error('Insert ball error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to insert ball'
    });
  }
});

module.exports = router;
module.exports.setWebSocket = setWebSocket;