const { GoogleGenAI } = require('@google/genai');
const pool = require('../config/db');
require('dotenv').config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

let aiCooldownUntil = 0;

function isQuotaError(error) {
  return (
    error.status === 429 ||
    error.code === 429 ||
    error.message?.includes('RESOURCE_EXHAUSTED') ||
    error.message?.includes('quota')
  );
}

function fallbackCommentary(ball) {
  const runs = Number(ball.runs);
  const wickets = Number(ball.wickets);

  if (wickets > 0) {
    return 'A wicket falls! Runs recorded on this delivery.';
  }

  if (runs === 0) {
    return 'A dot ball! No runs from this delivery.';
  }

  if (runs === 4) {
    return 'Four runs! A boundary from this delivery.';
  }

  if (runs === 6) {
    return 'Six runs! The ball clears the boundary.';
  }

  return 'Runs scored from this delivery.';
}

async function generateCommentary(ball) {
  if (Date.now() < aiCooldownUntil) {
    return fallbackCommentary(ball);
  }

  const runs = Number(ball.runs);
  const wickets = Number(ball.wickets);

  try {
    const prompt = `
You are a professional cricket commentator.
Write ONE exciting sentence using only these facts:
Over: ${ball.over_number}
Ball: ${ball.ball_number}
Runs: ${runs}
Wickets: ${wickets}

Never invent players or events.
Never change the recorded score.
Mention a boundary only for exactly 4 or 6 runs.
Mention a wicket only when wickets is greater than zero.
Keep it under 25 words.
`;

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents: prompt
    });

    const commentary = response.text?.trim();

    if (!commentary) {
      return fallbackCommentary(ball);
    }

    return commentary;

  } catch (error) {
    if (isQuotaError(error)) {
      aiCooldownUntil = Date.now() + 60 * 60 * 1000;
      console.log('Gemini quota reached. Using fallback commentary for 60 minutes.');
    } else {
      console.error('AI commentary error:', error.message);
    }

    return fallbackCommentary(ball);
  }
}

async function askMatch(matchId, question) {
  try {
    const scoreResult = await pool.query(
      `SELECT
         COALESCE(SUM(runs), 0) AS total_runs,
         COALESCE(SUM(wickets), 0) AS total_wickets,
         COUNT(*) FILTER (WHERE is_legal = TRUE) AS legal_balls
       FROM balls
       WHERE match_id = $1`,
      [matchId]
    );

    const recentBalls = await pool.query(
      `SELECT innings, over_number, ball_number, runs, wickets
       FROM balls
       WHERE match_id = $1
       ORDER BY seq DESC
       LIMIT 12`,
      [matchId]
    );

    const matchResult = await pool.query(
      'SELECT team_a, team_b, status FROM matches WHERE id = $1',
      [matchId]
    );

    if (matchResult.rows.length === 0) {
      return 'I could not find this match.';
    }

    const match = matchResult.rows[0];
    const score = scoreResult.rows[0];

    const matchContext = {
      teams: match.team_a + ' vs ' + match.team_b,
      status: match.status,
      total_runs: Number(score.total_runs),
      total_wickets: Number(score.total_wickets),
      legal_balls: Number(score.legal_balls),
      recent_balls: recentBalls.rows
    };

    if (Date.now() < aiCooldownUntil) {
     return 'AI is temporarily unavailable due to its API quota. Current match data: ' + JSON.stringify(matchContext);
    }

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents: `
Answer using ONLY the match data below.
Never invent players, scores or events.
If information is unavailable, say so.

MATCH DATA:
${JSON.stringify(matchContext)}

USER QUESTION:
${question}
`
    });

    return response.text?.trim() ||
      'Sorry, I could not generate an answer.';

  } catch (error) {
    if (isQuotaError(error)) {
      aiCooldownUntil = Date.now() + 60 * 60 * 1000;
      console.log('Gemini quota reached. AI is temporarily paused.');
    } else {
      console.error('Ask Match error:', error.message);
    }

    return 'AI is temporarily unavailable. Please try again later.';
  }
}

module.exports = {
  generateCommentary,
  askMatch
};