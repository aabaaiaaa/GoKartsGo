# Go Karts Go - Technical Documentation

## Architecture Overview

Go Karts Go is a real-time multiplayer racing game featuring multiple tracks, jump mechanics, auto-respawn systems, and mid-race joining capabilities using a client-server architecture with WebSocket communication.

### Technology Stack

- **Server**: Node.js with Express and WebSocket (ws library)
- **Client**: HTML5 Canvas with vanilla JavaScript
- **Communication**: WebSocket for real-time bidirectional messaging
- **Rendering**: 2D Canvas API with smooth camera system
- **Physics**: Custom physics engine with jumping, bouncing, and collision

### System Architecture

```
┌─────────────────┐
│  Browser Client │◄──── WebSocket ────┐
│   (HTML/JS)     │                    │
│  - Track Select │                    │
│  - Jump System  │                    │
│  - Auto-Respawn │                    │
└─────────────────┘                    │
                                       │
┌─────────────────┐                    │     ┌──────────────┐
│  Browser Client │◄──── WebSocket ────┼─────┤   Node.js    │
│   (HTML/JS)     │                    │     │   Server     │
│  - Join Active  │                    │     │  (server.js) │
│  - Notifications│                    │     │  - 3 Tracks  │
└─────────────────┘                    │     │  - Broadcast │
                                       │     └──────────────┘
┌─────────────────┐                    │
│  Browser Client │◄──── WebSocket ────┤
│   (HTML/JS)     │                    │
│  - Exit Lobby   │                    │
└─────────────────┘                    │
```

## File Structure

```
GoKartsGo/
├── server.js           # WebSocket server, game state, track selection
├── client.js           # Game logic, physics, rendering, tracks
├── index.html          # UI, track selection, notifications
├── styles.css          # Styling, animations, track buttons
├── package.json        # Dependencies
├── README.md           # User documentation
└── TECHNICAL_DOCS.md   # This file
```

## Server Architecture (server.js)

### Track Definitions (server.js:17-42)

Server maintains spawn positions for each track:

```javascript
const tracks = {
  'speed-oval': { spawnPositions: [...] },      // 2000x1500, 5 checkpoints
  'serpents-path': { spawnPositions: [...] },   // 1500x2500, 7 checkpoints
  'grand-colosseum': { spawnPositions: [...] }  // 2500x2500, 7 checkpoints
};
```

### Game Class (server.js:44-152)

Manages state and logic for a single game instance.

**Properties:**
- `id`: Unique game identifier
- `players`: Map of player ID to player object
- `state`: Current game state ('lobby', 'countdown', 'racing')
- `countdown`: Countdown timer value
- `startTime`: Race start timestamp
- `trackId`: Currently selected track ('speed-oval', etc.)

**Key Methods:**

```javascript
addPlayer(ws, playerId, notifyOthers)  // Adds player, sends notification if mid-race
removePlayer(playerId)                  // Removes player from game
updatePlayer(playerId, data)            // Updates player state
getState()                              // Returns serializable game state
broadcast(message, excludeId)           // Sends message to all players
startCountdown(trackId)                 // Initiates race with selected track
```

### WebSocket Message Types

| Type | Direction | Purpose |
|------|-----------|---------|
| `init` | Server → Client | Initial connection with player ID and game state |
| `gameState` | Server → Client | Full game state update |
| `playerUpdate` | Server → Client | Single player position update |
| `playerJoined` | Server → Client | Notification when player joins mid-race |
| `update` | Client → Server | Player sends their updated position/state |
| `startGame` | Client → Server | Request to start race with track ID |
| `exitToLobby` | Client → Server | Player leaving race |
| `finishRace` | Client → Server | Player finished the race |
| `error` | Server → Client | Error message |

### Mid-Race Joining (server.js:165-173)

Players can join active races:
- Detects if game is in 'racing' or 'countdown' state
- Sets `notifyOthers = true` for existing players
- Broadcasts `playerJoined` message to all except joiner
- New player spawns at track's spawn position

## Client Architecture (client.js)

### Track System (client.js:54-149)

**Three Track Definitions:**

1. **Speed Oval** (2000x1500)
   - 5 checkpoints
   - Simple oval layout
   - Fast-paced racing

2. **Serpent's Path** (1500x2500)
   - 7 checkpoints
   - Winding S-curves
   - Technical driving

3. **Grand Colosseum** (2500x2500)
   - 7 checkpoints
   - Large rectangular circuit
   - Epic long-distance racing

**Track Structure:**
```javascript
{
  name: 'Track Name',
  width: 2000,
  height: 1500,
  outerWalls: [...],          // Boundary walls only
  checkpoints: [...],         // Checkpoint positions
  spawnPositions: [...]       // Player spawn points
}
```

### Jump System (client.js:35-40, 249-273)

**State Variables:**
```javascript
let isJumping = false;
let jumpHeight = 0;
let jumpVelocity = 0;
let jumpDirectionX = 0;
let jumpDirectionY = 0;
```

**Jump Physics (client.js:249-273):**
- Jump strength: 12 units upward velocity
- Gravity: 0.6 units per frame
- Locks direction but allows rotation
- No wall collision while airborne
- Visual effects: shadow scaling, height offset

**To modify jump:**
```javascript
const jumpStrength = 12;  // Initial upward velocity
const gravity = 0.6;       // Downward acceleration per frame
```

### Bounce System (client.js:46-49, 370-376)

**Smooth Bounce Physics:**
```javascript
let isBouncing = false;
let bounceVelocityX = 0;
let bounceVelocityY = 0;
let bounceDecay = 0.85;    // 15% velocity reduction per frame
```

**Bounce on Collision:**
- Initial bounce velocity: 5 units/frame backward
- Decays to create smooth motion
- Total bounce distance: ~30 pixels (kart length)
- Applied over 10-15 frames for smoothness

### Auto-Respawn Systems

#### Stuck Detection (client.js:41-44, 392-409)

**Detection Logic:**
- Checks position every 100ms
- Movement < 0.5 pixels while pressing keys = stuck
- Timer accumulates while stuck
- After 2000ms: Respawn at last checkpoint

**To adjust:**
```javascript
const distanceMoved = Math.sqrt(...);
const isStuck = distanceMoved < 0.5 && isPressingMovement && !isJumping;
if (stuckTimer > 2000) { /* respawn */ }
```

#### Off-Screen Detection (client.js:51-52, 413-437)

**Track Boundaries:**
```javascript
const trackBounds = {
  minX: 50,    maxX: 1950,
  minY: 50,    maxY: 1950
};
```

**Respawn Logic:**
- Detects if outside track bounds
- After 1000ms: Respawn at nearest safe point
- 100-pixel margin from edges
- Clamps position to safe zone

### Camera System (client.js:20-24, 448-459)

**Smooth Following:**
```javascript
camera = {
  x: 0,
  y: 0,
  smoothing: 0.1    // Interpolation factor (0-1)
};
```

Updates to follow player with lag for smooth motion.

### Rendering Pipeline

#### Main View (client.js:461-609)

**Render Order:**
1. Clear canvas and draw track background
2. Transform by camera offset
3. Draw checkpoint guideline (dashed)
4. Draw walls
5. Draw checkpoints with highlighting
6. Draw player shadows (if jumping)
7. Draw player karts
8. Draw player labels
9. Restore camera transform
10. Update HUD

#### Checkpoint Rendering (client.js:495-552)

**Dynamic Highlighting:**
- Gold: Start/finish line
- Green (pulsing): Next checkpoint
- Blue: Future checkpoints
- Large numbers on each checkpoint
- "START" on checkpoint 0
- "NEXT" indicator above next checkpoint

#### Minimap (client.js:657-712)

**Features:**
- Scale: `minimapCanvas.width / track.width`
- Same checkpoint highlighting as main view
- Player dots with white ring for self
- Viewport rectangle overlay
- Real-time position updates

### Physics Engine (client.js:283-422)

**Constants:**
```javascript
const acceleration = 0.5;
const maxSpeed = 8;
const friction = 0.95;
const turnSpeed = 0.025;    // Reduced for less sensitivity
```

**Update Pipeline:**
1. Apply bounce velocity if bouncing
2. Process jump physics if jumping
3. Handle input (acceleration, braking, turning)
4. Calculate new position
5. Check collisions (skip if jumping)
6. Handle checkpoint crossing
7. Update lap counter
8. Check for stuck/off-screen
9. Send update to server

**Collision Detection:**
- 4-corner bounding box
- Rotated car corners
- Tests against all wall rectangles
- Smooth bounce-back on collision

### UI and Events

#### Track Selection (client.js:256-264, index.html:13-20)

**UI Elements:**
```html
<button class="track-btn active" data-track="speed-oval">Speed Oval</button>
<button class="track-btn" data-track="serpents-path">Serpent's Path</button>
<button class="track-btn" data-track="grand-colosseum">Grand Colosseum</button>
```

**Event Handler:**
- Removes 'active' class from all buttons
- Adds 'active' to clicked button
- Updates `currentTrackId`
- Calls `initializeTrack(trackId)`

#### Exit Button (client.js:248-254, index.html:41)

**Functionality:**
- Sends 'exitToLobby' message to server
- Sets local gameState to 'lobby'
- Updates UI
- Server closes connection and removes player

#### Notifications (client.js:266-273, styles.css:250-278)

**Display System:**
```javascript
function showNotification(message) {
  // Shows green notification at top
  // Auto-hides after 3 seconds
  // Slide-down animation
}
```

## Making Common Changes

### 1. Add a New Track

**Client (client.js:54-131):**
```javascript
'your-track-id': {
  name: 'Your Track Name',
  width: 2000,
  height: 2000,
  outerWalls: [
    // Define boundary walls
  ],
  checkpoints: [
    // Define checkpoint positions with index
  ],
  spawnPositions: [
    // Define 4 spawn positions
  ]
}
```

**Server (server.js:17-42):**
```javascript
'your-track-id': {
  spawnPositions: [
    // Match client spawn positions
  ]
}
```

**HTML (index.html:15-19):**
```html
<button class="track-btn" data-track="your-track-id">Your Track Name</button>
```

### 2. Modify Jump Parameters

**Adjust in client.js:246-247:**
```javascript
const jumpStrength = 12;  // Higher = higher jump
const gravity = 0.6;      // Higher = faster fall
```

### 3. Change Bounce Behavior

**Adjust in client.js:371, 49:**
```javascript
const bounceStrength = 5;     // Initial velocity
let bounceDecay = 0.85;       // Velocity retention (0-1)
```

### 4. Modify Auto-Respawn Timers

**Stuck timer (client.js:400):**
```javascript
if (stuckTimer > 2000) { /* change 2000 to desired ms */ }
```

**Off-screen timer (client.js:426):**
```javascript
if (offScreenTimer > 1000) { /* change 1000 to desired ms */ }
```

### 5. Adjust Turn Sensitivity

**In client.js:245:**
```javascript
const turnSpeed = 0.025;  // Lower = less sensitive
```

### 6. Change Number of Laps

**Client (client.js:333):**
```javascript
if (currentLap > 3) {  // Change 3 to desired laps
```

**Client display logic (client.js:535):**
```javascript
} else if (currentLap >= 3) {  // Update both conditions
```

**HTML (index.html:37):**
```html
<div id="lapCounter">Lap: <span id="currentLap">0</span>/3</div>
```

### 7. Add More Players

**Server (server.js:15):**
```javascript
const MAX_PLAYERS = 4;  // Increase as needed
```

**Server (server.js:59):**
```javascript
const colors = ['#FF4444', '#4444FF', '#44FF44', '#FFFF44', '#FF44FF', ...];
```

**All tracks' spawn positions:**
```javascript
spawnPositions: [
  // Add more positions for additional players
]
```

### 8. Customize Checkpoint Appearance

**Main view (client.js:503-552):**
- Change colors in fillStyle assignments
- Modify pulse animation speed (Date.now() / 500)
- Adjust border thickness (lineWidth)

**Minimap (client.js:677-709):**
- Same modifications for minimap consistency

### 9. Modify Camera Settings

**Smoothness (client.js:24):**
```javascript
smoothing: 0.1  // 0 = instant, 1 = no movement
```

**Canvas size (client.js:5-8):**
```javascript
canvas.width = 800;   // Viewport width
canvas.height = 600;  // Viewport height
```

### 10. Change Player Car Appearance

**Size (client.js:589):**
```javascript
ctx.fillRect(-15, -8, 30, 16);  // x, y, width, height
```

**Jump visual effects (client.js:567-586, 584):**
```javascript
const shadowScale = Math.max(0.2, 1 - (jumpHeight / 100));
const jumpScale = isPlayerJumping ? 1 + (jumpHeight / 200) : 1;
```

## Game State Flow

```
┌─────────┐  Select Track   ┌─────────┐  Start Race   ┌───────────┐
│  LOBBY  │ ─────────────> │  LOBBY  │ ───────────> │ COUNTDOWN │
│         │  Track Buttons  │ (Ready) │               └───────────┘
└─────────┘                 └─────────┘                     │
     ▲                                                       │
     │                                                       │ 3..2..1..GO!
     │ Exit                                                  ▼
     │ to Lobby                                        ┌───────────┐
     │                                                 │  RACING   │
     └─────────────────────────────────────────────── └───────────┘
                                                             │
                                                             │ Finish 3 laps
                                                             ▼
                                                       ┌───────────┐
                                                       │  RESULTS  │
                                                       └───────────┘
                                                             │
                                                             │ Return
                                                             ▼
                                                       ┌─────────┐
                                                       │  LOBBY  │
                                                       └─────────┘
```

## Performance Optimization

### Current Implementation

- **Client Update Rate**: 60 FPS (requestAnimationFrame)
- **Network Updates**: Every frame during racing
- **Server Broadcast**: On every player update
- **Jump Physics**: Calculated per frame
- **Bounce Physics**: Calculated per frame
- **Respawn Checks**: Every 100ms

### Optimization Opportunities

1. **Throttle Network Updates**
   - Send updates every 50ms instead of every frame
   - Reduces bandwidth significantly

2. **Client-Side Prediction**
   - Interpolate other players' positions
   - Smooth out network jitter

3. **Spatial Partitioning**
   - Only check nearby walls for collision
   - Improves performance on large tracks

4. **Delta Compression**
   - Only send changed values
   - Reduce message size

5. **Object Pooling**
   - Reuse objects instead of creating new ones
   - Reduces garbage collection

## Debugging

### Common Issues

**Tracks not loading:**
- Check `currentTrackId` matches keys in `tracks` object
- Verify `initializeTrack()` is called
- Check console for errors

**Jump not working:**
- Verify `gameState === 'racing'`
- Check `isJumping` and `jumpHeight` states
- Ensure space key handler is registered

**Bounce feels wrong:**
- Check `bounceStrength` and `bounceDecay` values
- Verify collision detection is working
- Log bounce velocity values

**Respawn issues:**
- Check timer thresholds (2000ms stuck, 1000ms off-screen)
- Verify last checkpoint index calculation
- Test track boundary definitions

**Multiplayer sync issues:**
- Check WebSocket connection status
- Verify server is broadcasting updates
- Check network tab for WebSocket frames

### Debug Helpers

Add these to client.js for debugging:

```javascript
// Visualize jump state
console.log('Jump:', { isJumping, jumpHeight, jumpVelocity });

// Show bounce velocity
console.log('Bounce:', { isBouncing, bounceVelocityX, bounceVelocityY });

// Display respawn timers
console.log('Timers:', { stuckTimer, offScreenTimer });

// Track selection
console.log('Current track:', currentTrackId, tracks[currentTrackId].name);

// Checkpoint progress
console.log('Checkpoint:', currentCheckpoint, 'Lap:', currentLap);
```

## Future Enhancement Ideas

### Gameplay
- Custom lap counts
- Power-ups (speed boosts, shields)
- Time trials with ghosts
- Track editor
- Tournaments and brackets
- Vehicle customization
- Multiple vehicle types

### Technical
- Room/lobby system for multiple games
- Spectator mode
- Replay system
- Mobile touch controls
- Gamepad support
- Server-authoritative physics
- Anti-cheat measures

### Visual
- Particle effects (dust, sparks, tire marks)
- Animated track elements
- Better car sprites/models
- Track decorations
- Weather effects
- Day/night cycles

### Networking
- Lag compensation
- Server reconciliation
- Regional servers
- Matchmaking system

## Testing

### Local Testing
```bash
npm start
# Open multiple browser windows to localhost:3000
# Test track selection
# Test jump mechanics
# Test all three tracks
# Test exit to lobby
# Test mid-race joining
```

### Feature Testing Checklist

- [ ] Track selection works
- [ ] All three tracks load correctly
- [ ] Jump works on all tracks
- [ ] Wall bounce feels smooth
- [ ] Stuck respawn triggers correctly
- [ ] Off-screen respawn works
- [ ] Exit to lobby doesn't crash
- [ ] Mid-race joining shows notification
- [ ] Minimap updates correctly
- [ ] Lap counter updates properly
- [ ] Finish line text changes correctly

## Deployment

### Heroku
```bash
echo "web: node server.js" > Procfile
heroku create your-app-name
git push heroku main
```

### Environment Variables
```javascript
const PORT = process.env.PORT || 3000;
```

## Code Quality

### Architecture Principles
- Separation of concerns (client vs server)
- Event-driven communication
- State management per game instance
- Modular track system
- Reusable physics components

### Best Practices Implemented
- WebSocket for real-time communication
- Smooth animations with requestAnimationFrame
- Graceful error handling
- Auto-reconnection on disconnect
- Responsive UI updates
- Consistent naming conventions

---

**Last Updated:** 2025-12-12
**Version:** 2.0.0
**Major Features:** Multi-track system, jump mechanics, auto-respawn, mid-race joining
