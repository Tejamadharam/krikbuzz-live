const pool = require('../config/db');

async function scorePredictions(matchId, innings, overNumber) {
  try {
    const result = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE is_legal = TRUE) AS legal_balls,
         COALESCE(SUM(runs), 0) AS total_runs
       FROM balls
       WHERE match_id = $1
       AND innings = $2
       AND over_number = $3`,
      [matchId, innings, overNumber]
    );

    const legalBalls = Number(result.rows[0].legal_balls);
    const runs = Number(result.rows[0].total_runs);

    if (legalBalls < 6) {
      return;
    }

    let actualBucket;

    if (runs <= 5) {
      actualBucket = '0-5';
    } else if (runs <= 10) {
      actualBucket = '6-10';
    } else if (runs <= 15) {
      actualBucket = '11-15';
    } else {
      actualBucket = '16+';
    }

    await pool.query(
      `UPDATE predictions
       SET points = CASE
         WHEN bucket = $4 THEN 10
         ELSE 0
       END
       WHERE match_id = $1
       AND innings = $2
       AND over_number = $3`,
      [matchId, innings, overNumber, actualBucket]
    );

   console.log('Predictions scored for over ' + overNumber + ': ' + runs + ' runs');
  } catch (error) {
    console.error('Prediction scoring error:', error.message);
  }
}

module.exports = scorePredictions;