# Go Karts Go! 🏎️

A feature-rich browser-based multiplayer racing game where you compete against up to 3 other players on three unique tracks! Jump over obstacles, choose your circuit, and race to victory!

## Quick Start

1. **Start the server:**
   ```bash
   npm install
   npm start
   ```

2. **Open your browser:**
   Navigate to `http://localhost:3000`

3. **Select a track:**
   Choose from Speed Oval, Serpent's Path, or Grand Colosseum

4. **Invite friends:**
   Share the URL with up to 3 friends to race together!

5. **Start racing:**
   Click "Start Race" when all players are ready

## How to Play

### Controls

The game supports both arrow keys and WASD controls:

| Action | Arrow Keys | WASD | Other |
|--------|-----------|------|-------|
| Accelerate | ↑ Up | W | |
| Brake/Reverse | ↓ Down | S | |
| Steer Left | ← Left | A | |
| Steer Right | → Right | D | |
| Jump | | | Space Bar |

### Game Rules

1. **Track Selection**
   - Choose from 3 unique tracks in the lobby
   - All players race on the selected track
   - Each track has different size, shape, and difficulty

2. **Race Setup**
   - Wait in the lobby for other players to join (1-4 players total)
   - Each player is assigned a unique colored car
   - Select your preferred track
   - Click "Start Race" to begin the countdown

3. **The Race**
   - Complete **3 laps** around the circuit
   - Pass through all checkpoints **in order**
   - The **start/finish line** changes to show lap progress:
     - "START" - Before first crossing
     - "LAP 1" - After first crossing
     - "LAP 2" - After completing lap 1
     - "LAP 3" - After completing lap 2
     - "FINISH" - Final lap!
   - Next checkpoint glows **green** with pulsing animation
   - Future checkpoints shown in **blue**

4. **Advanced Mechanics**
   - **Jump**: Press Space to jump over obstacles
   - **Bounce**: Hitting walls bounces you back smoothly
   - **Auto-Respawn**: Stuck for 2 seconds? Auto-respawn at last checkpoint
   - **Off-Track Recovery**: Off-screen for 1 second? Auto-respawn nearby

5. **Winning**
   - Be the first to complete 3 laps
   - Your finish time and position are recorded
   - View final standings on the results screen

### The Three Tracks

#### 🏁 Speed Oval (2000x1500)
- **Style**: Fast and simple
- **Checkpoints**: 5
- **Best For**: Quick races and high speeds
- **Description**: A classic oval circuit perfect for competitive racing

#### 🐍 Serpent's Path (1500x2500)
- **Style**: Technical and winding
- **Checkpoints**: 7
- **Best For**: Skillful drivers who love turns
- **Description**: Tall, serpentine track with challenging S-curves

#### 🏛️ Grand Colosseum (2500x2500)
- **Style**: Epic and expansive
- **Checkpoints**: 7
- **Best For**: Long races with sweeping corners
- **Description**: Massive arena-style circuit for grand racing

### Track Features

- **Outer Boundaries**: Walls that bounce you back when hit
- **Checkpoints**: Must be passed through in sequence to count your lap
- **Start/Finish Line**: Gold line that shows current lap progress
- **Open Layout**: No inner obstacles - pure racing!

### Understanding the HUD

**Main View (During Race)**
- **Lap Counter**: Shows current lap out of 3
- **Speedometer**: Displays your current speed
- **Timer**: Race time since start
- **Exit Button**: Return to lobby (top-left, red)

**Minimap (Top Right)**
- Shows the entire track layout
- Your car is highlighted with a white ring
- Other players shown as colored dots
- **Checkpoint Colors**:
  - Gold: Start/finish line
  - Green (pulsing): Your next checkpoint
  - Blue: Future checkpoints
- White rectangle shows your current viewport

### Advanced Features

#### Jumping (Space Bar)
- Jump over obstacles and gaps
- Can rotate mid-air but can't change direction
- Visual effects: shadow shrinks, kart rises
- No collision with walls while airborne
- Strategic use for shortcuts and avoiding slowdowns

#### Wall Bouncing
- Hitting walls creates a smooth bounce-back effect
- Automatically pushes you away from collision
- Allows quick recovery without reversing
- Natural physics simulation

#### Auto-Respawn Systems

**Stuck Detection**
- Detects when you're pressing keys but not moving
- After 2 seconds: Auto-respawn at last checkpoint
- Useful when wedged in corners or glitched

**Off-Screen Detection**
- Monitors if you leave track boundaries
- After 1 second: Respawn at nearest safe point
- 100-pixel buffer from edges for turning room
- Maintains approximate position

#### Mid-Race Features

**Exit to Lobby**
- Red button in top-left during race
- Leave without ending race for others
- Return to lobby to select new track or wait

**Join Active Races**
- Players can join ongoing races
- Spawns at track's start position
- Green notification shown to existing players
- Up to 4 players can race simultaneously

### Tips for Success

1. **Choose Your Track**: Each track rewards different driving styles
2. **Master Jumping**: Use Space to clear obstacles and maintain speed
3. **Learn Checkpoints**: Green = next, Blue = future
4. **Use the Minimap**: Track opponents and find next checkpoint
5. **Bounce Recovery**: Don't panic when hitting walls - auto-bounce helps
6. **Practice Solo**: Start races alone to learn track layouts
7. **Watch Lap Indicator**: Start/finish line shows current lap

## Multiplayer

### Local Network Play

To race with friends on your local network:

1. Start the server on one computer
2. Find your local IP address:
   - Windows: Run `ipconfig` and look for IPv4 Address
   - Mac/Linux: Run `ifconfig` or `ip addr`
3. Share `http://YOUR_IP:3000` with friends on the same network
4. Everyone navigates to that URL in their browser
5. All players see the same track selection

### Internet Play

For playing over the internet, you'll need to:
- Set up port forwarding on your router (port 3000)
- Share your public IP address
- Or deploy to a cloud service (Heroku, AWS, etc.)

## Game Modes

### Solo Practice
- Start the race with just yourself
- Perfect for learning tracks
- Test jump timing and racing lines
- Race against your best time

### Multiplayer (2-4 Players)
- Compete in real-time with friends
- See everyone's position on minimap
- Rankings based on finish time
- Join races in progress

## Troubleshooting

### Can't see the lobby screen?
- Make sure you've refreshed the page (Ctrl+F5 / Cmd+Shift+R)
- Check that JavaScript is enabled in your browser
- Open browser console (F12) to check for errors

### Track not loading correctly?
- Refresh the page to reinitialize
- Try selecting a different track and back
- Check server console for errors

### Players can't connect?
- Verify the server is running (you should see "Server running on port 3000")
- Check firewall settings aren't blocking port 3000
- Ensure all players are using the correct URL
- Make sure game isn't full (max 4 players)

### Game feels laggy?
- Close other browser tabs
- Check your network connection
- Try hosting on a faster machine
- Reduce number of players

### Jump not working?
- Ensure you're in racing state (not lobby/countdown)
- Can only jump when on ground (not already jumping)
- Space bar might be captured by browser - try different browser

### Auto-respawn triggering incorrectly?
- Stuck detection: 2 seconds without movement while pressing keys
- Off-screen detection: 1 second outside track boundaries
- Both are working as designed for player convenience

## System Requirements

- **Browser**: Modern browser with HTML5 Canvas support
  - Chrome 90+
  - Firefox 88+
  - Safari 14+
  - Edge 90+
- **Node.js**: Version 14 or higher
- **Internet**: Required for multiplayer
- **Controls**: Keyboard (arrow keys, WASD, or Space)

## Features Overview

✅ Three unique racing tracks with different layouts
✅ Real-time multiplayer for up to 4 players
✅ Jump mechanic with mid-air rotation
✅ Smooth wall bounce physics
✅ Auto-respawn systems (stuck & off-screen)
✅ Minimap with checkpoint highlighting
✅ Lap-based racing (3 laps)
✅ Exit to lobby during races
✅ Join active races mid-game
✅ Player join notifications
✅ Smooth camera following
✅ Visual feedback for all actions

## Credits

Built with:
- HTML5 Canvas for rendering
- WebSockets for real-time multiplayer
- Node.js + Express for server
- Pure vanilla JavaScript - no game frameworks!

## License

This game is provided as-is for educational and entertainment purposes.

---

**Have fun racing! 🏁**

*Choose your track, master the jump, and become the champion!*
