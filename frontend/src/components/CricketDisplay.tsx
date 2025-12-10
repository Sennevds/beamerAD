import React, { useMemo } from 'react';
import type { MaskConfig } from './Mask';
import { OrbitEngine } from '../utils/OrbitEngine';

interface Player {
    name: string;
    score: number;
    isCurrentPlayer: boolean;
    marks?: Record<string, number>; // Segment -> Count (0-3)
    mpr?: number;
    image?: string;
}

interface CricketDisplayProps {
    players: Player[];
    cricketState: any; // Raw cricket state from backend
    maskConfig: MaskConfig;
}

const SEGMENTS = [20, 19, 18, 17, 16, 15, 25];

// --- Components ---

const CricketMarks: React.FC<{ count: number, closed: boolean }> = ({ count, closed }) => {
    if (count === 0) return <div className="w-8 h-8" />;

    return (
        <div className={`w-8 h-8 flex items-center justify-center font-ultra-bold text-2xl ${closed ? 'text-proj-cricket-closed' : 'text-proj-cricket-open'}`}>
            {count === 1 && '/'}
            {count === 2 && 'X'}
            {count >= 3 && (
                <div className="w-7 h-7 rounded-full border-3 border-proj-cricket-closed bg-proj-cricket-closed flex items-center justify-center">
                    <div className="w-4 h-4 bg-proj-text-primary rounded-full" />
                </div>
            )}
        </div>
    );
};

const PlayerWidget: React.FC<{ player: Player, marks: (seg: number) => number, style: React.CSSProperties }> = ({ player, marks, style }) => {
    return (
        <div
            style={style}
            className={`
                absolute flex flex-col bg-proj-cricket-bg rounded-2xl border-5 shadow-glow overflow-hidden
                ${player.isCurrentPlayer ? 'border-proj-border-active shadow-card-active z-30 scale-110' : 'border-proj-border-normal z-10'}
            `}
        >
            {/* Header */}
            <div className={`flex items-center gap-3 p-4 border-b-5 border-proj-border-normal ${player.isCurrentPlayer ? 'bg-proj-card-secondary' : 'bg-proj-card-accent'}`}>
                <img
                    src={player.image || "https://ui-avatars.com/api/?name=" + player.name}
                    className="w-14 h-14 rounded-full border-3 border-proj-border-normal bg-proj-bg object-cover"
                    alt={player.name}
                />
                <div className="flex-1 min-w-0">
                    <div className="text-lg font-ultra-bold uppercase truncate text-proj-text-inverse">{player.name}</div>
                    <div className="text-sm font-bold text-proj-text-accent">MPR: {player.mpr?.toFixed(1) || '0.0'}</div>
                </div>
                <div className="text-5xl font-ultra-bold text-proj-text-inverse bg-proj-score-bg text-proj-score-text px-3 py-1 rounded-lg">{player.score}</div>
            </div>

            {/* Marks Grid */}
            <div className="flex-1 flex flex-col p-3 gap-2">
                {SEGMENTS.map(seg => {
                    const count = marks(seg);
                    const closed = count >= 3;

                    return (
                        <div key={seg} className="flex items-center justify-center gap-4 bg-proj-card-secondary rounded-lg px-3 py-2 border-2 border-proj-border-normal">
                            <div className="font-ultra-bold text-proj-text-inverse text-xl w-8 text-center">{seg === 25 ? 'B' : seg}</div>
                            <CricketMarks count={count} closed={closed} />
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export const CricketDisplay: React.FC<CricketDisplayProps> = ({ players, cricketState, maskConfig }) => {
    // Helper to get marks safely
    const getMarks = (segment: number, playerIndex: number) => {
        if (!cricketState || !cricketState.players || !cricketState.players[playerIndex]) return 0;
        const p = players[playerIndex];
        if (p.marks) return p.marks[segment.toString()] || 0;
        return 0;
    };

    const layout = useMemo(() => {
        const engine = new OrbitEngine(maskConfig);
        return engine.computeCricketLayout(players.length);
    }, [maskConfig, players.length]);

    return (
        <div className="w-full h-full relative font-sans overflow-hidden">
            {players.map((p, i) => {
                const pos = layout[i] || { x: 50, y: 50, scale: 1, rotation: 0 };

                const style: React.CSSProperties = {
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                    width: 'clamp(200px, 18vw, 250px)',

                    // We use the rotation from the engine, or default 0.
                    // Adding a slight perspective or tilt could be cool?
                    transform: `translate(-50%, -50%) scale(${pos.scale}) rotate(${pos.rotation || 0}deg)`,
                    transformOrigin: 'center center',

                    // Smooth, spring-like transition for creative feel
                    transition: 'all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)',
                };

                return (
                    <PlayerWidget
                        key={i}
                        player={p}
                        marks={(s) => getMarks(s, i)}
                        style={style}
                    />
                );
            })}
        </div>
    );
};

export default CricketDisplay;
