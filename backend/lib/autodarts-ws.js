const WebSocket = require('ws');
const axios = require('axios');

const AUTODARTS_WS_URL = 'wss://api.autodarts.io/ms/v0/subscribe';
const AUTODARTS_BOARDS_URL = 'https://api.autodarts.io/bs/v0/boards/';

class AutodartsWebSocket {
    constructor(auth, boardId, onEventCallback) {
        this.auth = auth;
        this.boardId = boardId;
        this.onEventCallback = onEventCallback; // Function asking server to emit to frontend
        this.ws = null;
        this.currentMatchId = null;
        this.lastState = null;
        this.reconnectAttempts = 0;
    }

    async connect() {
        try {
            const token = await this.auth.ensureValidToken();
            console.log('🔌 [WS] Connecting to Autodarts...');

            this.ws = new WebSocket(AUTODARTS_WS_URL, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            this.ws.on('open', () => this.onOpen());
            this.ws.on('message', (data) => this.onMessage(data));
            this.ws.on('error', (err) => console.error('❌ [WS] Error:', err.message));
            this.ws.on('close', () => this.onClose());

        } catch (error) {
            console.error('❌ [WS] Connection setup failed:', error.message);
            this.scheduleReconnect();
        }
    }

    async onOpen() {
        console.log('✅ [WS] Connected');
        this.reconnectAttempts = 0;

        // Subscribe to board events to detect match start/stop
        this.subscribe('autodarts.boards', `${this.boardId}.matches`);

        // Check for active match immediately
        this.checkForActiveMatch();
    }

    async checkForActiveMatch() {
        try {
            const token = await this.auth.ensureValidToken();
            const response = await axios.get(`${AUTODARTS_BOARDS_URL}${this.boardId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.data.matchId) {
                console.log(`📍 Found active match: ${response.data.matchId}`);
                this.listenToMatch(response.data.matchId);
            }
        } catch (err) {
            console.error('Failed to check active match:', err.message);
        }
    }

    onMessage(dataRaw) {
        try {
            const msg = JSON.parse(dataRaw.toString());
            console.log(`📨 [WS] Received message on channel: ${msg.channel}, type: ${msg.type}`);
            if (msg.channel === 'autodarts.boards') {
                this.handleBoardEvent(msg.data);
            } else if (msg.channel === 'autodarts.matches') {
                this.handleMatchEvent(msg.data);
            } else {
                console.log(`ℹ️  [WS] Unhandled channel: ${msg.channel}`, msg);
            }
        } catch (e) {
            console.error('Message parse error:', e.message);
            console.error('Raw data:', dataRaw.toString().substring(0, 200));
        }
    }

    handleBoardEvent(data) {
        console.log(`🎯 [Board] Event: ${data.event}`);
        if (data.event === 'start') {
            this.listenToMatch(data.id);
        } else if (data.event === 'finish' || data.event === 'delete') {
            this.stopListening();
        }
    }

    handleMatchEvent(data) {
        console.log(`🎮 [Match] Received match state update`);
        console.log(`📋 [Match] Data structure:`, JSON.stringify(data, null, 2).substring(0, 500));
        // Enrich data with Gravatar images if email is present
        if (data && data.players && Array.isArray(data.players)) {
            console.log(`👥 [Match] Processing ${data.players.length} players`);
            data.players = data.players.map(p => {
                let image = p.image || p.photoUrl || p.avatarUrl;
                if (!image && p.email) {
                    const md5 = require('md5');
                    const hash = md5(p.email.trim().toLowerCase());
                    image = `https://www.gravatar.com/avatar/${hash}?d=mp`;
                }
                return { ...p, image };
            });
        }

        this.lastState = data;
        console.log(`🔄 [Match] Emitting autodarts_state to frontend`);
        this.onEventCallback('autodarts_state', data);
    }

    listenToMatch(matchId) {
        if (this.currentMatchId === matchId) return;
        this.currentMatchId = matchId;
        console.log(`👂 Listening to match ${matchId}`);
        this.subscribe('autodarts.matches', `${matchId}.state`);

        // Notify frontend we have a match (even if no state yet)
        this.onEventCallback('match_start', { id: matchId });
    }

    stopListening() {
        if (this.currentMatchId) {
            console.log(`🛑 Stopped listening to ${this.currentMatchId}`);
            this.unsubscribe('autodarts.matches', `${this.currentMatchId}.state`);
            this.currentMatchId = null;
            this.lastState = null;
            this.onEventCallback('match_end', {});
        }
    }

    subscribe(channel, topic) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ channel, type: 'subscribe', topic }));
        }
    }

    unsubscribe(channel, topic) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ channel, type: 'unsubscribe', topic }));
        }
    }

    onClose() {
        console.log('🔌 [WS] Closed');
        this.scheduleReconnect();
    }

    scheduleReconnect() {
        setTimeout(() => {
            console.log('🔄 [WS] Reconnecting...');
            this.connect();
        }, 5000 * (this.reconnectAttempts + 1));
        this.reconnectAttempts++;
    }
}

module.exports = AutodartsWebSocket;
