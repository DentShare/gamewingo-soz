import type { GameObjects } from 'phaser';
import { recordLevel, type Stars } from '@gamewingo/game-progress';
export const MAX_MS = 120000, MAX_SCORE = 10000, STEP = 1000 / 120;
export interface Base {
    durationLimitMs?: number;
    level: number;
    elapsedMs: number;
    clockMs: number;
    accumulatorMs: number;
    paused: boolean;
    training: boolean;
    activated: boolean;
    actions: number;
    errors: number;
    score: number;
    rng: number;
    ended: 'win' | 'lose' | 'time' | 'abandoned' | null;
}
export interface Gesture {
    phase: 'down' | 'move' | 'up' | 'cancel';
    x: number;
    y: number;
}
export interface Label {
    key?: string;
    x: number;
    y: number;
    value: string;
    size?: number;
    color?: number;
}
export interface Engine<W extends Base> {
    create(level: number): W;
    input(s: W, p: Gesture): void;
    step(s: W, dt: number): void;
    cancel(s: W): void;
    progress(s: W): [
        number,
        number
    ];
    draw(g: GameObjects.Graphics, s: W): void;
    labels(s: W): Label[];
}
export function base(level: number): Base { return { level: Math.max(1, Math.min(15, Math.floor(Number.isFinite(level) ? level : 1))), elapsedMs: 0, clockMs: 0, accumulatorMs: 0, paused: false, training: false, activated: false, actions: 0, errors: 0, score: 0, rng: 41729 + (Number.isFinite(level) ? level : 1) * 713, ended: null }; }
export function random(s: Base) { s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0; return s.rng / 4294967296; }
export function send<W extends Base>(engine: Engine<W>, s: W, p: Gesture) { if (s.paused || s.ended || !Number.isFinite(p.x) || !Number.isFinite(p.y))
    return; engine.input(s, p); }
export function advance<W extends Base>(engine: Engine<W>, s: W, delta: number) {
    if (s.paused || s.ended || !s.activated || !Number.isFinite(delta) || delta <= 0)
        return;
    s.accumulatorMs += Math.min(100, delta);
    while (s.accumulatorMs + 1e-8 >= STEP && !s.ended) {
        s.accumulatorMs = Math.max(0, s.accumulatorMs - STEP);
        s.clockMs += STEP;
        if (!s.training)
            s.elapsedMs = Math.min(s.durationLimitMs??MAX_MS, s.elapsedMs + STEP);
        engine.step(s, STEP / 1000);
        s.score = Math.max(0, Math.min(MAX_SCORE, Math.round(s.score)));
        if (!s.ended && s.elapsedMs >= (s.durationLimitMs??MAX_MS))
            s.ended = 'time';
    }
}
export function earnedStars(s: Base): Stars | 0 { return s.ended === 'win' && !s.training ? Math.max(1, 3 - Math.min(2, s.errors)) as Stars : 0; }
export function recordPilot(slug: string, s: Base) { const stars = earnedStars(s); if (stars)
    recordLevel(slug, s.level, stars, s.score); return stars; }
export function distanceToSegment(x: number, y: number, ax: number, ay: number, bx: number, by: number) { const dx = bx - ax, dy = by - ay, d = dx * dx + dy * dy, t = d ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / d)) : 0; return Math.hypot(x - ax - t * dx, y - ay - t * dy); }
