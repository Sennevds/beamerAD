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
    if (count === 0) return <div className="w-6 h-6" />;

    return (
        <div className={`w-6 h-6 flex items-center justify-center font-bold text-lg ${closed ? 'text-ad-green' : 'text-white'}`}>
            {count === 1 && '/'}
            {count === 2 && 'X'}
            {count >= 3 && (
                <div className="w-5 h-5 rounded-full border-2 border-ad-green flex items-center justify-center">
                    <div className="w-3 h-3 bg-ad-green rounded-full opacity-50" />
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
                absolute flex flex-col bg-[#243b61]/90 backdrop-blur-md rounded-2xl border border-slate-500/30 shadow-2xl overflow-hidden
                ${player.isCurrentPlayer ? 'ring-4 ring-ad-green/40 border-ad-green z-30 scale-105' : 'z-10 opacity-90'}
            `}
        >
            {/* Header */}
            <div className={`flex items-center gap-3 p-3 border-b border-slate-600/50 ${player.isCurrentPlayer ? 'bg-slate-800/80' : 'bg-slate-800/40'}`}>
                <img
                    src={player.image || "https://ui-avatars.com/api/?name=" + player.name}
                    className="w-10 h-10 rounded-full border border-slate-500 bg-slate-800 object-cover"
                    alt={player.name}
                />
                <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold uppercase truncate text-slate-200">{player.name}</div>
                    <div className="text-xs font-mono text-slate-400">MPR: {player.mpr?.toFixed(1) || '0.0'}</div>
                </div>
                <div className="text-3xl font-bold text-white">{player.score}</div>
            </div>

            {/* Marks Grid */}
            <div className="flex-1 flex flex-col p-2 gap-1">
                {SEGMENTS.map(seg => {
                    const count = marks(seg);
                    const closed = count >= 3;

                    return (
                        <div key={seg} className="flex items-center justify-center gap-4 bg-slate-900/40 rounded px-2 py-1">
                            <div className="font-bold text-slate-400 w-6 text-center">{seg === 25 ? 'B' : seg}</div>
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
