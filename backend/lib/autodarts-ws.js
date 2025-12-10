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

        // Transform Autodarts API response to frontend-friendly format
        const transformedState = this.transformMatchData(data);

        this.lastState = transformedState;
        console.log(`🔄 [Match] Emitting autodarts_state to frontend`);
        console.log(`📋 [Match] Transformed data:`, JSON.stringify(transformedState, null, 2).substring(0, 300));
        this.onEventCallback('autodarts_state', transformedState);
    }

    transformMatchData(data) {
        if (!data) return null;

        // Extract basic game info
        const gameMode = data.variant === 'Cricket' ? 'Cricket' : 'X01';
        const baseScore = data.settings?.baseScore || 501;
        const gameVariant = `${baseScore}`;

        // Get current player index
        const currentPlayerIndex = data.player || 0;

        // Transform players array
        const players = (data.players || []).map((p, index) => {
            // Get player name
            const name = p.name || p.user?.name || 'Unknown';

            // Get avatar - try multiple sources
            let image = p.image;
            if (!image) image = p.user?.avatarUrl;
            if (!image) image = p.avatarUrl;
            if (!image) {
                const md5 = require('md5');
                const hash = md5(name.trim().toLowerCase());
                image = `https://www.gravatar.com/avatar/${hash}?d=mp`;
            }

            // Get stats from the stats array
            const stats = data.stats && data.stats[index];
            const legStats = stats?.legStats || {};

            // For X01: calculate remaining score (baseScore - points thrown)
            // legStats.score is the points thrown in this leg, so remaining = baseScore - points thrown
            const remainingScore = baseScore - (legStats.score || 0);

            return {
                name,
                score: remainingScore,
                isCurrentPlayer: index === currentPlayerIndex,
                average: legStats.average || 0,
                checkoutPercentage: legStats.checkoutPercent || 0,
                image
            };
        });

        // Get current turn score and throws
        const currentTurn = data.turns && data.turns.length > 0
            ? data.turns[data.turns.length - 1]
            : null;

        const currentTurnScore = currentTurn?.points || data.turnScore || 0;

        // Transform throws
        const currentThrows = (currentTurn?.throws || []).map(t => ({
            segment: t.segment?.number || 25,
            multiplier: t.segment?.multiplier || 1
        }));

        console.log(`👥 [Match] Transformed: ${players.length} players, current player: ${currentPlayerIndex}, current turn score: ${currentTurnScore}`);

        return {
            gameMode,
            gameVariant,
            players,
            status: data.finished ? 'finished' : 'playing',
            matchId: data.id,
            currentTurnScore,
            currentThrows
        };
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
