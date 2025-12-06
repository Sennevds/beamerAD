import React from 'react';
import clsx from 'clsx'; // Using simple string concatenation if clsx isn't handy, but project has it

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
}

export const X01Display: React.FC<X01DisplayProps> = ({ players, currentTurnScore, currentThrows }) => {
    // Determine if we need compact mode (> 4 players)
    const isCompact = players.length > 4;

    return (
        <div className={clsx("w-full h-full flex justify-between px-10 relative font-sans", isCompact ? "pt-4" : "pt-10")}>

            {/* Left Players */}
            <div className={clsx("flex flex-col", isCompact ? "gap-2 w-[400px]" : "gap-8 w-[450px]")}>
                {players.filter((_, i) => i % 2 === 0).map(p => (
                    <AutodartsPlayerCard key={p.name} player={p} align="left" compact={isCompact} />
                ))}
                {/* Left Throws (Active only if P on left) */}
                {players.some((p, i) => i % 2 === 0 && p.isCurrentPlayer) && (
                    <div className="mt-4 flex gap-2 justify-start">
                        <TurnThrows throws={currentThrows} />
                    </div>
                )}
            </div>

            {/* Center Turn Score */}
            <div className="absolute top-[20%] left-1/2 -translate-x-1/2 text-center pointer-events-none">
                <div className="text-ad-text-sub text-lg uppercase tracking-widest font-bold mb-2">Current Turn</div>
                <div className={clsx("font-bold text-white drop-shadow-md", isCompact ? "text-8xl" : "text-9xl")}>{currentTurnScore}</div>
            </div>

            {/* Right Players */}
            <div className={clsx("flex flex-col items-end", isCompact ? "gap-2 w-[400px]" : "gap-8 w-[450px]")}>
                {players.filter((_, i) => i % 2 !== 0).map(p => (
                    <AutodartsPlayerCard key={p.name} player={p} align="right" compact={isCompact} />
                ))}
                {/* Right Throws (Active only if P on right) */}
                {players.some((p, i) => i % 2 !== 0 && p.isCurrentPlayer) && (
                    <div className="mt-4 flex gap-2 justify-end">
                        <TurnThrows throws={currentThrows} />
                    </div>
                )}
            </div>
        </div>
    );
};

interface CardProps {
    player: Player;
    align: 'left' | 'right';
    compact: boolean;
}

const AutodartsPlayerCard: React.FC<CardProps> = ({ player, align, compact }) => {
    // Default fallback image if no gravatar
    const defaultImage = "https://ui-avatars.com/api/?name=" + encodeURIComponent(player.name) + "&background=random";
    const avatarUrl = player.image || defaultImage;

    return (
        <div className={`
            w-full bg-[#2a3c5ecc] backdrop-blur-sm rounded-lg border-2 shadow-card overflow-hidden transition-all duration-200
            ${player.isCurrentPlayer ? 'border-ad-green ring-1 ring-ad-green/50' : 'border-slate-700/50 opacity-80'}
            ${compact ? 'min-h-[140px]' : 'min-h-[180px]'}
        `}>
            {/* Header */}
            <div className={`flex items-center gap-3 bg-slate-900/30 ${align === 'right' ? 'flex-row-reverse' : ''} ${compact ? 'p-2' : 'p-3'}`}>
                <div className={`
                    rounded bg-green-600 text-white font-bold flex items-center justify-center
                    ${player.isCurrentPlayer ? 'opacity-100' : 'opacity-50'}
                    ${compact ? 'w-5 h-5 text-[10px]' : 'w-6 h-6 text-xs'}
                 `}>
                    1
                </div>

                {/* Avatar */}
                <div className={`rounded-full border border-slate-600 overflow-hidden bg-slate-800 ${compact ? 'w-8 h-8' : 'w-10 h-10'}`}>
                    <img src={avatarUrl} alt={player.name} className="w-full h-full object-cover" />
                </div>

                <h2 className={`font-bold text-white uppercase tracking-wide truncate ${compact ? 'text-lg' : 'text-xl'}`}>{player.name}</h2>
                {player.isCurrentPlayer && <div className="w-2 h-2 rounded-full bg-ad-green animate-pulse"></div>}
            </div>

            {/* Main Content */}
            <div className={`flex ${align === 'right' ? 'flex-row-reverse' : ''} ${compact ? 'p-2 gap-2' : 'p-4 gap-4'}`}>

                {/* Score */}
                <div className="flex-1 flex items-center justify-center">
                    <span className={`leading-none font-bold tabular-nums tracking-tighter ${player.isCurrentPlayer ? 'text-white' : 'text-slate-400'} ${compact ? 'text-[5rem]' : 'text-[7rem]'}`}>
                        {player.score}
                    </span>
                </div>

                {/* Stats */}
                <div className={`flex flex-col justify-center text-sm border-l border-slate-600/50 space-y-1 ${compact ? 'w-24 pl-2 text-xs' : 'w-32 pl-4 text-sm'}`}>
                    <StatRow label="Avg" value={player.average?.toFixed(1) || '0.0'} compact={compact} />
                    <StatRow label="Legs" value={player.legsWon?.toString() || '0'} compact={compact} />
                    <StatRow label="CO%" value={player.checkoutPercentage ? `${player.checkoutPercentage.toFixed(0)}%` : '-'} compact={compact} />
                </div>
            </div>
        </div>
    );
};

const StatRow: React.FC<{ label: string, value: string, compact: boolean }> = ({ label, value, compact }) => (
    <div className="flex justify-between items-center text-slate-300">
        <span className={`text-slate-500 font-bold uppercase ${compact ? 'text-[8px]' : 'text-[10px]'}`}>{label}</span>
        <span className="font-mono font-bold">{value}</span>
    </div>
);

const TurnThrows: React.FC<{ throws: any[] }> = ({ throws }) => {
    return (
        <>
            {throws.map((t, i) => (
                <div key={i} className="min-w-[3.5rem] px-2 h-10 flex items-center justify-center bg-slate-700/80 rounded border border-slate-600 text-white text-lg font-bold uppercase shadow-sm">
                    {t.segment === 25 ? 'Bull' : (t.multiplier === 3 ? 'T' + t.segment : (t.multiplier === 2 ? 'D' + t.segment : t.segment))}
                </div>
            ))}
            {[...Array(3 - throws.length)].map((_, i) => (
                <div key={`empty-${i}`} className="w-14 h-10 bg-slate-800/50 rounded border border-slate-700/30"></div>
            ))}
        </>
    )
}
