# Autodarts Projector

A projection-mapping UI for Autodarts.

## Features
- **Projection Mapping**: Mask out your physical board and project the UI around it.
- **Real-time Scores**: Connects to Autodarts via WebSocket.
- **Cyberpunk UI**: High contrast, dark mode optimized for projectors.
- **Mock Mode**: Test the UI without playing a real match.

## Setup

1. **Backend**
   ```bash
   cd backend
   npm install
   ```
   
   Configure `.env`:
   ```
   AUTODARTS_EMAIL=your@email.com
   AUTODARTS_PASSWORD=yourpass
   AUTODARTS_BOARD_ID=yourboardid
   # Or use mock mode:
   MOCK_MODE=true
   ```

2. **Frontend**
   ```bash
   cd frontend
   npm install
   ```

## Running the App

1. Start the Backend:
   ```bash
   cd backend
   node server.js
   ```

2. Start the Frontend (in a new terminal):
   ```bash
   cd frontend
   npm run dev
   ```
   Open `http://localhost:5173`.

## Calibration
1. Open the App on your projector screen (F11 for Fullscreen).
2. Press **'c'** to enter **Calibration Mode**.
3. Drag the black circle to match your physical dartboard position.
4. Use `+` / `-` to resize the hole.
5. Press **'c'** again to save and hide controls.
