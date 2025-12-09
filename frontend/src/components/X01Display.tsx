import React, { useMemo } from 'react';
import type { MaskConfig } from './Mask';
import { OrbitEngine } from '../utils/OrbitEngine';

interface Player {
    name: string;
    score: number;
    isCurrentPlayer: boolean;
    average?: number;
    legsWon?: number;
    checkoutPercentage?: number;
    image?: string;
}

interface X01DisplayProps {
    players: Player[];
    currentTurnScore: number;
    currentThrows: any[];
    maskConfig: MaskConfig;
}

// Stats Sub-component
const StatRow: React.FC<{ label: string, value: string, compact: boolean }> = ({ label, value, compact }) => (
    <div className="flex justify-between items-center text-slate-300">
        <span className={`text-slate-500 font-bold uppercase ${compact ? 'text-[9px]' : 'text-[10px]'}`}>{label}</span>
        <span className="font-mono font-bold">{value}</span>
    </div>
);

// Throws Sub-component
const TurnThrows: React.FC<{ throws: any[] }> = ({ throws }) => {
    return (
        <div className="flex gap-1 justify-center mt-2">
            {throws.map((t, i) => (
                <div key={i} className="min-w-[2.5rem] px-2 h-8 flex items-center justify-center bg-slate-700/80 rounded border border-slate-600 text-white text-base font-bold uppercase shadow-sm">
                    {t.segment === 25 ? 'B' : (t.multiplier === 3 ? 'T' + t.segment : (t.multiplier === 2 ? 'D' + t.segment : t.segment))}
                </div>
            ))}
            {[...Array(3 - throws.length)].map((_, i) => (
                <div key={`empty-${i}`} className="w-10 h-8 bg-slate-800/50 rounded border border-slate-700/30"></div>
            ))}
        </div>
    )
}

// Player Card Component
// Player Card Component
const PlayerWidget: React.FC<{
    player: Player,
    isHero: boolean,
    style: React.CSSProperties
}> = ({ player, isHero, style }) => {
    const defaultImage = "https://ui-avatars.com/api/?name=" + encodeURIComponent(player.name) + "&background=random";
    const avatarUrl = player.image || defaultImage;

    return (
        <div
            style={style}
            className={`
                absolute flex flex-col bg-[#2a3c5ecc]/90 backdrop-blur-md rounded-xl border-2 shadow-2xl overflow-hidden transition-all duration-500 ease-out
                ${isHero ? 'border-ad-green ring-4 ring-ad-green/20 z-50' : 'border-slate-700/50 opacity-90 z-10'}
            `}
        >
            {/* Header */}
            <div className={`flex items-center gap-3 bg-slate-900/40 border-b border-slate-700/30 ${isHero ? 'p-4' : 'p-2'}`}>
                <div className={`rounded-full border border-slate-500 overflow-hidden bg-slate-800 ${isHero ? 'w-12 h-12' : 'w-8 h-8'}`}>
                    <img src={avatarUrl} alt={player.name} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                    <h2 className={`font-bold text-white uppercase tracking-wide truncate ${isHero ? 'text-2xl' : 'text-sm'}`}>
                        {player.name}
                    </h2>
                    {isHero && player.isCurrentPlayer && (
                        <div className="text-xs text-ad-green font-bold animate-pulse">THROWING</div>
                    )}
                </div>
            </div>

            {/* Main Content */}
            <div className={`flex flex-col items-center justify-center ${isHero ? 'p-6 gap-4' : 'p-2 gap-1'}`}>
                <span className={`leading-none font-bold tabular-nums tracking-tighter text-white ${isHero ? 'text-[8rem]' : 'text-[3rem]'}`}>
                    {player.score}
                </span>

                {/* Detailed Stats only for Hero or if space allows? For now show simplified on satellites */}
                <div className={`w-full ${isHero ? 'px-8' : 'px-1'}`}>
                    <div className={`flex flex-col space-y-1 ${isHero ? 'text-base' : 'text-xs'}`}>
                        <StatRow label="Avg" value={player.average?.toFixed(1) || '0.0'} compact={!isHero} />
                        <StatRow label="CO%" value={player.checkoutPercentage ? `${player.checkoutPercentage.toFixed(0)}%` : '-'} compact={!isHero} />
                    </div>
                </div>
            </div>
        </div>
    );
};

export const X01Display: React.FC<X01DisplayProps> = ({ players, currentTurnScore, currentThrows, maskConfig }) => {

    // Find active player index
    const activeIdx = players.findIndex(p => p.isCurrentPlayer);
    const safeActiveIdx = activeIdx >= 0 ? activeIdx : 0;

    const layout = useMemo(() => {
        const engine = new OrbitEngine(maskConfig);
        return engine.computeX01Layout(players.length, safeActiveIdx);
    }, [maskConfig, players.length, safeActiveIdx]);

    return (
        <div className="w-full h-full relative font-sans overflow-hidden">
            {players.map((p, i) => {
                const pos = layout[i] || { x: 50, y: 50, scale: 1 };
                const isHero = i === safeActiveIdx;

                // Convert OrbitEngine percentage/scale to CSS
                const style: React.CSSProperties = {
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                    transform: `translate(-50%, -50%) scale(${pos.scale})`,
                    width: '300px', // Base width, scaled by transform
                    // If simple sidebar approach used in OrbitEngine, we might want to override width for non-hero?
                };

                return (
                    <div key={i}>
                        <PlayerWidget
                            player={p}
                            isHero={isHero}
                            style={style}
                        />
                        {/* Show Throws under Hero */}
                        {isHero && (
                            <div
                                style={{
                                    position: 'absolute',
                                    left: `${pos.x}%`,
                                    top: `${pos.y + 35 * pos.scale}%`, // Offset below hero card
                                    transform: 'translate(-50%, 0)',
                                    zIndex: 60
                                }}
                            >
                                <div className="text-ad-text-sub text-center text-sm uppercase font-bold mb-1">Current Turn: {currentTurnScore}</div>
                                <TurnThrows throws={currentThrows} />
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};
