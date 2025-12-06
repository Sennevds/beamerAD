const EventEmitter = require('events');
const md5 = require('md5');

class MockMatch extends EventEmitter {
    constructor(type = 'X01', playerCount = 2) {
        super();
        this.type = type; // 'X01' or 'Cricket'
        this.active = false;
        this.interval = null;
        this.matchId = 'mock-match-' + Date.now();

        // Generate Players
        this.players = [];
        const names = ['Senne', 'Guest', 'Phil', 'Michael', 'Peter', 'Gerwyn', 'Luke', 'Rob'];

        for (let i = 0; i < playerCount; i++) {
            this.players.push({
                name: names[i] || `Player ${i + 1}`,
                email: i === 0 ? 'senne@example.com' : '' // Only first one gets real gravatar for demo
            });
        }

        // Specific Game State
        if (this.type === 'Cricket') {
            this.initCricket();
        } else {
            this.initX01();
        }

        this.currentPlayerIdx = 0;
        this.throws = [];
    }

    initX01() {
        this.players.forEach(p => {
            p.score = 501;
            p.legs = 0;
        });
        this.turnScore = 0;
    }

    initCricket() {
        this.players.forEach(p => {
            p.score = 0;
            p.mpr = 2.5;
            p.marks = {}; // segment -> count
        });
        // For >2 players, tracking marks gets complex in this simple mock
        // We will just init simple structure
        this.cricketSegments = {
            '20': new Array(this.players.length).fill(0),
            '19': new Array(this.players.length).fill(0),
            '18': new Array(this.players.length).fill(0),
            '17': new Array(this.players.length).fill(0),
            '16': new Array(this.players.length).fill(0),
            '15': new Array(this.players.length).fill(0),
            '25': new Array(this.players.length).fill(0)
        };
    }

    start() {
        this.active = true;
        console.log(`🤖 [Mock] Starting mock ${this.type} match with ${this.players.length} players...`);
        this.emit('event', 'match_start', { id: this.matchId });
        this.emitState();

        this.interval = setInterval(() => {
            this.throwDart();
        }, 1000);
    }

    stop() {
        this.active = false;
        if (this.interval) clearInterval(this.interval);
        this.emit('event', 'match_end', {});
    }

    throwDart() {
        if (this.throws.length >= 3) {
            this.nextTurn();
            return;
        }

        if (this.type === 'Cricket') {
            this.throwCricket();
        } else {
            this.throwX01();
        }
    }

    throwX01() {
        const multipliers = [1, 1, 1, 1, 2, 3];
        const segments = [20, 19, 18, 5, 1, 25];
        const mult = multipliers[Math.floor(Math.random() * multipliers.length)];
        const seg = segments[Math.floor(Math.random() * segments.length)];
        const score = mult * seg;

        this.throws.push({ segment: seg, multiplier: mult, score });
        this.turnScore += score;
        this.emitState();
    }

    throwCricket() {
        const segments = [20, 19, 18, 17, 16, 15, 25];
        const multipliers = [1, 1, 1, 1, 2, 3];

        const seg = segments[Math.floor(Math.random() * segments.length)];
        let mult = multipliers[Math.floor(Math.random() * multipliers.length)];
        if (seg === 25 && mult === 3) mult = 2;

        const pIdx = this.currentPlayerIdx;

        // Simplified Logic for N players
        // Just fill own marks and score points if own closed
        // In real cricket, you only score if NOT closed by ALL opponents. 
        // We will simplify to: if I have 3 marks, I score.
        // This is "Cut Throat" inverted or just standard without strict blocking check for this mock

        let currentMarks = this.cricketSegments[seg][pIdx];
        let newMarks = mult;

        const needed = 3 - currentMarks;
        if (needed > 0) {
            const added = Math.min(newMarks, needed);
            this.cricketSegments[seg][pIdx] += added;
            newMarks -= added;
        }

        if (newMarks > 0) {
            this.players[pIdx].score += (newMarks * seg);
        }

        this.throws.push({ segment: seg, multiplier: mult, score: 0 });
        this.emitState();
    }

    nextTurn() {
        if (this.type === 'X01') {
            this.players[this.currentPlayerIdx].score -= this.turnScore;
            if (this.players[this.currentPlayerIdx].score < 0) {
                this.players[this.currentPlayerIdx].score += this.turnScore;
            }
            this.turnScore = 0;
        }

        this.throws = [];
        this.currentPlayerIdx = (this.currentPlayerIdx + 1) % this.players.length;
        this.emitState();
    }

    getAvatarUrl(email) {
        if (!email) return null;
        const hash = md5(email.trim().toLowerCase());
        return `https://www.gravatar.com/avatar/${hash}?d=mp`;
    }

    emitState() {
        let state = {
            matchId: this.matchId,
            gameVariant: this.type,
            gameMode: this.type,
            status: 'in-progress',
            currentThrows: this.throws,
            players: this.players.map((p, i) => ({
                name: p.name,
                score: p.score,
                isCurrentPlayer: i === this.currentPlayerIdx,
                image: this.getAvatarUrl(p.email),
                ...(this.type === 'X01' ? { average: 60.5, legsWon: p.legs } : { mpr: p.mpr })
            }))
        };

        if (this.type === 'X01') {
            state.currentTurnScore = this.turnScore;
        } else {
            state.cricketState = {
                segments: this.cricketSegments
            };
        }

        this.emit('event', 'autodarts_state', state);
    }
}

module.exports = MockMatch;
