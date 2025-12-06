import React from 'react';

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
}

const SEGMENTS = [20, 19, 18, 17, 16, 15, 25];

export const CricketDisplay: React.FC<CricketDisplayProps> = ({ players, cricketState }) => {
    const getMarks = (segment: number, playerIndex: number) => {
        if (!cricketState?.segments) return 0;
        const segKey = segment.toString();
        const marksArray = cricketState.segments[segKey];
        if (Array.isArray(marksArray)) {
            return marksArray[playerIndex] || 0;
        }
        return 0;
    };

    // If we have more than 2 players, switch to Grid View
    if (players.length > 2) {
        return (
            <div className="w-full h-full flex flex-col px-10 pt-4 pb-10 relative font-sans">
                {/* Header Row */}
                <div className="flex w-full mb-2">
                    <div className="w-24"></div> {/* Spacer for segments */}
                    {players.map((p, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center">
                            <img src={p.image || "https://ui-avatars.com/api/?name=" + p.name} className="w-12 h-12 rounded-full border border-slate-500 bg-slate-800 object-cover mb-2" />
                            <div className={`text-sm font-bold uppercase truncate max-w-[100px] ${p.isCurrentPlayer ? 'text-ad-green' : 'text-slate-300'}`}>{p.name}</div>
                            <div className="text-2xl font-bold text-white">{p.score}</div>
                        </div>
                    ))}
                </div>

                {/* Grid */}
                <div className="flex-1 flex flex-col gap-1 overflow-auto rounded-lg border border-slate-700 bg-[#243b61]">
                    {SEGMENTS.map(seg => (
                        <div key={seg} className="flex flex-1 items-center border-b border-slate-700/50 last:border-0 hover:bg-slate-700/20">
                            {/* Segment Label */}
                            <div className="w-24 h-full flex items-center justify-center bg-slate-800 text-xl font-bold text-slate-400 border-r border-slate-600">
                                {seg === 25 ? 'B' : seg}
                            </div>

                            {/* Player Columns */}
                            {players.map((_, i) => (
                                <div key={`${seg}-${i}`} className="flex-1 h-full flex items-center justify-center border-r border-slate-700/30 last:border-0 relative">
                                    {/* Highlight active player column */}
                                    {players[i].isCurrentPlayer && (
                                        <div className="absolute inset-0 bg-ad-green/5 pointer-events-none"></div>
                                    )}
                                    <CricketMarks count={getMarks(seg, i)} />
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    // Original 2-Player Layout
    return (
        <div className="w-full h-full flex justify-between px-10 pt-10 relative font-sans">
            <div className="w-[400px]">
                {players[0] && <CricketPlayerCard player={players[0]} align="left" />}
            </div>

            <div className="w-[400px] h-fit bg-[#243b61] rounded-lg border border-slate-600 shadow-xl overflow-hidden">
                <div className="flex bg-[#1e293b] p-2 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">
                    <div className="flex-1">Player 1</div>
                    <div className="w-20">Point</div>
                    <div className="flex-1">Player 2</div>
                </div>

                {SEGMENTS.map((seg) => {
                    const p1Marks = getMarks(seg, 0);
                    const p2Marks = getMarks(seg, 1);
                    const closed = p1Marks >= 3 && p2Marks >= 3;

                    return (
                        <div key={seg} className={`flex items-center h-12 border-b border-slate-700 ${closed ? 'opacity-50 bg-slate-900/50' : ''}`}>
                            <div className="flex-1 flex justify-center items-center">
                                <CricketMarks count={p1Marks} />
                            </div>
                            <div className="w-20 flex justify-center items-center bg-slate-800 h-full text-xl font-bold text-white border-x border-slate-700">
                                {seg === 25 ? 'B' : seg}
                            </div>
                            <div className="flex-1 flex justify-center items-center">
                                <CricketMarks count={p2Marks} />
                            </div>
                        </div>
                    )
                })}
            </div>

            <div className="w-[400px] flex flex-col items-end">
                {players[1] && <CricketPlayerCard player={players[1]} align="right" />}
            </div>
        </div>
    );
};

const CricketMarks: React.FC<{ count: number }> = ({ count }) => {
    if (count === 0) return null;
    if (count === 1) return <div className="text-3xl font-bold text-white">/</div>;
    if (count === 2) return <div className="text-3xl font-bold text-white">X</div>;
    return <div className="text-2xl font-bold text-ad-green w-8 h-8 rounded-full border-2 border-ad-green flex items-center justify-center">X</div>;
};

const CricketPlayerCard: React.FC<{ player: Player, align: 'left' | 'right' }> = ({ player, align }) => {
    const defaultImage = "https://ui-avatars.com/api/?name=" + encodeURIComponent(player.name) + "&background=random";
    const avatarUrl = player.image || defaultImage;

    return (
        <div className={`
            w-full p-4 rounded-lg border border-slate-600 bg-[#243b61] text-white shadow-lg
            ${player.isCurrentPlayer ? 'ring-2 ring-ad-green border-ad-green' : 'opacity-80'}
        `}>
            <div className={`flex justify-between items-center mb-2 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full border border-slate-500 overflow-hidden bg-slate-800">
                        <img src={avatarUrl} alt={player.name} className="w-full h-full object-cover" />
                    </div>
                    <h2 className="text-xl font-bold uppercase">{player.name}</h2>
                </div>
                <div className="text-xs text-slate-400 font-mono">MPR: {player.mpr?.toFixed(1) || '0.0'}</div>
            </div>
            <div className={`text-6xl font-bold ${align === 'right' ? 'text-right' : 'text-left'}`}>
                {player.score}
            </div>
        </div>
    );
}
