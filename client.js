const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');

canvas.width = 800;
canvas.height = 600;
minimapCanvas.width = 200;
minimapCanvas.height = 200;

let ws;
let playerId = null;
let players = new Map();
let gameState = 'lobby';
let countdown = 0;
let currentLap = 0;
let currentCheckpoint = 0;
let raceStartTime = null;
let myPlayer = null;
let intentionalDisconnect = false;
let previousPositions = new Map();
let positionChangeTimes = new Map();
let positionChangeDirection = new Map(); // Store 'green' for gain, 'red' for loss
let lastLeaderboardUpdate = 0;
let lastUIUpdate = 0;
let lastNetworkUpdate = 0;
let lastMinimapUpdate = 0;
let cachedRoadStatus = false;
let lastRoadCheckTime = 0;

const camera = {
  x: 0,
  y: 0,
  smoothing: 0.1
};

const keys = {
  up: false,
  down: false,
  left: false,
  right: false,
  jump: false
};

let isJumping = false;
let jumpHeight = 0;
let jumpVelocity = 0;
let jumpDirectionX = 0;
let jumpDirectionY = 0;

let stuckTimer = 0;
let lastPositionX = 0;
let lastPositionY = 0;
let positionCheckTime = 0;

let isBouncing = false;
let bounceVelocityX = 0;
let bounceVelocityY = 0;
let bounceDecay = 0.85;

let offScreenTimer = 0;
let lastOffScreenCheck = 0;

const tracks = {
  'speed-oval': {
    name: 'Speed Oval',
    width: 2000,
    height: 1500,
    outerWalls: [
      { x: 50, y: 50, width: 1900, height: 20 },
      { x: 1930, y: 50, width: 20, height: 1400 },
      { x: 50, y: 1430, width: 1900, height: 20 },
      { x: 50, y: 50, width: 20, height: 1400 }
    ],
    checkpoints: [
      { x: 450, y: 280, width: 20, height: 200, index: 0 },
      { x: 1400, y: 150, width: 150, height: 100, index: 1 },
      { x: 1700, y: 700, width: 100, height: 150, index: 2 },
      { x: 1000, y: 1250, width: 150, height: 100, index: 3 },
      { x: 200, y: 900, width: 100, height: 150, index: 4 }
    ],
    obstacles: [
      { x: 800, y: 300, width: 60, height: 60 },
      { x: 1600, y: 400, width: 80, height: 60 },
      { x: 1400, y: 1000, width: 70, height: 70 },
      { x: 500, y: 1100, width: 60, height: 60 }
    ],
    spawnPositions: [
      { x: 350, y: 280 },
      { x: 350, y: 320 },
      { x: 350, y: 360 },
      { x: 350, y: 400 }
    ]
  },
  'serpents-path': {
    name: "Serpent's Path",
    width: 1500,
    height: 2500,
    outerWalls: [
      { x: 50, y: 50, width: 1400, height: 20 },
      { x: 1430, y: 50, width: 20, height: 2400 },
      { x: 50, y: 2430, width: 1400, height: 20 },
      { x: 50, y: 50, width: 20, height: 2400 }
    ],
    checkpoints: [
      { x: 350, y: 280, width: 20, height: 200, index: 0 },
      { x: 1100, y: 400, width: 100, height: 150, index: 1 },
      { x: 300, y: 800, width: 100, height: 150, index: 2 },
      { x: 1000, y: 1200, width: 100, height: 150, index: 3 },
      { x: 300, y: 1600, width: 100, height: 150, index: 4 },
      { x: 1000, y: 2000, width: 100, height: 150, index: 5 },
      { x: 400, y: 2200, width: 100, height: 150, index: 6 }
    ],
    obstacles: [
      { x: 700, y: 600, width: 60, height: 60 },
      { x: 600, y: 1000, width: 70, height: 70 },
      { x: 650, y: 1400, width: 60, height: 60 },
      { x: 700, y: 1800, width: 65, height: 65 },
      { x: 600, y: 2100, width: 60, height: 60 }
    ],
    spawnPositions: [
      { x: 250, y: 280 },
      { x: 250, y: 320 },
      { x: 250, y: 360 },
      { x: 250, y: 400 }
    ]
  },
  'grand-colosseum': {
    name: 'Grand Colosseum',
    width: 2500,
    height: 2500,
    outerWalls: [
      { x: 50, y: 50, width: 2400, height: 20 },
      { x: 2430, y: 50, width: 20, height: 2400 },
      { x: 50, y: 2430, width: 2400, height: 20 },
      { x: 50, y: 50, width: 20, height: 2400 }
    ],
    checkpoints: [
      { x: 550, y: 350, width: 20, height: 250, index: 0 },
      { x: 1200, y: 200, width: 200, height: 100, index: 1 },
      { x: 2100, y: 700, width: 100, height: 200, index: 2 },
      { x: 2100, y: 1700, width: 100, height: 200, index: 3 },
      { x: 1200, y: 2200, width: 200, height: 100, index: 4 },
      { x: 300, y: 1700, width: 100, height: 200, index: 5 },
      { x: 200, y: 1000, width: 100, height: 200, index: 6 }
    ],
    obstacles: [
      { x: 900, y: 500, width: 70, height: 70 },
      { x: 1800, y: 500, width: 75, height: 75 },
      { x: 1900, y: 1200, width: 80, height: 80 },
      { x: 1500, y: 1900, width: 70, height: 70 },
      { x: 600, y: 1900, width: 65, height: 65 },
      { x: 400, y: 1200, width: 70, height: 70 }
    ],
    spawnPositions: [
      { x: 450, y: 350 },
      { x: 450, y: 400 },
      { x: 450, y: 450 },
      { x: 450, y: 500 }
    ]
  }
};

let currentTrackId = 'speed-oval';
const track = {
  width: 2000,
  height: 2000,
  walls: [],
  checkpoints: [],
  obstacles: []
};

function initializeTrack(trackId = currentTrackId) {
  currentTrackId = trackId;
  const selectedTrack = tracks[trackId];

  track.width = selectedTrack.width;
  track.height = selectedTrack.height;
  track.walls = [...selectedTrack.outerWalls];
  track.checkpoints = [...selectedTrack.checkpoints];
  track.obstacles = [...(selectedTrack.obstacles || [])];

  resizeMinimapForTrack();
}

function resizeMinimapForTrack() {
  const maxDimension = 200;
  const aspectRatio = track.width / track.height;

  if (aspectRatio >= 1) {
    minimapCanvas.width = maxDimension;
    minimapCanvas.height = maxDimension / aspectRatio;
  } else {
    minimapCanvas.height = maxDimension;
    minimapCanvas.width = maxDimension * aspectRatio;
  }
}

function connectToServer() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}`;

  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    console.log('Connected to server');
    if (gameState === 'lobby') {
      updateUI();
    }
  };

  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);

    switch (message.type) {
      case 'init':
        playerId = message.playerId;
        updateGameState(message.gameState);
        break;

      case 'gameState':
        updateGameState(message.data);
        break;

      case 'playerUpdate':
        updatePlayer(message.playerId, message.player);
        break;

      case 'batchUpdate':
        // Process all batched updates at once
        if (message.updates && Array.isArray(message.updates)) {
          message.updates.forEach(update => {
            updatePlayer(update.playerId, update.player);
          });
        }
        break;

      case 'playerJoined':
        showNotification(`Player ${message.playerId.substr(0, 4)} joined the race!`);
        break;

      case 'error':
        alert(message.message);
        break;
    }
  };

  ws.onclose = () => {
    console.log('Disconnected from server');
    if (intentionalDisconnect) {
      intentionalDisconnect = false;
      connectToServer();
    } else {
      setTimeout(connectToServer, 3000);
    }
  };
}

function updateGameState(state) {
  gameState = state.state;
  countdown = state.countdown;

  players.clear();
  state.players.forEach(player => {
    players.set(player.id, player);
    if (player.id === playerId) {
      myPlayer = player;
      currentLap = player.lap;
      currentCheckpoint = player.checkpoint;
    }
  });

  updateUI();
}

function updatePlayer(id, playerData) {
  const player = players.get(id);
  if (player) {
    Object.assign(player, playerData);
  }
}

function updateUI() {
  document.getElementById('lobby').classList.toggle('hidden', gameState !== 'lobby');
  document.getElementById('countdown').classList.toggle('hidden', gameState !== 'countdown');
  document.getElementById('game').classList.toggle('hidden', gameState !== 'racing');

  if (gameState === 'lobby') {
    const playerList = document.getElementById('playerList');
    const playerColors = Array.from(players.values()).map(p =>
      `<p><span class="player-indicator" style="background: ${p.color}"></span>Player ${p.id.substr(0, 4)}</p>`
    ).join('');
    playerList.innerHTML = playerColors || '<p>Waiting for players...</p>';

    const startButton = document.getElementById('startButton');
    const isConnected = ws && ws.readyState === WebSocket.OPEN;
    const hasPlayers = players.size > 0;
    startButton.disabled = !isConnected || !hasPlayers;
  }

  if (gameState === 'countdown') {
    document.getElementById('countdownText').textContent = countdown > 0 ? countdown : 'GO!';
  }

  if (gameState === 'racing') {
    if (!raceStartTime) {
      raceStartTime = Date.now();
    }
  }
}

document.getElementById('startButton').addEventListener('click', () => {
  if (ws && ws.readyState === WebSocket.OPEN && players.size > 0) {
    ws.send(JSON.stringify({ type: 'startGame', trackId: currentTrackId }));
  }
});

document.getElementById('returnButton').addEventListener('click', () => {
  location.reload();
});

document.getElementById('exitButton').addEventListener('click', () => {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'exitToLobby' }));
    setTimeout(() => {
      location.reload();
    }, 100);
  }
});

document.querySelectorAll('.track-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    document.querySelectorAll('.track-btn').forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    const trackId = e.target.dataset.track;
    currentTrackId = trackId;
    initializeTrack(trackId);
  });
});

function showNotification(message) {
  const notification = document.getElementById('notification');
  notification.textContent = message;
  notification.classList.remove('hidden');
  setTimeout(() => {
    notification.classList.add('hidden');
  }, 3000);
}

window.addEventListener('keydown', (e) => {
  if (gameState !== 'racing') return;

  switch(e.key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      keys.up = true;
      e.preventDefault();
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      keys.down = true;
      e.preventDefault();
      break;
    case 'ArrowLeft':
    case 'a':
    case 'A':
      keys.left = true;
      e.preventDefault();
      break;
    case 'ArrowRight':
    case 'd':
    case 'D':
      keys.right = true;
      e.preventDefault();
      break;
    case ' ':
      keys.jump = true;
      e.preventDefault();
      break;
  }
});

window.addEventListener('keyup', (e) => {
  switch(e.key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      keys.up = false;
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      keys.down = false;
      break;
    case 'ArrowLeft':
    case 'a':
    case 'A':
      keys.left = false;
      break;
    case 'ArrowRight':
    case 'd':
    case 'D':
      keys.right = false;
      break;
    case ' ':
      keys.jump = false;
      break;
  }
});

function updatePhysics() {
  if (!myPlayer || gameState !== 'racing') return;

  const acceleration = 0.5;
  const maxSpeed = 8;
  const friction = 0.95;
  const turnSpeed = 0.025;
  const jumpStrength = 12;
  const gravity = 0.6;

  // Cache road status check to avoid expensive calculation every frame
  const currentTime = Date.now();
  if (currentTime - lastRoadCheckTime > 50) { // Check every 50ms (20fps)
    cachedRoadStatus = isOnRoad(myPlayer.x, myPlayer.y);
    lastRoadCheckTime = currentTime;
  }
  const onRoad = cachedRoadStatus;
  const speedMultiplier = onRoad ? 1.3 : 1.0;
  const effectiveMaxSpeed = maxSpeed * speedMultiplier;

  if (isBouncing) {
    myPlayer.x += bounceVelocityX;
    myPlayer.y += bounceVelocityY;
    bounceVelocityX *= bounceDecay;
    bounceVelocityY *= bounceDecay;

    if (Math.abs(bounceVelocityX) < 0.1 && Math.abs(bounceVelocityY) < 0.1) {
      isBouncing = false;
      bounceVelocityX = 0;
      bounceVelocityY = 0;
    }
  }

  if (keys.jump && !isJumping && jumpHeight === 0) {
    isJumping = true;
    jumpVelocity = jumpStrength;
    jumpDirectionX = Math.cos(myPlayer.angle) * myPlayer.speed;
    jumpDirectionY = Math.sin(myPlayer.angle) * myPlayer.speed;
  }

  if (isJumping) {
    jumpHeight += jumpVelocity;
    jumpVelocity -= gravity;

    if (jumpHeight <= 0) {
      jumpHeight = 0;
      jumpVelocity = 0;
      isJumping = false;
    }

    if (keys.left) {
      myPlayer.angle -= turnSpeed * Math.abs(myPlayer.speed) * 0.5;
    }
    if (keys.right) {
      myPlayer.angle += turnSpeed * Math.abs(myPlayer.speed) * 0.5;
    }
  } else {
    if (keys.up) {
      myPlayer.speed = Math.min(myPlayer.speed + acceleration, effectiveMaxSpeed);
    }
    if (keys.down) {
      myPlayer.speed = Math.max(myPlayer.speed - acceleration, -effectiveMaxSpeed * 0.5);
    }

    if (keys.left) {
      myPlayer.angle -= turnSpeed * Math.abs(myPlayer.speed) * 0.5;
    }
    if (keys.right) {
      myPlayer.angle += turnSpeed * Math.abs(myPlayer.speed) * 0.5;
    }

    myPlayer.speed *= friction;
  }

  let newX, newY;
  if (isJumping) {
    newX = myPlayer.x + jumpDirectionX;
    newY = myPlayer.y + jumpDirectionY;
  } else {
    newX = myPlayer.x + Math.cos(myPlayer.angle) * myPlayer.speed;
    newY = myPlayer.y + Math.sin(myPlayer.angle) * myPlayer.speed;
  }

  const carSize = 20;
  const carCorners = [
    { x: newX + Math.cos(myPlayer.angle) * carSize - Math.sin(myPlayer.angle) * carSize/2,
      y: newY + Math.sin(myPlayer.angle) * carSize + Math.cos(myPlayer.angle) * carSize/2 },
    { x: newX + Math.cos(myPlayer.angle) * carSize + Math.sin(myPlayer.angle) * carSize/2,
      y: newY + Math.sin(myPlayer.angle) * carSize - Math.cos(myPlayer.angle) * carSize/2 },
    { x: newX - Math.cos(myPlayer.angle) * carSize - Math.sin(myPlayer.angle) * carSize/2,
      y: newY - Math.sin(myPlayer.angle) * carSize + Math.cos(myPlayer.angle) * carSize/2 },
    { x: newX - Math.cos(myPlayer.angle) * carSize + Math.sin(myPlayer.angle) * carSize/2,
      y: newY - Math.sin(myPlayer.angle) * carSize - Math.cos(myPlayer.angle) * carSize/2 }
  ];

  let collision = false;
  if (!isJumping) {
    // Check wall collisions
    for (const wall of track.walls) {
      for (const corner of carCorners) {
        if (corner.x > wall.x && corner.x < wall.x + wall.width &&
            corner.y > wall.y && corner.y < wall.y + wall.height) {
          collision = true;
          break;
        }
      }
      if (collision) break;
    }

    // Check obstacle collisions (can jump over these!)
    if (!collision) {
      for (const obstacle of track.obstacles) {
        for (const corner of carCorners) {
          if (corner.x > obstacle.x && corner.x < obstacle.x + obstacle.width &&
              corner.y > obstacle.y && corner.y < obstacle.y + obstacle.height) {
            collision = true;
            break;
          }
        }
        if (collision) break;
      }
    }
  }

  if (!collision || isJumping) {
    myPlayer.x = newX;
    myPlayer.y = newY;

    for (const checkpoint of track.checkpoints) {
      if (checkpoint.index === currentCheckpoint &&
          newX > checkpoint.x && newX < checkpoint.x + checkpoint.width &&
          newY > checkpoint.y && newY < checkpoint.y + checkpoint.height) {

        if (checkpoint.index === 0 && currentCheckpoint === 0) {
          currentLap++;
          currentCheckpoint = 1;

          if (currentLap > 3) {
            const finishTime = Date.now() - raceStartTime;
            ws.send(JSON.stringify({
              type: 'finishRace',
              time: finishTime
            }));
            showResults();
          }
        } else {
          currentCheckpoint++;
          if (currentCheckpoint >= track.checkpoints.length) {
            currentCheckpoint = 0;
          }
        }

        myPlayer.checkpoint = currentCheckpoint;
        myPlayer.lap = currentLap;
      }
    }
  } else {
    const bounceStrength = 5;
    isBouncing = true;
    bounceVelocityX = -Math.cos(myPlayer.angle) * bounceStrength;
    bounceVelocityY = -Math.sin(myPlayer.angle) * bounceStrength;
    myPlayer.speed = -Math.abs(myPlayer.speed) * 0.3;
  }

  if (currentTime - positionCheckTime > 100) {
    const distanceMoved = Math.sqrt(
      Math.pow(myPlayer.x - lastPositionX, 2) +
      Math.pow(myPlayer.y - lastPositionY, 2)
    );

    const isPressingMovement = keys.up || keys.down || keys.left || keys.right;
    const isStuck = distanceMoved < 0.5 && isPressingMovement && !isJumping;

    if (isStuck) {
      stuckTimer += (currentTime - positionCheckTime);

      if (stuckTimer > 2000) {
        const lastCheckpointIndex = (currentCheckpoint - 1 + track.checkpoints.length) % track.checkpoints.length;
        const respawnCheckpoint = track.checkpoints[lastCheckpointIndex];
        myPlayer.x = respawnCheckpoint.x + respawnCheckpoint.width / 2;
        myPlayer.y = respawnCheckpoint.y + respawnCheckpoint.height / 2;
        myPlayer.speed = 0;
        myPlayer.angle = 0;
        stuckTimer = 0;
      }
    } else {
      stuckTimer = 0;
    }

    const trackBounds = {
      minX: 50,
      maxX: track.width - 50,
      minY: 50,
      maxY: track.height - 50
    };

    const isOffScreen = myPlayer.x < trackBounds.minX || myPlayer.x > trackBounds.maxX ||
                         myPlayer.y < trackBounds.minY || myPlayer.y > trackBounds.maxY;

    if (isOffScreen) {
      offScreenTimer += (currentTime - positionCheckTime);

      if (offScreenTimer > 1000) {
        const margin = 100;
        const safeMinX = trackBounds.minX + margin;
        const safeMaxX = trackBounds.maxX - margin;
        const safeMinY = trackBounds.minY + margin;
        const safeMaxY = trackBounds.maxY - margin;

        myPlayer.x = Math.max(safeMinX, Math.min(safeMaxX, myPlayer.x));
        myPlayer.y = Math.max(safeMinY, Math.min(safeMaxY, myPlayer.y));
        myPlayer.speed = 0;
        myPlayer.angle = 0;
        offScreenTimer = 0;
      }
    } else {
      offScreenTimer = 0;
    }

    lastPositionX = myPlayer.x;
    lastPositionY = myPlayer.y;
    positionCheckTime = currentTime;
  }

  // Throttle network updates to 30fps (every ~33ms) instead of 60fps
  const now = Date.now();
  if (ws && ws.readyState === WebSocket.OPEN && now - lastNetworkUpdate >= 33) {
    lastNetworkUpdate = now;
    ws.send(JSON.stringify({
      type: 'update',
      player: {
        x: myPlayer.x,
        y: myPlayer.y,
        angle: myPlayer.angle,
        speed: myPlayer.speed,
        lap: myPlayer.lap,
        checkpoint: myPlayer.checkpoint
      }
    }));
  }
}

function distanceToLineSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared === 0) {
    return Math.sqrt((px - x1) * (px - x1) + (py - y1) * (py - y1));
  }

  let t = ((px - x1) * dx + (py - y1) * dy) / lengthSquared;
  t = Math.max(0, Math.min(1, t));

  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;

  return Math.sqrt((px - closestX) * (px - closestX) + (py - closestY) * (py - closestY));
}

function isOnRoad(x, y) {
  const roadWidth = 150;

  for (let i = 0; i < track.checkpoints.length; i++) {
    const cp1 = track.checkpoints[i];
    const cp2 = track.checkpoints[(i + 1) % track.checkpoints.length];

    const x1 = cp1.x + cp1.width / 2;
    const y1 = cp1.y + cp1.height / 2;
    const x2 = cp2.x + cp2.width / 2;
    const y2 = cp2.y + cp2.height / 2;

    const distance = distanceToLineSegment(x, y, x1, y1, x2, y2);

    if (distance < roadWidth / 2) {
      return true;
    }
  }

  return false;
}

function calculateRacePositions() {
  if (!players || players.size === 0) return [];

  const playerArray = Array.from(players.values());

  playerArray.sort((a, b) => {
    // First sort by lap (higher lap = better position)
    if (a.lap !== b.lap) return b.lap - a.lap;

    // Then sort by checkpoint (higher checkpoint = better position)
    // Special case: checkpoint 0 means they've completed the loop and are approaching finish
    // So treat checkpoint 0 as higher than all other checkpoints on the same lap
    if (a.checkpoint !== b.checkpoint) {
      const aCheckpoint = a.checkpoint === 0 ? track.checkpoints.length : a.checkpoint;
      const bCheckpoint = b.checkpoint === 0 ? track.checkpoints.length : b.checkpoint;
      return bCheckpoint - aCheckpoint;
    }

    // If same lap and checkpoint, sort by distance to NEXT checkpoint
    // (closer to next checkpoint = better position)
    const nextCheckpointIndex = a.checkpoint % track.checkpoints.length;
    const nextCheckpoint = track.checkpoints[nextCheckpointIndex];

    if (nextCheckpoint) {
      const nextCheckpointX = nextCheckpoint.x + nextCheckpoint.width / 2;
      const nextCheckpointY = nextCheckpoint.y + nextCheckpoint.height / 2;

      // Use squared distance to avoid expensive Math.sqrt (for comparison only)
      const distanceSqA =
        (a.x - nextCheckpointX) * (a.x - nextCheckpointX) +
        (a.y - nextCheckpointY) * (a.y - nextCheckpointY);

      const distanceSqB =
        (b.x - nextCheckpointX) * (b.x - nextCheckpointX) +
        (b.y - nextCheckpointY) * (b.y - nextCheckpointY);

      // Closer distance = better position (lower distance wins)
      return distanceSqA - distanceSqB;
    }

    return 0;
  });

  return playerArray.map((player, index) => ({
    player: player,
    position: index + 1
  }));
}

function updateLeaderboard() {
  const currentTime = Date.now();

  // Throttle updates to every 300ms for performance
  if (currentTime - lastLeaderboardUpdate < 300) {
    return;
  }
  lastLeaderboardUpdate = currentTime;

  const leaderboard = document.getElementById('leaderboard');
  if (!leaderboard) return;

  if (gameState !== 'racing') {
    leaderboard.style.display = 'none';
    return;
  }

  leaderboard.style.display = 'block';

  const positions = calculateRacePositions();
  const entryHeight = 45; // Height of each entry including margin

  // Set leaderboard height based on number of players
  leaderboard.style.height = `${positions.length * entryHeight + 20}px`;

  positions.forEach(({player, position}) => {
    const previousPosition = previousPositions.get(player.id);

    // Get or create entry element
    let entry = leaderboard.querySelector(`[data-player-id="${player.id}"]`);
    if (!entry) {
      entry = document.createElement('div');
      entry.className = 'leaderboard-entry';
      entry.dataset.playerId = player.id;
      leaderboard.appendChild(entry);
    }

    // Update position with smooth animation
    entry.style.top = `${(position - 1) * entryHeight + 10}px`;

    const isMe = player.id === playerId;
    let isFlashing = false;
    let flashColor = null; // 'green' or 'red'

    // Detect position changes and determine flash color
    if (previousPosition !== undefined && previousPosition !== position) {
      positionChangeTimes.set(player.id, currentTime);
      // Store the direction of change for consistent flashing
      if (position < previousPosition) {
        positionChangeDirection.set(player.id, 'green'); // Position improved
      } else {
        positionChangeDirection.set(player.id, 'red'); // Position worsened
      }
    }

    // Check if this entry should flash
    const changeTime = positionChangeTimes.get(player.id);
    if (changeTime) {
      const timeSinceChange = currentTime - changeTime;

      if (timeSinceChange < 500) {
        isFlashing = true;
        flashColor = positionChangeDirection.get(player.id) || 'green';

        // Flash: quick ramp up (0-100ms), then fade out (100-500ms)
        // Start at 0.3 minimum intensity so it's always visible
        let intensity;
        if (timeSinceChange < 100) {
          intensity = 0.3 + (0.7 * timeSinceChange / 100); // Ramp from 30% to 100%
        } else {
          const fadeProgress = (timeSinceChange - 100) / 400;
          intensity = Math.max(0, 1 - fadeProgress); // Fade from 100% to 0%
        }

        if (flashColor === 'green') {
          // Position improved (moved up in rankings) - GREEN
          entry.style.background = `rgba(76, 175, 80, ${0.8 * intensity})`;
          entry.style.border = `3px solid rgba(76, 175, 80, ${intensity})`;
          entry.style.boxShadow = `0 0 ${25 * intensity}px rgba(76, 175, 80, ${intensity})`;
          if (isMe) {
            entry.style.borderLeft = '';
          }
        } else if (flashColor === 'red') {
          // Position worsened (moved down in rankings) - RED
          entry.style.background = `rgba(244, 67, 54, ${0.8 * intensity})`;
          entry.style.border = `3px solid rgba(244, 67, 54, ${intensity})`;
          entry.style.boxShadow = `0 0 ${25 * intensity}px rgba(244, 67, 54, ${intensity})`;
          if (isMe) {
            entry.style.borderLeft = '';
          }
        }
      }
    }

    // Apply or restore "me" styling when not flashing
    if (!isFlashing) {
      if (isMe) {
        entry.style.background = 'rgba(255, 215, 0, 0.2)';
        entry.style.borderLeft = '4px solid gold';
        entry.style.border = '';
        entry.style.boxShadow = '';
      } else {
        entry.style.background = '';
        entry.style.border = '';
        entry.style.borderLeft = '';
        entry.style.boxShadow = '';
      }
    }

    // Update content and class
    if (isMe && !entry.classList.contains('leaderboard-me')) {
      entry.classList.add('leaderboard-me');
    } else if (!isMe && entry.classList.contains('leaderboard-me')) {
      entry.classList.remove('leaderboard-me');
    }

    let changeIndicator = '';
    if (changeTime && currentTime - changeTime < 1000) {
      if (previousPosition !== undefined && position < previousPosition) {
        changeIndicator = '<span class="position-up">▲</span>';
      } else if (previousPosition !== undefined && position > previousPosition) {
        changeIndicator = '<span class="position-down">▼</span>';
      }
    }

    entry.innerHTML = `
      <span class="leaderboard-position">${position}</span>
      <span class="leaderboard-indicator" style="background: ${player.color}"></span>
      <span class="leaderboard-name">P${player.id.substr(0, 3)}</span>
      ${changeIndicator}
    `;

    // Update previous position
    previousPositions.set(player.id, position);
  });

  // Remove entries for players who left
  const currentPlayerIds = new Set(positions.map(p => p.player.id));
  Array.from(leaderboard.children).forEach(entry => {
    const playerId = entry.dataset.playerId;
    if (playerId && !currentPlayerIds.has(playerId)) {
      entry.remove();
    }
  });
}

function updateCamera() {
  if (!myPlayer) return;

  const targetX = myPlayer.x - canvas.width / 2;
  const targetY = myPlayer.y - canvas.height / 2;

  camera.x += (targetX - camera.x) * camera.smoothing;
  camera.y += (targetY - camera.y) * camera.smoothing;

  camera.x = Math.max(0, Math.min(camera.x, track.width - canvas.width));
  camera.y = Math.max(0, Math.min(camera.y, track.height - canvas.height));
}

function render() {
  ctx.fillStyle = '#2a5a2a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  ctx.fillStyle = '#3a7a3a';
  ctx.fillRect(0, 0, track.width, track.height);

  // Draw road surface
  ctx.strokeStyle = '#444';
  ctx.lineWidth = 150;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < track.checkpoints.length; i++) {
    const cp = track.checkpoints[i];
    const x = cp.x + cp.width / 2;
    const y = cp.y + cp.height / 2;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  const firstCp = track.checkpoints[0];
  ctx.lineTo(firstCp.x + firstCp.width / 2, firstCp.y + firstCp.height / 2);
  ctx.stroke();

  // Draw road edge lines
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 154;
  ctx.beginPath();
  for (let i = 0; i < track.checkpoints.length; i++) {
    const cp = track.checkpoints[i];
    const x = cp.x + cp.width / 2;
    const y = cp.y + cp.height / 2;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.lineTo(firstCp.x + firstCp.width / 2, firstCp.y + firstCp.height / 2);
  ctx.stroke();

  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.setLineDash([20, 20]);
  for (let i = 0; i < track.checkpoints.length; i++) {
    const cp = track.checkpoints[i];
    const nextCp = track.checkpoints[(i + 1) % track.checkpoints.length];
    ctx.beginPath();
    ctx.moveTo(cp.x + cp.width/2, cp.y + cp.height/2);
    ctx.lineTo(nextCp.x + nextCp.width/2, nextCp.y + nextCp.height/2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.fillStyle = '#666';
  track.walls.forEach(wall => {
    ctx.fillRect(wall.x, wall.y, wall.width, wall.height);
  });

  // Draw obstacles (roadblocks that can be jumped over)
  track.obstacles.forEach(obstacle => {
    // Draw shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(obstacle.x + 5, obstacle.y + 5, obstacle.width, obstacle.height);

    // Draw obstacle body
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);

    // Draw highlight for 3D effect
    ctx.fillStyle = '#A0522D';
    ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height / 3);

    // Draw border
    ctx.strokeStyle = '#654321';
    ctx.lineWidth = 3;
    ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);

    // Draw warning stripes
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 8]);
    ctx.strokeRect(obstacle.x + 5, obstacle.y + 5, obstacle.width - 10, obstacle.height - 10);
    ctx.setLineDash([]);
  });

  track.checkpoints.forEach((cp, index) => {
    const isNextCheckpoint = myPlayer && index === currentCheckpoint;
    const isStartFinish = index === 0;

    const pulseTime = Date.now() / 500;
    const pulseAlpha = isNextCheckpoint ? 0.5 + Math.sin(pulseTime) * 0.3 : 0.6;

    if (isStartFinish) {
      ctx.fillStyle = '#FFD700';
      ctx.strokeStyle = '#FFA500';
    } else if (isNextCheckpoint) {
      ctx.fillStyle = '#00FF00';
      ctx.strokeStyle = '#00AA00';
    } else {
      ctx.fillStyle = '#4488ff';
      ctx.strokeStyle = '#2266dd';
    }

    ctx.globalAlpha = pulseAlpha;
    ctx.fillRect(cp.x, cp.y, cp.width, cp.height);
    ctx.globalAlpha = 1;

    ctx.lineWidth = isNextCheckpoint ? 6 : 4;
    ctx.strokeRect(cp.x, cp.y, cp.width, cp.height);

    if (isNextCheckpoint) {
      ctx.lineWidth = 3;
      ctx.strokeRect(cp.x - 5, cp.y - 5, cp.width + 10, cp.height + 10);
    }

    ctx.fillStyle = 'white';
    ctx.font = 'bold 40px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 4;

    let text;
    if (isStartFinish) {
      if (currentLap === 0) {
        text = 'START';
      } else if (currentLap >= 3) {
        text = 'FINISH';
      } else {
        text = `LAP ${currentLap}`;
      }
    } else {
      text = String(index);
    }

    ctx.strokeText(text, cp.x + cp.width / 2, cp.y + cp.height / 2);
    ctx.fillText(text, cp.x + cp.width / 2, cp.y + cp.height / 2);

    if (isNextCheckpoint && !isStartFinish) {
      ctx.font = 'bold 20px Arial';
      ctx.fillStyle = '#00FF00';
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 3;
      const arrow = '▼ NEXT ▼';
      ctx.strokeText(arrow, cp.x + cp.width / 2, cp.y - 20);
      ctx.fillText(arrow, cp.x + cp.width / 2, cp.y - 20);
    }
  });

  players.forEach(player => {
    const isPlayerJumping = player.id === playerId && isJumping;
    const playerJumpHeight = isPlayerJumping ? jumpHeight : 0;

    if (isPlayerJumping && jumpHeight > 0) {
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.angle);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.beginPath();
      const shadowScale = Math.max(0.2, 1 - (jumpHeight / 100));
      ctx.ellipse(0, 0, 15 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    ctx.save();
    ctx.translate(player.x, player.y - playerJumpHeight);
    ctx.rotate(player.angle);

    const jumpScale = isPlayerJumping ? 1 + (jumpHeight / 200) : 1;
    ctx.scale(jumpScale, jumpScale);

    ctx.fillStyle = player.color;
    ctx.fillRect(-15, -8, 30, 16);

    ctx.fillStyle = '#333';
    ctx.fillRect(10, -8, 5, 5);
    ctx.fillRect(10, 3, 5, 5);

    ctx.restore();

    if (player.id !== playerId) {
      ctx.fillStyle = 'white';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`P${player.id.substr(0, 2)}`, player.x, player.y - playerJumpHeight - 20);
    }
  });

  ctx.restore();

  // Throttle HUD updates to every 100ms for performance
  const now = Date.now();
  if (gameState === 'racing' && raceStartTime && now - lastUIUpdate >= 100) {
    lastUIUpdate = now;
    const currentTime = now - raceStartTime;
    const seconds = Math.floor(currentTime / 1000);
    const milliseconds = Math.floor((currentTime % 1000) / 100);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    document.getElementById('currentTime').textContent =
      `${minutes}:${secs.toString().padStart(2, '0')}.${milliseconds}`;
    document.getElementById('currentLap').textContent = `${Math.max(currentLap, 1)}`;
    document.getElementById('currentSpeed').textContent = myPlayer ? Math.abs(myPlayer.speed).toFixed(1) : '0';
  }
}

function renderMinimap() {
  const scaleX = minimapCanvas.width / track.width;
  const scaleY = minimapCanvas.height / track.height;
  const scale = Math.min(scaleX, scaleY);

  minimapCtx.fillStyle = '#1a4a1a';
  minimapCtx.fillRect(0, 0, minimapCanvas.width, minimapCanvas.height);

  minimapCtx.fillStyle = '#444';
  track.walls.forEach(wall => {
    minimapCtx.fillRect(
      wall.x * scale,
      wall.y * scale,
      wall.width * scale,
      wall.height * scale
    );
  });

  // Draw obstacles on minimap
  minimapCtx.fillStyle = '#8B4513';
  track.obstacles.forEach(obstacle => {
    minimapCtx.fillRect(
      obstacle.x * scale,
      obstacle.y * scale,
      obstacle.width * scale,
      obstacle.height * scale
    );
  });

  track.checkpoints.forEach((cp, index) => {
    const isNextCheckpoint = myPlayer && index === currentCheckpoint;
    const isStartFinish = index === 0;

    if (isStartFinish) {
      minimapCtx.fillStyle = '#FFD700';
    } else if (isNextCheckpoint) {
      minimapCtx.fillStyle = '#00FF00';
    } else {
      minimapCtx.fillStyle = '#4488ff';
    }

    const pulseAlpha = isNextCheckpoint ? 0.7 + Math.sin(Date.now() / 500) * 0.3 : 0.6;
    minimapCtx.globalAlpha = pulseAlpha;
    minimapCtx.fillRect(
      cp.x * scale,
      cp.y * scale,
      cp.width * scale,
      cp.height * scale
    );
    minimapCtx.globalAlpha = 1;

    if (isNextCheckpoint) {
      minimapCtx.strokeStyle = '#00FF00';
      minimapCtx.lineWidth = 2;
      minimapCtx.strokeRect(
        cp.x * scale,
        cp.y * scale,
        cp.width * scale,
        cp.height * scale
      );
    }
  });

  players.forEach(player => {
    minimapCtx.fillStyle = player.color;
    minimapCtx.beginPath();
    minimapCtx.arc(
      player.x * scale,
      player.y * scale,
      player.id === playerId ? 5 : 3,
      0,
      Math.PI * 2
    );
    minimapCtx.fill();

    if (player.id === playerId) {
      minimapCtx.strokeStyle = 'white';
      minimapCtx.lineWidth = 2;
      minimapCtx.stroke();
    }
  });

  if (myPlayer) {
    minimapCtx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    minimapCtx.lineWidth = 1;
    minimapCtx.strokeRect(
      camera.x * scale,
      camera.y * scale,
      canvas.width * scale,
      canvas.height * scale
    );
  }
}

function showResults() {
  gameState = 'results';
  document.getElementById('game').classList.add('hidden');
  document.getElementById('results').classList.remove('hidden');

  const resultsList = document.getElementById('resultsList');
  const sortedPlayers = Array.from(players.values())
    .filter(p => p.finished)
    .sort((a, b) => a.finishPosition - b.finishPosition);

  resultsList.innerHTML = sortedPlayers.map(player => {
    const time = player.finishTime;
    const seconds = Math.floor(time / 1000);
    const milliseconds = Math.floor((time % 1000) / 100);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const timeStr = `${minutes}:${secs.toString().padStart(2, '0')}.${milliseconds}`;

    const isMe = player.id === playerId;
    return `
      <div class="result-item ${isMe ? 'player' : ''}" style="border-left-color: ${player.color}">
        <span class="player-indicator" style="background: ${player.color}"></span>
        ${player.finishPosition}. Player ${player.id.substr(0, 4)} ${isMe ? '(You)' : ''} - ${timeStr}
      </div>
    `;
  }).join('');
}

function gameLoop() {
  updatePhysics();
  updateCamera();
  render();

  // Throttle minimap rendering to 20fps (every 50ms)
  const now = Date.now();
  if (now - lastMinimapUpdate >= 50) {
    lastMinimapUpdate = now;
    renderMinimap();
  }

  updateLeaderboard();
  requestAnimationFrame(gameLoop);
}

initializeTrack();
connectToServer();
gameLoop();
