const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Get all matches
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM matches ORDER BY created_at DESC'
    );

    res.json({
      success: true,
      matches: result.rows
    });
  } catch (error) {
    console.error('Matches error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch matches'
    });
  }
});

module.exports = router;