const WebSocket = require('ws');

const ws = new WebSocket(
  'ws://localhost:5000/ws?matchId=match-001&since=0'
);

ws.on('open', () => {
  console.log('WebSocket connected successfully!');
});

ws.on('message', (data) => {
  console.log('Received data:');
  console.log(JSON.parse(data.toString()));
  ws.close();
});

ws.on('error', (error) => {
  console.error('WebSocket error:', error.message);
});