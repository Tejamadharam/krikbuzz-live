const WebSocket = require('ws');

const ws = new WebSocket(
  'ws://localhost:5000/ws?matchId=match-001&since=1'
);

ws.on('open', () => {
  console.log('Connected! Waiting for new cricket balls...');
});

ws.on('message', (data) => {
  console.log('Live update:', JSON.parse(data.toString()));
});
