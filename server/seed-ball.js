const pool = require('./config/db');

async function addBall() {
  try {
    await pool.query(
      `INSERT INTO balls
       (match_id, seq, innings, over_number, ball_number, runs, wickets, is_legal)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      ['match-001', 1, 1, 1, 1, 1, 0, true]
    );

    console.log('First ball added successfully!');
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

addBall();