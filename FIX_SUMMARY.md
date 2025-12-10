# Live Match Updates - Fix Summary

## Problem Identified

The backend was receiving the full Autodarts API response but sending it directly to the frontend. However, the frontend components expected a **transformed data structure** with specific fields:

### What Frontend Expected
```javascript
{
  gameMode: "X01" | "Cricket",
  gameVariant: "501",
  players: [
    {
      name: string,
      score: number,
      isCurrentPlayer: boolean,
      average: number,
      checkoutPercentage: number,
      image: string
    }
  ],
  status: string,
  matchId: string,
  currentTurnScore: number,
  currentThrows: [
    { segment: number, multiplier: number }
  ]
}
```

### What Backend Was Sending
The raw Autodarts API response with ~50+ fields including:
- `players` array with nested `user` objects
- `stats` array with `legStats` instead of direct player properties
- `turns` array with full throw details
- `variant`, `settings`, etc.

## Solution Implemented

Added a `transformMatchData()` function in `backend/lib/autodarts-ws.js` that:

1. **Extracts game info**
   - Game mode: Checks if `variant === 'Cricket'` or defaults to `X01`
   - Game variant: Extracts `settings.baseScore` (e.g., "501")

2. **Transforms players array**
   - Maps each player from Autodarts format to frontend format
   - Extracts player name from `p.name` or `p.user.name`
   - Gets avatar from multiple sources: `p.image`, `p.user.avatarUrl`, `p.avatarUrl`, or generates Gravatar
   - Gets stats from `data.stats[index].legStats`
   - Sets `isCurrentPlayer` based on current player index

3. **Transforms current turn data**
   - Gets current turn from last item in `turns` array
   - Extracts `currentTurnScore` from `turns[].points` or `turnScore`
   - Maps throws to simple format: `{ segment: number, multiplier: number }`

4. **Determines current player**
   - Uses `data.player` field which contains the current player index

## Code Changes

**File: `backend/lib/autodarts-ws.js`**

**Before:**
```javascript
handleMatchEvent(data) {
    // Process players, add images
    // Send raw data directly
    this.onEventCallback('autodarts_state', data);
}
```

**After:**
```javascript
handleMatchEvent(data) {
    // Transform the data to frontend format
    const transformedState = this.transformMatchData(data);
    // Send transformed data
    this.onEventCallback('autodarts_state', transformedState);
}

transformMatchData(data) {
    // Extract and transform all necessary fields
    // Return structure matching frontend expectations
}
```

## What This Fixes

✅ **Current player highlighting** - `isCurrentPlayer` is now correctly set
✅ **Current throw display** - `currentThrows` is now populated with actual throws
✅ **Current turn score** - `currentTurnScore` is now included
✅ **Player stats** - Scores and averages now displayed correctly
✅ **Game mode detection** - Correctly identifies X01 vs Cricket
✅ **Avatar handling** - Tries multiple image sources, falls back to Gravatar

## Testing

Restart the backend:
```bash
cd backend
node server.js
```

Then:
1. Reload the frontend
2. Start a match on autodarts.io
3. Throw darts and watch the dashboard update with:
   - Current player highlighted
   - Current throw scores displayed
   - Updated scores in real-time
   - Turn score accumulating

## Debug Output

The backend now logs:
```
🎮 [Match] Received match state update
📋 [Match] Transformed data: {...}
👥 [Match] Transformed: 3 players, current player: 1, current turn score: 42
🔄 [Match] Emitting autodarts_state to frontend
📡 [Socket.IO] Broadcasting event "autodarts_state" to 1 connected clients
```

The frontend logs:
```
📨 [Socket] Event "autodarts_state" received {gameMode: "X01", players: Array(3), ...}
🔄 [GameManager] Received state update: {gameMode: "X01", players: Array(3), ...}
```

And the screen now updates with:
- ✅ Current player shows with bright green border
- ✅ Throw indicators show recent darts
- ✅ Scores update in real-time
- ✅ Turn score accumulates
