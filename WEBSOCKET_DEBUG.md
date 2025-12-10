# WebSocket Debugging Guide

## Issue: Not Receiving Live Match Updates

You see the 2 players initially but don't receive score/state updates from the live Autodarts match.

## What I've Added: Enhanced Logging

The following logging has been added to help diagnose the issue:

### Backend Changes (autodarts-ws.js)

1. **Message Reception** (line 67):
   - Logs every message received from Autodarts WebSocket
   - Shows channel and message type
   - Example: `📨 [WS] Received message on channel: autodarts.matches, type: update`

2. **Match Events** (lines 91, 94, 107):
   - Logs when match state is received
   - Shows player count
   - Confirms when data is emitted to frontend
   - Example: `🎮 [Match] Received match state update`

### Server Changes (server.js)

3. **Socket.IO Broadcasting** (line 66):
   - Logs each event broadcast to frontend
   - Shows connected client count
   - Example: `📡 [Socket.IO] Broadcasting event "autodarts_state" to 1 connected clients`

## How to Debug

### Step 1: Start the Backend
```bash
cd backend
node server.js
```

### Step 2: Watch for Connection Messages
Look for:
- ✅ `🚀 Proxy Server running on port 3000`
- ✅ `🔌 [WS] Connecting to Autodarts...`
- ✅ `✅ [WS] Connected`
- ✅ `📍 Found active match: <matchId>`
- ✅ `👂 Listening to match <matchId>`

### Step 3: Watch During Active Match
When playing darts, look for:
- 📨 `📨 [WS] Received message on channel: autodarts.matches`
- 🎮 `🎮 [Match] Received match state update`
- 👥 `👥 [Match] Processing 2 players`
- 📡 `📡 [Socket.IO] Broadcasting event "autodarts_state" to 1 connected clients`

### Step 4: Frontend Console
Open browser DevTools (F12) and watch the Console tab:
- Should see WebSocket connection messages
- Should see state updates being received

## Common Issues & Solutions

### Issue 1: Backend not connecting to Autodarts
**Symptoms:**
- No `✅ [WS] Connected` message
- No active match found

**Solutions:**
1. Check `.env` file:
   - `AUTODARTS_EMAIL` - correct?
   - `AUTODARTS_PASSWORD` - correct?
   - `AUTODARTS_BOARD_ID` - matches active board?
   - `AUTODARTS_CLIENT_ID` and `AUTODARTS_CLIENT_SECRET` - correct?

2. Verify active match:
   - Open https://autodarts.io
   - Start a new match
   - Confirm the board ID in your `.env` matches the active board

3. Check network:
   - Can your server reach `wss://api.autodarts.io`?
   - Is there a firewall blocking WebSocket connections?

### Issue 2: Connected but no messages received
**Symptoms:**
- ✅ `[WS] Connected` appears
- ❌ No `📨 [WS] Received message` logs
- ❌ No `🎮 [Match]` logs

**Solutions:**
1. Verify subscription:
   - Look for `👂 Listening to match <matchId>` in logs
   - If not appearing, the match subscription may not be working

2. Check if Autodarts is sending data:
   - Throw some darts on autodarts.io
   - Watch backend logs
   - You should see messages appearing

3. Verify WebSocket is still open:
   - Connection may have closed unexpectedly
   - Look for `🔌 [WS] Closed` messages
   - Check if reconnection messages appear

### Issue 3: Messages received but not reaching frontend
**Symptoms:**
- ✅ `🎮 [Match] Received match state update` appears
- ❌ `📡 [Socket.IO] Broadcasting` doesn't appear
- ❌ Frontend not updating

**Solutions:**
1. Check clientsCount:
   - If `0 connected clients`, frontend isn't connected to Socket.IO
   - Reload the frontend page
   - Check frontend WebSocket URL in vite.config.ts

2. Verify Socket.IO connection:
   - Frontend should show connection logs
   - Check that proxy is working in `vite.config.ts`

### Issue 4: Frontend receives data but doesn't update
**Symptoms:**
- ✅ `📡 [Socket.IO] Broadcasting event "autodarts_state"`
- ✅ Browser DevTools shows WebSocket messages
- ❌ Screen doesn't update with new scores

**Solutions:**
1. Check GameManager event listener:
   - Open `src/components/GameManager.tsx`
   - Verify `socket.on('autodarts_state', onState)` is setup
   - Verify `setState(data)` is being called

2. Check browser console for errors:
   - F12 → Console tab
   - Look for any red error messages
   - React errors will appear here

3. Verify component re-renders:
   - Check X01Display or CricketDisplay components
   - Data should be passed as `players` prop

## Quick Checklist

- [ ] Backend running: `node server.js`
- [ ] No errors in backend console
- [ ] `✅ [WS] Connected` message appears
- [ ] `📍 Found active match` appears
- [ ] Active match on autodarts.io
- [ ] Frontend page loaded
- [ ] No errors in browser console
- [ ] Throw a dart and check for `📨 [WS] Received message`
- [ ] Check for `🎮 [Match] Received match state update`
- [ ] Check for `📡 [Socket.IO] Broadcasting` with `1 connected clients`

## Additional Debugging

### Monitor Real-Time Logs
```bash
# Terminal 1: Run backend with detailed logging
cd backend
node server.js 2>&1 | grep -E "✅|❌|📨|🎮|📡|👂|🔌"
```

### Check Environment
```bash
# Verify env variables are loaded
cd backend
node -e "require('dotenv').config(); console.log(process.env.AUTODARTS_BOARD_ID);"
```

### Test WebSocket Directly
If you want to test the Autodarts WebSocket connection directly:
```bash
cd backend
node -e "
const ws = require('ws');
const token = 'YOUR_TOKEN_HERE';
const w = new ws('wss://api.autodarts.io/ms/v0/subscribe', {
  headers: { 'Authorization': \`Bearer \${token}\` }
});
w.on('open', () => console.log('✅ Connected'));
w.on('message', (m) => console.log('📨', m));
w.on('error', (e) => console.error('❌', e.message));
"
```

## Expected Flow

```
[Autodarts WebSocket]
    ↓ (match state updates)
[Backend autodarts-ws.js] onMessage()
    ↓ (logs: 📨, 🎮, 👥)
[Backend server.js] io.emit('autodarts_state')
    ↓ (logs: 📡)
[Frontend Socket.IO] receives event
    ↓
[GameManager.tsx] socket.on('autodarts_state', onState)
    ↓
[React State] setState(data)
    ↓
[X01Display/CricketDisplay] Re-render with new scores
```

## Still Not Working?

1. Share the complete backend console output (all logs from startup)
2. Check browser DevTools:
   - Network → WS tab
   - Look for connection to Socket.IO
   - Check if messages are flowing
3. Verify credentials work:
   - Login to https://autodarts.io manually
   - Confirm you can see your board
4. Check Docker/Network:
   - If using Docker, ensure ports are mapped correctly
   - If remote, check firewall rules
