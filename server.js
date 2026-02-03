const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3000;

app.use(express.static(__dirname));

const games = new Map();
const MAX_PLAYERS = 4;

const tracks = {
  'speed-oval': {
    spawnPositions: [
      { x: 350, y: 280 },
      { x: 350, y: 320 },
      { x: 350, y: 360 },
      { x: 350, y: 400 }
    ]
  },
  'serpents-path': {
    spawnPositions: [
      { x: 250, y: 280 },
      { x: 250, y: 320 },
      { x: 250, y: 360 },
      { x: 250, y: 400 }
    ]
  },
  'grand-colosseum': {
    spawnPositions: [
      { x: 450, y: 350 },
      { x: 450, y: 400 },
      { x: 450, y: 450 },
      { x: 450, y: 500 }
    ]
  }
};

class Game {
  constructor(id) {
    this.id = id;
    this.players = new Map();
    this.state = 'lobby';
    this.countdown = 0;
    this.startTime = null;
    this.trackId = 'speed-oval';
    this.pendingUpdates = new Map(); // Buffer for batching updates
    this.lastBroadcast = Date.now();

    // Start broadcast loop for batched updates
    this.broadcastInterval = setInterval(() => {
      this.broadcastBatchedUpdates();
    }, 16); // ~60fps
  }

  addPlayer(ws, playerId, notifyOthers = false) {
    if (this.players.size >= MAX_PLAYERS) {
      return false;
    }

    const colors = ['#FF4444', '#4444FF', '#44FF44', '#FFFF44'];
    const spawnPositions = tracks[this.trackId].spawnPositions;

    const playerIndex = this.players.size;
    this.players.set(playerId, {
      id: playerId,
      ws: ws,
      color: colors[playerIndex],
      x: spawnPositions[playerIndex].x,
      y: spawnPositions[playerIndex].y,
      angle: 0,
      speed: 0,
      lap: 0,
      checkpoint: 0,
      finished: false,
      finishTime: null,
      finishPosition: null
    });

    if (notifyOthers) {
      this.broadcast({ type: 'playerJoined', playerId: playerId }, playerId);
    }

    return true;
  }

  removePlayer(playerId) {
    this.players.delete(playerId);
    if (this.players.size === 0) {
      return true;
    }
    return false;
  }

  updatePlayer(playerId, data) {
    const player = this.players.get(playerId);
    if (player) {
      Object.assign(player, data);
      // Queue update for batched broadcast instead of immediate
      this.pendingUpdates.set(playerId, data);
    }
  }

  broadcastBatchedUpdates() {
    if (this.pendingUpdates.size === 0) return;

    // Send all pending updates in a single batch
    const updates = Array.from(this.pendingUpdates.entries()).map(([playerId, data]) => ({
      playerId,
      player: data
    }));

    this.broadcast({
      type: 'batchUpdate',
      updates: updates
    });

    this.pendingUpdates.clear();
    this.lastBroadcast = Date.now();
  }

  cleanup() {
    if (this.broadcastInterval) {
      clearInterval(this.broadcastInterval);
    }
  }

  getState() {
    const playersArray = Array.from(this.players.values()).map(p => ({
      id: p.id,
      color: p.color,
      x: p.x,
      y: p.y,
      angle: p.angle,
      speed: p.speed,
      lap: p.lap,
      checkpoint: p.checkpoint,
      finished: p.finished,
      finishTime: p.finishTime,
      finishPosition: p.finishPosition
    }));

    return {
      gameId: this.id,
      state: this.state,
      countdown: this.countdown,
      players: playersArray
    };
  }

  broadcast(message, excludeId = null) {
    this.players.forEach((player, id) => {
      if (id !== excludeId && player.ws.readyState === WebSocket.OPEN) {
        player.ws.send(JSON.stringify(message));
      }
    });
  }

  startCountdown(trackId = 'speed-oval') {
    if (this.players.size === 0) return;

    this.trackId = trackId;
    this.state = 'countdown';
    this.countdown = 3;

    this.broadcast({ type: 'gameState', data: this.getState() });

    const countdownInterval = setInterval(() => {
      this.countdown--;

      if (this.countdown <= 0) {
        clearInterval(countdownInterval);
        this.state = 'racing';
        this.startTime = Date.now();
        this.broadcast({ type: 'gameState', data: this.getState() });
      } else {
        this.broadcast({ type: 'gameState', data: this.getState() });
      }
    }, 1000);
  }
}

wss.on('connection', (ws) => {
  let currentGameId = 'default';
  let playerId = generateId();

  if (!games.has(currentGameId)) {
    games.set(currentGameId, new Game(currentGameId));
  }

  const game = games.get(currentGameId);

  const notifyOthers = game.state === 'racing' || game.state === 'countdown';

  if (!game.addPlayer(ws, playerId, notifyOthers)) {
    ws.send(JSON.stringify({ type: 'error', message: 'Game is full' }));
    ws.close();
    return;
  }

  console.log(`Player ${playerId} joined game ${currentGameId}${notifyOthers ? ' (mid-race)' : ''}`);

  ws.send(JSON.stringify({
    type: 'init',
    playerId: playerId,
    gameState: game.getState()
  }));

  game.broadcast({ type: 'gameState', data: game.getState() }, playerId);

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      switch (data.type) {
        case 'update':
          // Just queue the update, batched broadcast happens automatically
          game.updatePlayer(playerId, data.player);
          break;

        case 'startGame':
          game.startCountdown(data.trackId);
          break;

        case 'exitToLobby':
          game.removePlayer(playerId);
          game.broadcast({ type: 'gameState', data: game.getState() });
          ws.close();
          break;

        case 'finishRace':
          const player = game.players.get(playerId);
          if (player && !player.finished) {
            const finishedCount = Array.from(game.players.values()).filter(p => p.finished).length;
            player.finished = true;
            player.finishTime = data.time;
            player.finishPosition = finishedCount + 1;
            game.broadcast({ type: 'gameState', data: game.getState() });
          }
          break;
      }
    } catch (error) {
      console.error('Error processing message:', error);
    }
  });

  ws.on('close', () => {
    console.log(`Player ${playerId} disconnected`);
    const shouldDeleteGame = game.removePlayer(playerId);

    if (shouldDeleteGame) {
      game.cleanup();
      games.delete(currentGameId);
    } else {
      game.broadcast({ type: 'gameState', data: game.getState() });
    }
  });
});

function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});
