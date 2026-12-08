import { levelAt, type Level } from './levels';
import type { Stars } from '@gamewingo/game-progress';
export const STEP_MS = 1000 / 120, MAX_MS = 120000, MAX_SCORE = 1000, GRAVITY = 660, REACH = 300;
export type Point = {
    x: number;
    y: number;
};
export interface Anchor extends Point {
    id: number;
    homeY: number;
    moving: boolean;
    fragile: boolean;
    spent: boolean;
}
export interface Pad extends Point {
    w: number;
}
export interface World {
    level: number;
    config: Level;
    anchors: Anchor[];
    pads: Pad[];
    obstacles: (Point & { r: number })[];
    started: boolean;
    targetId: number | null;
    ropeAge: number;
    impact: { x: number; y: number; at: number; kind: 'bounce' | 'fall' | 'grab' | 'release' | 'gem' | 'break' } | null;
    gems: (Point & {
        collected: boolean;
    })[];
    finishX: number;
    x: number;
    y: number;
    previousX: number;
    previousY: number;
    vx: number;
    vy: number;
    rope: {
        id: number;
        length: number;
    } | null;
    held: boolean;
    paused: boolean;
    training: boolean;
    trainingComplete: boolean;
    attachedOnce: boolean;
    releases: number;
    grabs: number;
    elapsedMs: number;
    clockMs: number;
    accumulatorMs: number;
    passed: number;
    errors: number;
    lives: number;
    score: number;
    maxX: number;
    ended: 'win' | 'lose' | 'time' | 'abandoned' | null;
}
export function createWorld(level = 1, training = false): World {
    const config = levelAt(level), profiles = [[0, 20, -10, 10], [0, 40, -20, 25], [0, -28, 38, 5], [0, 30, 5, -25]],
        anchors = Array.from({ length: config.anchors }, (_, i) => {
            const y = 108 + profiles[config.profile][i % 4];
            return { id: i, x: 230 + i * config.spacing, y, homeY: y,
                moving: config.moving && i > 0 && i % 2 === 1, fragile: config.fragile && i > 0 && i % 2 === 0, spent: false };
        });
    const finishX = anchors[anchors.length - 1].x + config.spacing * .8;
    return { level: config.n, config, anchors, pads: [{ x: 60, y: 470, w: 130 }, ...anchors.map(a => ({ x: a.x + 65, y: 478, w: config.padWidth })), { x: finishX + 45, y: 478, w: 170 }],
        gems: anchors.map(a => ({ x: a.x + 42, y: a.y + 245 + (config.spacing - 210) * .35, collected: false })), finishX,
        obstacles: config.obstacles ? anchors.filter(a => a.id > 0 && a.id % 2 === 1).map(a => ({x: a.x + 100, y: 200, r: 21})) : [],
        started: false, targetId: null, ropeAge: 0, impact: null,
        x: 70, y: 300, previousX: 70, previousY: 300, vx: 205, vy: -35, rope: null, held: false, paused: false, training, trainingComplete: false, attachedOnce: false, releases: 0, grabs: 0,
        elapsedMs: 0, clockMs: 0, accumulatorMs: 0, passed: 0, errors: 0, lives: 3, score: 0, maxX: 70, ended: null };
}
export function candidate(s: World): Anchor | null {
    let best: Anchor | null = null, bestDistance = Infinity;
    for (const a of s.anchors) {
        const d = Math.hypot(a.x - s.x, a.y - s.y);
        if (a.spent || a.x < s.x - 28 || a.y > s.y - 35 || d > REACH || d < 45)
            continue;
        if (d < bestDistance) {
            best = a;
            bestDistance = d;
        }
    }
    const prior = s.targetId === null ? null : s.anchors[s.targetId];
    if (prior && !prior.spent && prior.x >= s.x - 28 && prior.y <= s.y - 35) {
        const d = Math.hypot(prior.x - s.x, prior.y - s.y);
        if (d >= 45 && d <= REACH && d <= bestDistance + 24) return prior;
    }
    return best;
}
function grab(s: World) { if (s.rope || !s.held)
    return false; const a = candidate(s); if (!a)
    return false; s.rope = { id: a.id, length: Math.hypot(s.x - a.x, s.y - a.y) }; s.ropeAge = 0; s.targetId = a.id; s.impact = {x:a.x,y:a.y,at:s.clockMs,kind:'grab'}; s.grabs++; s.attachedOnce = true; return true; }
export function hold(s: World) { if (s.paused || s.ended || s.trainingComplete)
    return false; s.started = true; s.held = true; return grab(s); }
export function release(s: World, gesture = true) { const had = !!s.rope; s.held = false; s.rope = null; if (had && gesture) {
    s.impact = {x:s.x,y:s.y,at:s.clockMs,kind:'release'};
    s.releases++;
    if (s.training && s.attachedOnce)
        s.trainingComplete = true;
} return had; }
export function cancel(s: World) { release(s, false); }
function updateScore(s: World) { s.score = Math.max(0, s.passed * 50 + s.gems.filter(g => g.collected).length * 25 + (s.ended === 'win' ? 250 : 0) - s.errors * 50); }
function respawn(s: World) {
    s.anchors.forEach(a => { a.spent = false; });
    s.targetId = null;
    s.ropeAge = 0;
    s.impact = {x:s.x,y:Math.min(520,s.y),at:s.clockMs,kind:'fall'};
    if (s.training) {
        cancel(s);
        s.x = s.previousX = 70;
        s.y = s.previousY = 300;
        s.vx = 205;
        s.vy = -35;
        s.attachedOnce = false;
        s.passed = 0;
        s.maxX = 70;
        s.gems.forEach(g => g.collected = false);
        return;
    }
    s.errors++;
    s.lives--;
    cancel(s);
    if (!s.lives) {
        s.ended = 'lose';
        return;
    }
    const checkpoint = s.passed ? s.anchors[s.passed - 1].x : 70;
    s.x = checkpoint;
    s.y = 300;
    s.vx = 205;
    s.vy = -100;
    s.previousX = s.x;
    s.previousY = s.y;
}
function step(s: World, dt: number, events: string[]) {
    s.previousX = s.x;
    s.previousY = s.y;
    s.clockMs += dt * 1000;
    const oldAnchorY = s.rope ? s.anchors[s.rope.id].y : 0;
    for (const a of s.anchors) if (a.moving) a.y = a.homeY + Math.sin(s.clockMs / 950 + a.id) * 20;
    s.targetId = candidate(s)?.id ?? null;
    if (!s.training)
        s.elapsedMs = Math.min(MAX_MS, s.elapsedMs + dt * 1000);
    if (s.held && !s.rope && grab(s))
        events.push('grab');
    s.vy += GRAVITY * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.rope) {
        s.ropeAge += dt;
        const a = s.anchors[s.rope.id], dx = s.x - a.x, dy = s.y - a.y, d = Math.hypot(dx, dy);
        if (d > s.rope.length) {
            const nx = dx / d, ny = dy / d;
            s.x = a.x + nx * s.rope.length;
            s.y = a.y + ny * s.rope.length;
            const radial = s.vx * nx + (s.vy - (a.y - oldAnchorY) / dt) * ny;
            if (radial > 0) {
                s.vx -= radial * nx;
                s.vy -= radial * ny;
            }
        }
        if (a.fragile && s.ropeAge >= 1.8) {
            a.spent = true; cancel(s); s.impact = {x:a.x,y:a.y,at:s.clockMs,kind:'break'}; events.push('break');
        }
    }
    // Swept floor crossing: platforms cannot be skipped by a long frame.
    if (s.vy > 0) {
        for (const p of s.pads) {
            if (s.previousY + 16 <= p.y && s.y + 16 >= p.y) {
                const fraction = (p.y - 16 - s.previousY) / (s.y - s.previousY), crossX = s.previousX + (s.x - s.previousX) * fraction;
                if (Math.abs(crossX - p.x) <= p.w / 2 + 8) {
                    s.y = p.y - 16;
                    s.vy = -395;
                    s.vx = Math.max(215, s.vx);
                    s.impact = {x:crossX,y:p.y,at:s.clockMs,kind:'bounce'};
                    events.push('bounce');
                    break;
                }
            }
        }
    }
    for (const g of s.gems)
        if (!g.collected && Math.hypot(s.x - g.x, s.y - g.y) < 34) {
            g.collected = true;
            s.impact = {x:g.x,y:g.y,at:s.clockMs,kind:'gem'};
            events.push('gem');
        }
    s.maxX = Math.max(s.maxX, s.x);
    while (s.passed < s.anchors.length && s.maxX > s.anchors[s.passed].x + 35) {
        s.passed++;
        events.push('pass');
    }
    const hit = s.obstacles.some(o => {
        const dx = s.x - s.previousX, dy = s.y - s.previousY, length = dx * dx + dy * dy,
            t = length ? Math.max(0, Math.min(1, ((o.x - s.previousX) * dx + (o.y - s.previousY) * dy) / length)) : 0;
        return Math.hypot(o.x - s.previousX - dx * t, o.y - s.previousY - dy * t) < o.r + 12;
    });
    if (hit) { respawn(s); events.push('fall'); }
    else if (s.x >= s.finishX && s.y < 525) {
        s.ended = 'win';
        cancel(s);
        events.push('win');
    }
    else if (s.y > 570 || s.x < -100) {
        respawn(s);
        events.push('fall');
    }
    if (!s.training && s.elapsedMs >= MAX_MS && !s.ended) {
        s.ended = 'time';
        cancel(s);
    }
    updateScore(s);
}
export function advance(s: World, deltaMs: number) {
    const events: string[] = [];
    if (s.paused || s.ended || !s.started || s.trainingComplete || (s.training && !s.attachedOnce) || !Number.isFinite(deltaMs) || deltaMs <= 0)
        return events;
    s.accumulatorMs += Math.min(100, deltaMs);
    while (s.accumulatorMs + 1e-8 >= STEP_MS && !s.ended && !s.trainingComplete) {
        s.accumulatorMs = Math.max(0, s.accumulatorMs - STEP_MS);
        step(s, STEP_MS / 1000, events);
    }
    return events;
}
export function stars(s: World): Stars | 0 { return s.ended === 'win' && !s.training ? Math.max(1, 3 - s.errors) as Stars : 0; }
export function pose(s: World) { const a = Math.min(1, s.accumulatorMs / STEP_MS); return { x: s.previousX + (s.x - s.previousX) * a, y: s.previousY + (s.y - s.previousY) * a }; }
