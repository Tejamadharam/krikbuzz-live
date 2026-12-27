const pool = require('./config/db');

async function setupCommentaryTable() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS match_commentary (
        id SERIAL PRIMARY KEY,
        match_id VARCHAR(50) REFERENCES matches(id),
        ball_seq INTEGER NOT NULL,
        commentary TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(match_id, ball_seq)
      );
    `);

    console.log('Commentary table created successfully!');
  } catch (error) {
    console.error('Database setup error:', error.message);
  } finally {
    await pool.end();
  }
}

setupCommentaryTable();