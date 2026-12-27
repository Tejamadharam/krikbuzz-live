const pool = require('./config/db');

async function addMatch() {
  try {
    await pool.query(
      `INSERT INTO matches (id, team_a, team_b, status)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      ['match-001', 'India', 'Australia', 'live']
    );

    console.log('India vs Australia match added successfully!');
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

addMatch();