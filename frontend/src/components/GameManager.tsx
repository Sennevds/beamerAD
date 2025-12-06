import React, { useEffect, useState } from 'react';
import { socket } from '../socket';
import { Mask } from './Mask';
import { X01Display } from './X01Display';
import { CricketDisplay } from './CricketDisplay';

// Types (backend sync)
interface Player {
    name: string;
    score: number;
    isCurrentPlayer: boolean;
    average?: number;
    legsWon?: number;
    checkoutPercentage?: number;
    mpr?: number;
}

interface GameState {
    gameVariant: string;
    gameMode: 'X01' | 'Cricket';
    players: Player[];
    status: string;
    matchId?: string;
    currentTurnScore?: number;
    currentThrows?: any[];
    cricketState?: any;
}

export const GameManager: React.FC = () => {
    const [isConnected, setIsConnected] = useState(socket.connected);
    const [state, setState] = useState<GameState | null>(null);
    const [editMode, setEditMode] = useState(false);
    const [maskVisible, setMaskVisible] = useState(true);

    useEffect(() => {
        function onConnect() { setIsConnected(true); }
        function onDisconnect() { setIsConnected(false); }

        function onState(data: any) {
            setState(data);
        }

        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        socket.on('autodarts_state', onState);

        return () => {
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('autodarts_state', onState);
        };
    }, []);

    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'c') setEditMode(prev => !prev);
            if (e.key === 'h') setMaskVisible(prev => !prev);
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, []);

    return (
        <div className="w-screen h-screen relative bg-slate-900 text-white font-sans overflow-hidden select-none">
            <Mask editMode={editMode} visible={maskVisible} />

            {/* Official Blue Gradient Background */}
            <div className="fixed inset-0 bg-gradient-to-b from-[#1e3a8a] to-[#0f172a] z-0 pointer-events-none"></div>

            {/* UI Layer */}
            <div className="relative z-10 w-full h-full flex flex-col pointer-events-none">

                {/* Connection Status Overlay (only when issues) */}
                {!isConnected && (
                    <div className="absolute top-0 left-0 w-full h-1 bg-red-600 animate-pulse z-50"></div>
                )}

                {/* Game Content */}
                {!state ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-500 animate-pulse">
                        <div className="text-4xl font-bold mb-4 tracking-widest text-slate-400">WAITING FOR AUTODARTS...</div>
                        <div className="text-sm border border-slate-700 px-4 py-2 rounded bg-slate-800/50 backdrop-blur">
                            {isConnected ? 'SERVER CONNECTED' : 'SERVER DISCONNECTED'}
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Match Info Header */}
                        <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-4 text-xs font-bold text-slate-400 uppercase tracking-widest z-50 bg-[#0f172a]/50 px-4 py-1 rounded-full backdrop-blur-sm border border-slate-700/50">
                            <div>{state.gameMode}</div>
                            <div className="w-px h-full bg-slate-600"></div>
                            <div>{state.gameVariant}</div>
                            <div className="w-px h-full bg-slate-600"></div>
                            <div>Best of 3 Sets</div> {/* Mock, ideally from state */}
                        </div>

                        {/* View Switcher */}
                        <div className="flex-1 mt-10">
                            {state.gameMode === 'Cricket' ? (
                                <CricketDisplay players={state.players} cricketState={state.cricketState} />
                            ) : (
                                <X01Display
                                    players={state.players}
                                    currentTurnScore={state.currentTurnScore || 0}
                                    currentThrows={state.currentThrows || []}
                                />
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};
