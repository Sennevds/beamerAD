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

    // Lazy load state from localStorage to prevent overwriting on initial render
    const [maskVisible, setMaskVisible] = useState(() => {
        const saved = localStorage.getItem('autodarts-projector-mask-visible');
        return saved !== null ? saved === 'true' : true;
    });

    const [rotation, setRotation] = useState(() => {
        const saved = localStorage.getItem('autodarts-projector-rotation');
        return saved ? parseInt(saved) : 0;
    });

    const [maskConfig, setMaskConfig] = useState(() => {
        const saved = localStorage.getItem('autodarts-projector-mask');
        try {
            return saved ? JSON.parse(saved) : {
                x: 50,
                y: 50,
                radius: 35,
                scaleX: 1.0,
                scaleY: 1.0,
            };
        } catch (e) {
            console.error("Failed to parse saved mask config", e);
            return {
                x: 50,
                y: 50,
                radius: 35,
                scaleX: 1.0,
                scaleY: 1.0,
            };
        }
    });

    useEffect(() => {
        function onConnect() {
            console.log('🔗 [GameManager] Connected to socket');
            setIsConnected(true);
        }
        function onDisconnect() {
            console.log('🔗 [GameManager] Disconnected from socket');
            setIsConnected(false);
        }

        function onState(data: any) {
            console.log('🔄 [GameManager] Received state update:', data);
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
        localStorage.setItem('autodarts-projector-mask', JSON.stringify(maskConfig));
    }, [maskConfig]);

    useEffect(() => {
        localStorage.setItem('autodarts-projector-mask-visible', maskVisible.toString());
    }, [maskVisible]);

    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'c') setEditMode(prev => !prev);
            if (e.key === 'h') setMaskVisible(prev => !prev);
            if (e.key === 'p') {
                setRotation(prev => {
                    let next = 0;
                    if (prev === 0) next = 90;
                    else if (prev === 90) next = 270;
                    else next = 0;

                    localStorage.setItem('autodarts-projector-rotation', next.toString());
                    return next;
                });
            }
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, []);

    // Container style for rotation
    const containerStyle: React.CSSProperties = rotation === 0 ? {} : {
        position: 'fixed',
        left: '50%',
        top: '50%',
        width: '100vh',
        height: '100vw',
        transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
        transformOrigin: 'center center'
    };

    return (
        <div
            className="w-screen h-screen relative bg-proj-bg text-white font-sans overflow-hidden select-none"
            style={rotation === 0 ? undefined : { overflow: 'visible' }} // Allow container to overflow viewport when rotated
        >
            <div style={containerStyle} className="relative w-full h-full">
                <Mask
                    editMode={editMode}
                    visible={maskVisible}
                    rotation={rotation}
                    config={maskConfig}
                    onChange={setMaskConfig}
                />

                {/* Black Background (removed gradient for projection clarity) */}
                <div className="fixed inset-0 bg-proj-bg z-0 pointer-events-none"></div>

                {/* UI Layer */}
                <div className="relative z-10 w-full h-full flex flex-col pointer-events-none">

                    {/* Connection Status Overlay (only when issues) */}
                    {!isConnected && (
                        <div className="absolute top-0 left-0 w-full h-3 bg-proj-border-accent animate-pulse z-50"></div>
                    )}

                    {/* Game Content */}
                    {!state ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-proj-text-accent animate-pulse">
                            <div className="text-6xl font-extra-bold mb-4 tracking-widest text-proj-text-accent">WAITING FOR AUTODARTS...</div>
                            <div className="text-2xl border-5 border-proj-border-normal px-8 py-4 rounded-lg bg-proj-card-primary font-bold text-proj-text-inverse">
                                {isConnected ? 'SERVER CONNECTED' : 'SERVER DISCONNECTED'}
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Match Info Header */}
                            <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-4 text-lg font-extra-bold text-proj-header-text uppercase tracking-widest z-50 bg-proj-header-bg px-6 py-3 rounded-full border-3 border-proj-border-normal">
                                <div>{state.gameMode}</div>
                                <div className="w-px h-full bg-proj-border-normal"></div>
                                <div>{state.gameVariant}</div>
                                <div className="w-px h-full bg-proj-border-normal"></div>
                                <div>Best of 3 Sets</div> {/* Mock, ideally from state */}
                            </div>

                            {/* View Switcher */}
                            <div className="flex-1 mt-10">
                                {state.gameMode === 'Cricket' ? (
                                    <CricketDisplay
                                        players={state.players}
                                        cricketState={state.cricketState}
                                        maskConfig={maskConfig}
                                    />
                                ) : (
                                    <X01Display
                                        players={state.players}
                                        currentTurnScore={state.currentTurnScore || 0}
                                        currentThrows={state.currentThrows || []}
                                        maskConfig={maskConfig}
                                    />
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
