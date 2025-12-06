import React, { useEffect, useState, useRef } from 'react';

interface MaskProps {
    editMode: boolean;
    visible: boolean;
}

export const Mask: React.FC<MaskProps> = ({ editMode, visible }) => {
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

    const handleMouseDown = (e: React.MouseEvent) => {
        if (editMode) setDragging(true);
    };

    const handleMouseUp = () => {
        setDragging(false);
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (dragging && editMode) {
            // Simple drag logic (centers the mask on mouse)
            // A robust implementation would use deltas, but absolute positioning is fine for initial setup
            const x = (e.clientX / window.innerWidth) * 100;
            const y = (e.clientY / window.innerHeight) * 100;
            setConfig(prev => ({ ...prev, x, y }));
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
    }, [dragging, editMode]);

    // Keyboard controls for fine-tuning
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!editMode) return;

            const STEP_POS = 0.5;
            const STEP_SIZE = 0.5;

            setConfig(prev => {
                let next = { ...prev };
                switch (e.key) {
                    case 'ArrowLeft': next.x -= STEP_POS; break;
                    case 'ArrowRight': next.x += STEP_POS; break;
                    case 'ArrowUp': next.y -= STEP_POS; break;
                    case 'ArrowDown': next.y += STEP_POS; break;
                    case '+': case '=': next.radius += STEP_SIZE; break;
                    case '-': case '_': next.radius -= STEP_SIZE; break;
                    default: return prev;
                }
                return next;
            });
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [editMode]);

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
