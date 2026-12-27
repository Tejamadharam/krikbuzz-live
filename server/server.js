const express = require('express');
const cors = require('cors');
const http = require('http');
require('dotenv').config();

const matchesRouter = require('./routes/matches');
const ballsRouter = require('./routes/balls');
const scoreRouter = require('./routes/score');
const setupWebSocket = require('./sockets/live');
const startSimulator = require('./simulator');
const authRouter = require('./routes/auth');
const predictionsRouter = require('./routes/predictions');
const chatRouter = require('./routes/chat');
const commentaryRouter = require('./routes/commentary');
const askMatchRouter = require('./routes/askMatch');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/matches', matchesRouter);
app.use('/api/balls', ballsRouter);
app.use('/api/score', scoreRouter);
app.use('/api/auth', authRouter);
app.use('/api/predictions', predictionsRouter);
app.use('/api/chat', chatRouter);
app.use('/api/commentary', commentaryRouter);
app.use('/api/ask-match', askMatchRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Krikbuzz Live backend is running!'
  });
});

// Create HTTP server
const server = http.createServer(app);

// Setup WebSocket
const wss = setupWebSocket(server);
ballsRouter.setWebSocket(wss);

// Start simulator
startSimulator(wss);

// Start server
server.listen(PORT, () => {
  console.log('Krikbuzz Live server running on port ' + PORT);
});