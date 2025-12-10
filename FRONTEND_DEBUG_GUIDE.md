# Frontend WebSocket Debugging Guide

## What Was Added

Enhanced logging has been added to the frontend to help diagnose the issue with live score updates not appearing.

### New Logging Points

#### 1. Socket Connection (socket.ts)
- **🟢 [Socket] Connected to backend** - When WebSocket connects
- **🔴 [Socket] Disconnected from backend** - When WebSocket disconnects
- **📨 [Socket] Event received** - Every incoming socket event

#### 2. GameManager Component (GameManager.tsx)
- **🔗 [GameManager] Connected to socket** - Socket connects
- **🔗 [GameManager] Disconnected from socket** - Socket disconnects
- **🔄 [GameManager] Received state update** - New match state received

## How to Test

### Step 1: Open Developer Tools
Press **F12** in the browser and go to the **Console** tab

### Step 2: Reload the Page
You should see:
```
🟢 [Socket] Connected to backend
   Socket ID: <some-id>
```

### Step 3: Verify Backend Connection
Check that you see:
```
💻 Frontend connected: <socket-id>
```
in the **backend console**

### Step 4: Start a Match on Autodarts
1. Go to https://autodarts.io
2. Start playing darts

### Step 5: Watch for Updates

#### In Backend Console
You should see (every time you throw):
```
📨 [WS] Received message on channel: autodarts.matches, type: undefined
🎮 [Match] Received match state update
📋 [Match] Data structure: {...}
👥 [Match] Processing 2 players
🔄 [Match] Emitting autodarts_state to frontend
📡 [Socket.IO] Broadcasting event "autodarts_state" to 1 connected clients
```

#### In Browser Console
You should see (every time you throw):
```
📨 [Socket] Event "autodarts_state" received {...}
🔄 [GameManager] Received state update: {...}
```

#### On Screen
The scores should update in real-time as you throw darts.

## Troubleshooting Flowchart

```
Does the screen show 2 players?
├─ NO → Frontend not connected to backend
│       → Check 🟢 [Socket] Connected in console
│       → Check 💻 Frontend connected in backend
│
└─ YES → Frontend connected
         │
         When you throw a dart:
         ├─ No console logs appear?
         │  └─ WebSocket connection lost or not sending data
         │
         ├─ 📨 [Socket] Event appears in browser console?
         │  ├─ YES: Event is received but not handled
         │  │       Check 🔄 [GameManager] Received state update
         │  │
         │  └─ NO: Event not being sent from backend
         │         Check backend logs for 📨 [WS] Received message
         │
         └─ 🔄 [GameManager] Received state update appears?
            ├─ YES: Data is received but screen not updating
            │       Check if game mode is correct (X01 vs Cricket)
            │       Check React DevTools for state changes
            │
            └─ NO: State not triggering in GameManager
                   Re-mount the component
                   Check for errors in console
```

## Expected Message Flow

When you throw a dart on autodarts.io:

**Backend:**
1. ✅ `📨 [WS] Received message on channel: autodarts.matches`
2. ✅ `🎮 [Match] Received match state update`
3. ✅ `📋 [Match] Data structure: {...}`
4. ✅ `👥 [Match] Processing 2 players`
5. ✅ `🔄 [Match] Emitting autodarts_state to frontend`
6. ✅ `📡 [Socket.IO] Broadcasting event "autodarts_state" to 1 connected clients`

**Frontend:**
1. ✅ `📨 [Socket] Event "autodarts_state" received {...}`
2. ✅ `🔄 [GameManager] Received state update: {...}`

**Screen:**
- Scores update

## Common Issues

### Issue 1: Events received in backend but not in browser console

**Symptom:**
- Backend shows `📡 [Socket.IO] Broadcasting`
- Browser console shows NO `📨 [Socket]` logs

**Cause:** WebSocket connection between frontend and backend is broken

**Solutions:**
1. Refresh the page
2. Check that `socket.io` is accessible:
   - Open DevTools Network tab
   - Filter by "socket.io"
   - Look for WebSocket connections
3. Check vite proxy in `frontend/vite.config.ts`:
   ```typescript
   proxy: {
       '/socket.io': {
           target: 'http://localhost:3000',
           ws: true
       }
   }
   ```

### Issue 2: Events NOT received in backend

**Symptom:**
- Backend shows NO `📨 [WS] Received message`
- Darts are being thrown on autodarts.io

**Cause:**
1. Match subscription not working
2. Wrong board ID
3. Autodarts WebSocket connection broken

**Solutions:**
1. Check `.env`:
   ```
   AUTODARTS_BOARD_ID=<correct-board-id>
   AUTODARTS_EMAIL=<your-email>
   AUTODARTS_PASSWORD=<your-password>
   ```

2. Verify active match:
   - Open https://autodarts.io
   - Confirm you're logged in
   - Start a new match
   - The board ID in `.env` must match

3. Check backend logs for connection:
   - Should see: `✅ [WS] Connected`
   - Should see: `📍 Found active match: <matchId>`
   - Should see: `👂 Listening to match <matchId>`

### Issue 3: Events received but screen not updating

**Symptom:**
- `🔄 [GameManager] Received state update` appears in browser console
- Score on screen doesn't change

**Cause:**
1. Data structure mismatch
2. Game mode not matching (X01 vs Cricket)
3. Component not re-rendering

**Solutions:**
1. Check the data structure in backend logs:
   - Look for `📋 [Match] Data structure:`
   - Verify it has the keys the frontend expects

2. Open React DevTools in browser:
   - Go to Components tab
   - Find GameManager component
   - Check the `state` prop
   - Verify it's being updated

3. Check for errors in console:
   - Any red error messages?
   - Check X01Display or CricketDisplay components

## Data Structure Check

The backend should be sending data like this:
```javascript
{
  "gameMode": "X01",
  "gameVariant": "501",
  "players": [
    {
      "name": "Player 1",
      "score": 501,
      "isCurrentPlayer": true,
      "average": 25.5,
      "checkoutPercentage": 75,
      "image": "https://..."
    },
    {
      "name": "Player 2",
      "score": 461,
      "isCurrentPlayer": false,
      "average": 24.0,
      "checkoutPercentage": 80,
      "image": "https://..."
    }
  ],
  "currentTurnScore": 40,
  "currentThrows": [
    { "segment": 20, "multiplier": 1 },
    { "segment": 20, "multiplier": 1 }
  ]
}
```

If the data structure looks wrong:
1. Check the Autodarts API response format
2. The backend's `lib/autodarts-ws.js` may need to transform the data

## Quick Test Checklist

- [ ] Browser shows 🟢 [Socket] Connected
- [ ] Backend shows 💻 Frontend connected
- [ ] Throw a dart on autodarts.io
- [ ] Backend shows 📨 [WS] Received message
- [ ] Backend shows 📡 [Socket.IO] Broadcasting
- [ ] Browser shows 📨 [Socket] Event received
- [ ] Browser shows 🔄 [GameManager] Received state update
- [ ] Screen updates with new scores

## Still Not Working?

1. **Share console output from both frontend and backend**
   - Start fresh
   - Reload frontend
   - Throw one dart
   - Share all console logs

2. **Check Network tab (DevTools)**
   - Go to Network tab
   - Filter by "WS"
   - Reload page
   - You should see a WebSocket connection to `/socket.io/`
   - Is it connected (101 Switching Protocols)?
   - Are messages flowing through it?

3. **Test with mock mode** (to rule out Autodarts API issues):
   - In `backend/.env`:
     ```
     MOCK_MODE=true
     MOCK_TYPE=X01
     MOCK_PLAYERS=2
     ```
   - Restart backend
   - You should see darts being thrown automatically
   - Frontend should update automatically

4. **Check if game mode matches**:
   - If using Cricket, make sure both are Cricket
   - If using X01, make sure both are X01
   - Mismatch causes component not to render correctly
