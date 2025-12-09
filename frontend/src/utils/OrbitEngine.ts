export interface MaskConfig {
    x: number; // Percentage 0-100
    y: number; // Percentage 0-100
    radius: number; // VH
}

export interface LayoutPosition {
    x: number;
    y: number;
    scale: number;
    rotation?: number; // Degrees
}

interface RectVh {
    x: number; // Center X in VH
    y: number; // Center Y in VH
    w: number; // Half-Width in VH
    h: number; // Half-Height in VH
}

export class OrbitEngine {
    private mask: MaskConfig;
    private aspect: number;

    constructor(mask: MaskConfig) {
        this.mask = mask;
        this.aspect = window.innerWidth / window.innerHeight;
    }

    private toVh(pctX: number, pctY: number): { x: number, y: number } {
        return {
            x: pctX * this.aspect,
            y: pctY
        };
    }

    private fromVh(vhX: number, vhY: number): { x: number, y: number } {
        return {
            x: vhX / this.aspect,
            y: vhY
        };
    }

    // --- X01 LOGIC (Preserved) ---
    // --- X01 LOGIC (Smart Hero + Sidebar) ---
    public computeX01Layout(playerCount: number, activeIndex: number) {
        const maskVh = this.toVh(this.mask.x, this.mask.y);
        const centerVh = this.toVh(50, 50);

        // 1. Try to place HERO (Active Player)
        // Ideally at Center, but if Mask overlaps, move it.
        // Hero Size (VH)
        const heroW = 40 * this.aspect;
        const heroH = 20;

        let heroPos = { x: 50, y: 50 }; // Default Center
        let heroScale = 1.5;

        // Check Center Collision
        const centerRect: RectVh = { x: centerVh.x, y: centerVh.y, w: heroW / 2, h: heroH / 2 };
        if (this.checkCircleRect(maskVh.x, maskVh.y, this.mask.radius + 2, centerRect)) {
            // Center is blocked. Try Cardinal Directions.
            const candidates = [
                { x: 25, y: 50 },  // Left
                { x: 75, y: 50 },  // Right
                { x: 50, y: 80 },  // Bottom
                { x: 50, y: 20 },  // Top
            ];

            let foundHero = false;
            for (const cand of candidates) {
                const cVh = this.toVh(cand.x, cand.y);
                const rect: RectVh = { x: cVh.x, y: cVh.y, w: heroW / 2, h: heroH / 2 };
                if (!this.checkCircleRect(maskVh.x, maskVh.y, this.mask.radius + 2, rect)) {
                    heroPos = cand;
                    foundHero = true;
                    break;
                }
            }

            if (!foundHero) {
                // Last Resort: Center but smaller
                heroPos = { x: 50, y: 50 };
                heroScale = 1.0;
            }
        }

        // 2. Place SATELLITES (Others)
        // Put them in a column on the side "opposite" to the Hero or Mask
        const positions: LayoutPosition[] = [];

        // Determine Sidebar Side (Left or Right)
        // If Hero is on Right (>50), Sidebar Left. 
        // If Mask is on Right (>50), Sidebar Left.
        // If both are Left, Sidebar Right.

        let sidebarX = 10; // Left
        if (heroPos.x < 50 || this.mask.x < 40) {
            sidebarX = 90; // Right
        }

        const step = 80 / (playerCount - 1 || 1);

        for (let i = 0; i < playerCount; i++) {
            if (i === activeIndex) {
                positions.push({ x: heroPos.x, y: heroPos.y, scale: heroScale, rotation: 0 });
            } else {
                let currentY = 10 + (i > activeIndex ? i - 1 : i) * step;

                // Simple Collision Check for Sidebar Item
                // If it helps, we could just nudge Y if it hits mask.
                // For now, let's just push it.
                // Improvement: Check collision. If hit, maybe skip Y or move X?

                // Check if this specific sidebar slot hits the mask
                const sbVh = this.toVh(sidebarX, currentY);
                const sbRect: RectVh = { x: sbVh.x, y: sbVh.y, w: (15 * this.aspect) / 2, h: 5 }; // Approx sidebar size

                if (this.checkCircleRect(maskVh.x, maskVh.y, this.mask.radius, sbRect)) {
                    // Collision! Try to nudge Y or flip X?
                    // Flip X just for this item?
                    sidebarX = sidebarX === 10 ? 90 : 10;
                }

                positions.push({ x: sidebarX, y: currentY, scale: 0.8, rotation: 0 });

                // Reset X for next item if we flipped it? 
                // Maybe better to keep consistent column logic... 
                // but for avoidance, hopping is better than overlapping.
            }
        }
        return positions;
    }


    // --- CRICKET LOGIC (Grid Search Bin Packing) ---
    public computeCricketLayout(playerCount: number): LayoutPosition[] {
        // Base Dimensions of Widget in VH
        const baseW = 18 * this.aspect;
        const baseH = 28; // Reduced slightly to be more permissible (Header + content)

        const maskVh = this.toVh(this.mask.x, this.mask.y);
        const centerVh = this.toVh(50, 50);

        // Vector to Center
        const vx = centerVh.x - maskVh.x;
        const vy = centerVh.y - maskVh.y;
        const angleToCenter = Math.atan2(vy, vx);

        // Define Grid Bounds (Scan area)
        const wVh = 100 * this.aspect;
        const hVh = 100;

        let bestPositions: LayoutPosition[] = [];
        let found = false;

        // Iterative Scale Down
        // 2.2 down to 0.5
        for (let scale = 2.2; scale >= 0.5; scale -= 0.1) {

            const w = baseW * scale;
            const h = baseH * scale;
            const margin = 2; // VH spacing between widgets

            // 1. Generate Candidate Points (Grid)
            const candidates: { x: number, y: number, score: number }[] = [];

            const stepX = 5 * this.aspect;
            const stepY = 5;

            const minExclusionR = this.mask.radius + 2;

            for (let y = h / 2 + 2; y <= hVh - h / 2 - 2; y += stepY) {
                for (let x = w / 2 + 2; x <= wVh - w / 2 - 2; x += stepX) {

                    const dx = x - maskVh.x;
                    const dy = y - maskVh.y;
                    const distSq = dx * dx + dy * dy;

                    if (distSq < minExclusionR * minExclusionR) continue;

                    const rect: RectVh = { x, y, w: w / 2, h: h / 2 };
                    if (this.checkCircleRect(maskVh.x, maskVh.y, this.mask.radius + 4, rect)) {
                        continue;
                    }

                    const angle = Math.atan2(dy, dx);
                    let angleDiff = Math.abs(angle - angleToCenter);
                    if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;

                    const anglePenalty = angleDiff * 50;
                    candidates.push({ x, y, score: anglePenalty });
                }
            }

            candidates.sort((a, b) => a.score - b.score);

            // 2. Greedy Fill
            const currentPos: LayoutPosition[] = [];
            const placedRects: RectVh[] = [];

            for (const c of candidates) {
                const rect: RectVh = { x: c.x, y: c.y, w: (w / 2) + (margin / 2), h: (h / 2) + (margin / 2) };

                if (!this.checkAnyRect(rect, placedRects)) {
                    placedRects.push(rect);
                    const pct = this.fromVh(c.x, c.y);
                    currentPos.push({ x: pct.x, y: pct.y, scale, rotation: 0 });

                    if (currentPos.length === playerCount) break;
                }
            }

            if (currentPos.length === playerCount) {
                bestPositions = currentPos;
                found = true;
                break;
            }
        }

        if (!found) {
            return this.computeFallback(playerCount);
        }

        return bestPositions;
    }

    // --- Collision Utilities ---

    private checkCircleRect(cx: number, cy: number, r: number, rect: RectVh): boolean {
        // Find closest point on rect to circle center
        const closestX = Math.max(rect.x - rect.w, Math.min(cx, rect.x + rect.w));
        const closestY = Math.max(rect.y - rect.h, Math.min(cy, rect.y + rect.h));

        const dx = cx - closestX;
        const dy = cy - closestY;

        return (dx * dx + dy * dy) < (r * r);
    }

    private checkAnyRect(target: RectVh, others: RectVh[]): boolean {
        for (const o of others) {
            // AABB Collision (Center-Center < sum of half-widths)
            if (Math.abs(target.x - o.x) < (target.w + o.w) &&
                Math.abs(target.y - o.y) < (target.h + o.h)) {
                return true;
            }
        }
        return false;
    }

    private computeFallback(count: number): LayoutPosition[] {
        const positions: LayoutPosition[] = [];
        for (let i = 0; i < count; i++) {
            // Absolute fallback: Tiny column on right
            positions.push({ x: 92, y: 15 + i * 12, scale: 0.5, rotation: 0 });
        }
        return positions;
    }
}
