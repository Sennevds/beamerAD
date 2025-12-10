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
    <div className="flex justify-between items-center text-proj-text-primary bg-proj-stat-bg px-2 py-1 rounded mb-1">
        <span className={`text-proj-stat-label font-extra-bold uppercase ${compact ? 'text-xs' : 'text-sm'}`}>{label}</span>
        <span className="font-mono font-ultra-bold text-proj-text-primary">{value}</span>
    </div>
);

// Throws Sub-component
const TurnThrows: React.FC<{ throws: any[] }> = ({ throws }) => {
    return (
        <div className="flex gap-2 justify-center mt-2">
            {throws.map((t, i) => (
                <div key={i} className="min-w-[3rem] px-3 h-12 flex items-center justify-center bg-proj-throw-bg rounded-lg border-3 border-proj-border-normal text-proj-throw-text text-xl font-ultra-bold uppercase shadow-card">
                    {t.segment === 25 ? 'B' : (t.multiplier === 3 ? 'T' + t.segment : (t.multiplier === 2 ? 'D' + t.segment : t.segment))}
                </div>
            ))}
            {[...Array(3 - throws.length)].map((_, i) => (
                <div key={`empty-${i}`} className="w-12 h-12 bg-proj-bg rounded-lg border-3 border-proj-border-normal"></div>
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
                absolute flex flex-col bg-proj-card-primary rounded-xl border-6 shadow-glow overflow-hidden transition-all duration-500 ease-out
                ${isHero ? 'border-proj-border-active shadow-card-active z-50' : 'border-proj-border-normal z-10'}
            `}
        >
            {/* Header */}
            <div className={`flex items-center gap-3 bg-proj-card-secondary border-b-5 border-proj-border-normal ${isHero ? 'p-4' : 'p-2'}`}>
                <div className={`rounded-full border-3 border-proj-border-normal overflow-hidden bg-proj-bg ${isHero ? 'w-16 h-16' : 'w-10 h-10'}`}>
                    <img src={avatarUrl} alt={player.name} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                    <h2 className={`font-ultra-bold text-proj-text-inverse uppercase tracking-wide truncate ${isHero ? 'text-3xl' : 'text-lg'}`}>
                        {player.name}
                    </h2>
                    {isHero && player.isCurrentPlayer && (
                        <div className="text-xl text-proj-active font-ultra-bold animate-pulse">THROWING</div>
                    )}
                </div>
            </div>

            {/* Main Content */}
            <div className={`flex flex-col items-center justify-center bg-proj-score-bg ${isHero ? 'p-8 gap-4' : 'p-3 gap-2'}`}>
                <span className={`leading-none font-ultra-bold tabular-nums tracking-tighter text-proj-score-text ${isHero ? 'text-[10rem]' : 'text-[4rem]'}`}>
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
                                <div className="text-proj-text-accent text-center text-2xl uppercase font-ultra-bold mb-2 bg-proj-header-bg px-4 py-2 rounded-lg border-3 border-proj-border-normal">Current Turn: {currentTurnScore}</div>
                                <TurnThrows throws={currentThrows} />
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};
