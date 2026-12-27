const pool = require('./config/db');
const { generateCommentary } = require('./services/aiService');

const MAX_OVERS = 20;
const MAX_WICKETS = 10;

async function createNewMatch() {
  const matchId = 'match-demo-' + Date.now();

  await pool.query(
    `INSERT INTO matches (id, team_a, team_b, status)
     VALUES ($1, $2, $3, $4)`,
    [matchId, 'India', 'Australia', 'live']
  );

  console.log('New demo match created:', matchId);
  return matchId;
}

function startSimulator(wss) {
  console.log('Automatic cricket simulator started!');

  let isRunning = false;

  const state = {
    matchId: null,
    innings: 1
  };

  setInterval(async () => {
    if (isRunning) return;
    isRunning = true;

    try {
      if (!state.matchId) {
        state.matchId = await createNewMatch();
      }

      const result = await pool.query(
        `SELECT
          COALESCE(MAX(seq), 0) AS last_seq,
          COUNT(*) FILTER (
            WHERE innings = $2 AND is_legal = TRUE
          ) AS legal_balls,
          COALESCE(SUM(wickets) FILTER (
            WHERE innings = $2
          ), 0) AS wickets
         FROM balls
         WHERE match_id = $1`,
        [state.matchId, state.innings]
      );

      const lastSeq = Number(result.rows[0].last_seq);
      const legalBalls = Number(result.rows[0].legal_balls);
      const wicketsSoFar = Number(result.rows[0].wickets);

      // Check whether the current innings is complete
      if (
        legalBalls >= MAX_OVERS * 6 ||
        wicketsSoFar >= MAX_WICKETS
      ) {
        if (state.innings === 1) {
          state.innings = 2;
          console.log('First innings completed. Second innings started!');
        } else {
         await pool.query(
  "UPDATE matches SET status = 'completed' WHERE id = $1",
  [state.matchId]
);
          console.log('Match completed. Starting a new match.');

          state.matchId = await createNewMatch();
          state.innings = 1;
        }

        return;
      }

      // Generate realistic cricket runs
      const runOptions = [
        0, 0, 0, 1, 1, 1, 1,
        2, 2, 3, 4, 4, 4, 4, 6
      ];

      const runs = runOptions[
        Math.floor(Math.random() * runOptions.length)
      ];

      const wickets =
        wicketsSoFar < MAX_WICKETS &&
        Math.random() < 0.04 ? 1 : 0;

      const isLegal = Math.random() < 0.94;

      const ball = {
        match_id: state.matchId,
        seq: lastSeq + 1,
        innings: state.innings,
        over_number: Math.floor(legalBalls / 6) + 1,
        ball_number: (legalBalls % 6) + 1,
        runs,
        wickets,
        is_legal: isLegal
      };

      const saved = await pool.query(
        `INSERT INTO balls
         (match_id, seq, innings, over_number, ball_number,
          runs, wickets, is_legal)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          ball.match_id,
          ball.seq,
          ball.innings,
          ball.over_number,
          ball.ball_number,
          ball.runs,
          ball.wickets,
          ball.is_legal
        ]
      );

      const newBall = saved.rows[0];

      console.log('New ball:', newBall);

      if (wss && wss.broadcastBall) {
        wss.broadcastBall(newBall);
      }

      // Generate AI commentary
      generateCommentary(newBall)
        .then(async (commentaryText) => {
          const savedCommentary = await pool.query(
            `INSERT INTO match_commentary
             (match_id, ball_seq, commentary)
             VALUES ($1, $2, $3)
             ON CONFLICT (match_id, ball_seq)
             DO UPDATE SET commentary = EXCLUDED.commentary
             RETURNING *`,
            [state.matchId, newBall.seq, commentaryText]
          );

          const commentary = savedCommentary.rows[0];

          console.log('AI Commentary:', commentary.commentary);

          if (wss && wss.broadcastCommentary) {
            wss.broadcastCommentary(commentary);
          }
        })
        .catch((error) => {
          console.error('Commentary error:', error.message);
        });

    } catch (error) {
      console.error('Simulator error:', error.message);
    } finally {
      isRunning = false;
    }
  }, 3000);
}

module.exports = startSimulator;