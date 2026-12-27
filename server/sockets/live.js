const WebSocket = require('ws');
const pool = require('../config/db');

function setupWebSocket(server) {
  const wss = new WebSocket.Server({
    server,
    path: '/ws'
  });

  wss.on('connection', async (ws, req) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const matchId = url.searchParams.get('matchId');
      const since = Number(url.searchParams.get('since') || 0);

      if (!matchId || !Number.isInteger(since) || since < 0) {
        ws.close(1008, 'Invalid matchId or sequence');
        return;
      }

      ws.matchId = matchId;

      const result = await pool.query(
        `SELECT * FROM balls
         WHERE match_id = $1 AND seq > $2
         ORDER BY seq ASC`,
        [matchId, since]
      );

      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'catchup',
          balls: result.rows
        }));
      }

      console.log('WebSocket connected:', matchId);

    } catch (error) {
      console.error('WebSocket error:', error.message);
      ws.close(1011, 'Server error');
    }
  });

  // Broadcast new balls
  wss.broadcastBall = (ball) => {
    wss.clients.forEach((client) => {
      if (
        client.readyState === WebSocket.OPEN &&
        client.matchId === ball.match_id
      ) {
        client.send(JSON.stringify({
          type: 'new_ball',
          ball
        }));
      }
    });
  };

  // Broadcast AI-generated commentary
  wss.broadcastCommentary = (commentary) => {
    wss.clients.forEach((client) => {
      if (
        client.readyState === WebSocket.OPEN &&
        client.matchId === commentary.match_id
      ) {
        client.send(JSON.stringify({
          type: 'commentary',
          commentary
        }));
      }
    });
  };

  return wss;
}

module.exports = setupWebSocket;