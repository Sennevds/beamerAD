import React, { useEffect, useState, useRef } from 'react';

interface MaskProps {
    editMode: boolean;
    visible: boolean;
    rotation?: number;
}

export const Mask: React.FC<MaskProps> = ({ editMode, visible, rotation = 0 }) => {
    // Default values - can be adjusted
    const [config, setConfig] = useState({
        x: 50, // % from left
        y: 50, // % from top
        radius: 35, // % of viewport height (assuming board is roughly circular area)
        scaleX: 1.0,
        scaleY: 1.0,
    });

    const [dragging, setDragging] = useState(false);
    const maskRef = useRef<HTMLDivElement>(null);

    // Load saved config
    useEffect(() => {
        const saved = localStorage.getItem('autodarts-projector-mask');
        if (saved) {
            try {
                setConfig(JSON.parse(saved));
            } catch (e) {
                console.error("Failed to load mask config", e);
            }
        }
    }, []);

    // Save config on change
    useEffect(() => {
        localStorage.setItem('autodarts-projector-mask', JSON.stringify(config));
    }, [config]);

    const handleMouseDown = () => {
        if (editMode) setDragging(true);
    };

    const handleMouseUp = () => {
        setDragging(false);
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (dragging && editMode) {
            // Get raw screen percentages
            const pctX = (e.clientX / window.innerWidth);
            const pctY = (e.clientY / window.innerHeight);

            let newX = pctX;
            let newY = pctY;

            // Map based on rotation
            // 0:   x=pctX, y=pctY
            // 90:  x=pctY, y=1-pctX
            // 180: x=1-pctX, y=1-pctY
            // 270: x=1-pctY, y=pctX

            if (rotation === 90) {
                newX = pctY;
                newY = 1 - pctX;
            } else if (rotation === 180) {
                newX = 1 - pctX;
                newY = 1 - pctY;
            } else if (rotation === 270) {
                newX = 1 - pctY;
                newY = pctX;
            }

            setConfig(prev => ({ ...prev, x: newX * 100, y: newY * 100 }));
        }
    };

    useEffect(() => {
        if (dragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [dragging, editMode, rotation]);

    // Keyboard controls for fine-tuning
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!editMode) return;

            const STEP_POS = 0.5;
            const STEP_SIZE = 0.5;

            setConfig(prev => {
                let next = { ...prev };

                // Calculate conceptual delta in screen coordinates
                let dx = 0;
                let dy = 0;

                switch (e.key) {
                    case 'ArrowLeft': dx = -STEP_POS; break;
                    case 'ArrowRight': dx = STEP_POS; break;
                    case 'ArrowUp': dy = -STEP_POS; break;
                    case 'ArrowDown': dy = STEP_POS; break;
                    case '+': case '=': next.radius += STEP_SIZE; return next;
                    case '-': case '_': next.radius -= STEP_SIZE; return next;
                    default: return prev;
                }

                // Map screen delta to parent coordinates based on rotation
                if (rotation === 0) {
                    next.x += dx;
                    next.y += dy;
                } else if (rotation === 90) {
                    // Right (+dx) -> Up (-y) ... Wait. 
                    // 90deg: Parent X is Down. Parent Y is Left.
                    // Screen Right (+dx) is Parent Top (Move against Parent Y? No, Parent Y is Left).
                    // Screen Right is opposite to Screen Left.
                    // Parent Y points Left (Screen Left).
                    // So Screen Right is -Parent Y. (next.y -= dx) matches.
                    // Screen Down (+dy) is Parent X (Parent X points Down).
                    // So next.x += dy.
                    next.x += dy;
                    next.y -= dx;
                } else if (rotation === 180) {
                    next.x -= dx;
                    next.y -= dy;
                } else if (rotation === 270) {
                    // 270deg: Parent X is Up. Parent Y is Right.
                    // Screen Right (+dx) is Parent Y (+y).
                    // Screen Down (+dy) is Parent Bottom (Opposite to Parent X).
                    // So next.x -= dy.
                    next.x -= dy;
                    next.y += dx;
                }

                return next;
            });
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [editMode, rotation]);

    if (!visible && !editMode) return null;

    return (
        <>
            {/* The Mask Element - always black */}
            <div
                ref={maskRef}
                onMouseDown={handleMouseDown}
                style={{
                    position: 'absolute',
                    left: `${config.x}%`,
                    top: `${config.y}%`,
                    width: `${config.radius * 2}vh`,
                    height: `${config.radius * 2}vh`,
                    transform: 'translate(-50%, -50%)',
                    borderRadius: '50%',
                    backgroundColor: 'black',
                    zIndex: 9999, // On top of everything
                    boxShadow: editMode ? '0 0 0 2px red' : '0 0 50px 20px black', // Soft edge to blend
                    cursor: editMode ? 'move' : 'none',
                    pointerEvents: editMode ? 'auto' : 'none',
                    display: (visible || editMode) ? 'block' : 'none'
                }}
            >
                {editMode && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-red-500 font-mono text-xs text-center pointer-events-none">
                        MASK<br />
                        {config.x.toFixed(1)},{config.y.toFixed(1)}<br />
                        R:{config.radius.toFixed(1)}
                    </div>
                )}
            </div>

            {/* Helper text check */}
            {editMode && (
                <div className="fixed top-4 left-4 bg-gray-800 p-2 rounded text-white z-50">
                    <h3>Correction Mode</h3>
                    <p>Drag circle to move</p>
                    <p>Arrows: Fine Tune Position</p>
                    <p>+/-: Resize</p>
                    <p>h: Toggle Mask Visibility</p>
                </div>
            )}
        </>
    );
};
