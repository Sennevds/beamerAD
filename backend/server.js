const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const AutodartsAuth = require('./lib/autodarts-auth');
const AutodartsWebSocket = require('./lib/autodarts-ws');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all origins for local dev
        methods: ["GET", "POST"]
    }
});

// Credentials
const email = process.env.AUTODARTS_EMAIL;
const password = process.env.AUTODARTS_PASSWORD;
const boardId = process.env.AUTODARTS_BOARD_ID;
const clientId = process.env.AUTODARTS_CLIENT_ID || 'developer-darts-caller';
const clientSecret = process.env.AUTODARTS_CLIENT_SECRET;

// ---------------------------------------------------------
// Autodarts Logic
// ---------------------------------------------------------
let autodartsWs = null;
let mockMatch = null;

async function startAutodarts() {
    // MOCK MODE CHECK
    if (process.env.MOCK_MODE === 'true') {
        const mockType = process.env.MOCK_TYPE || 'X01';
        const mockPlayers = parseInt(process.env.MOCK_PLAYERS || '2', 10);
        console.log(`⚠️  STARTING IN MOCK MODE (${mockType} - ${mockPlayers} Players)`);
        const MockMatch = require('./lib/mock-match');
        mockMatch = new MockMatch(mockType, mockPlayers);
        mockMatch.on('event', (event, data) => {
            io.emit(event, data);
        });
        mockMatch.start();
        return;
    }

    if (!email || !password || !boardId) {
        console.error("❌ Missing environment variables: AUTODARTS_EMAIL, AUTODARTS_PASSWORD, AUTODARTS_BOARD_ID");
        console.error("   (Or set MOCK_MODE=true)");
        return;
    }

    const auth = new AutodartsAuth(email, password, clientId, clientSecret);

    try {
        await auth.getToken();
        auth.startTokenRefreshTimer();

        // Initialize WS with a callback to send data to frontend
        autodartsWs = new AutodartsWebSocket(auth, boardId, (event, data) => {
            // Relay to all connected frontend clients
            console.log(`📡 [Socket.IO] Broadcasting event "${event}" to ${io.engine.clientsCount} connected clients`);
            io.emit(event, data);
        });

        await autodartsWs.connect();

    } catch (error) {
        console.error("Failed to start Autodarts connection:", error.message);
        setTimeout(startAutodarts, 10000); // Retry in 10s
    }
}

startAutodarts();

// ---------------------------------------------------------
// Socket.IO (Frontend Connection)
// ---------------------------------------------------------
io.on('connection', (socket) => {
    console.log('💻 Frontend connected:', socket.id);

    // Send current state if available
    if (autodartsWs && autodartsWs.lastState) {
        socket.emit('autodarts_state', autodartsWs.lastState);
    }
    // Also send mock state if active
    if (mockMatch && mockMatch.active) {
        mockMatch.emitState(); // Trigger a re-emit for the new client
    }

    socket.on('disconnect', () => {
        console.log('💻 Frontend disconnected:', socket.id);
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`🚀 Proxy Server running on port ${PORT}`);
});
