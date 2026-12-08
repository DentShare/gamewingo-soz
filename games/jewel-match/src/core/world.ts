import { base, random, type Base, type Engine, type Gesture } from '@gamewingo/game-pilot/core';
import { C, COLORS, diamond, mix } from '@gamewingo/game-pilot/art';
export const N = 7, CELL = 46, LEFT = 19, TOP = 48;
export interface World extends Base {
    board: number[];
    selected: number | null;
    down: number | null;
    moves: number;
    collected: number;
    target: number;
    phase: 'idle' | 'swap' | 'clear' | 'fall' | 'shake';
    anim: number;
    pair: [
        number,
        number
    ] | null;
    matches: number[];
    cascade: number;
}
export function matches(board: number[]) { const out = new Set<number>(); for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
        const i = y * N + x, c = board[i];
        if (c < 0)
            continue;
        if (x < 5 && c === board[i + 1] && c === board[i + 2]) {
            let j = x;
            while (j < N && board[y * N + j] === c)
                out.add(y * N + j++);
        }
        if (y < 5 && c === board[i + N] && c === board[i + 2 * N]) {
            let j = y;
            while (j < N && board[j * N + x] === c)
                out.add(j++ * N + x);
        }
    } return [...out]; }
export function legalMoves(board: number[]) { const result: [
    number,
    number
][] = []; for (let i = 0; i < 49; i++)
    for (const j of [i % 7 < 6 ? i + 1 : -1, i < 42 ? i + 7 : -1]) {
        if (j < 0)
            continue;
        const copy = [...board];
        [copy[i], copy[j]] = [copy[j], copy[i]];
        if (matches(copy).length)
            result.push([i, j]);
    } return result; }
function fresh(s: World) { for (let attempt = 0; attempt < 100; attempt++) {
    s.board = [];
    for (let i = 0; i < 49; i++) {
        let c = Math.floor(random(s) * 4);
        while ((i % 7 >= 2 && s.board[i - 1] === c && s.board[i - 2] === c) || (i >= 14 && s.board[i - 7] === c && s.board[i - 14] === c))
            c = (c + 1) % 4;
        s.board.push(c);
    }
    if (legalMoves(s.board).length)
        return;
} throw new Error('Unable to generate playable jewel board'); }
export function create(level = 1): World { const b = base(level), s: World = { ...b, board: [], selected: null, down: null, moves: 24, collected: 0, target: 12 + (b.level - 1) * 3, phase: 'idle', anim: 0, pair: null, matches: [], cascade: 0 }; fresh(s); return s; }
function index(p: Gesture) { const x = Math.floor((p.x - LEFT) / CELL), y = Math.floor((p.y - TOP) / CELL); return x >= 0 && x < 7 && y >= 0 && y < 7 ? y * 7 + x : -1; }
function swap(s: World, a: number, b: number) {
    if (Math.abs(a % 7 - b % 7) + Math.abs(Math.floor(a / 7) - Math.floor(b / 7)) !== 1) {
        s.selected = b;
        return;
    }
    [s.board[a], s.board[b]] = [s.board[b], s.board[a]];
    s.matches = matches(s.board);
    s.selected = null;
    s.pair = [a, b];
    s.activated = true;
    if (!s.matches.length) {
        [s.board[a], s.board[b]] = [s.board[b], s.board[a]];
        s.phase = 'shake';
        s.anim = .16;
        s.errors++;
        return;
    }
    s.moves--;
    s.actions++;
    s.phase = 'swap';
    s.anim = .14;
    s.cascade = 0;
}
export const engine: Engine<World> = { create, input(s, p) { if (s.phase !== 'idle')
        return; const i = index(p); if (p.phase === 'down')
        s.down = i;
    else if (p.phase === 'up' && s.down !== null) {
        const d = s.down;
        s.down = null;
        if (i < 0 || d < 0)
            return;
        if (i !== d)
            swap(s, d, i);
        else if (s.selected === null)
            s.selected = i;
        else if (s.selected === i)
            s.selected = null;
        else
            swap(s, s.selected, i);
    } }, cancel(s) { s.down = null; }, progress: s => [Math.min(s.collected, s.target), s.target], labels: s => [{ x: 180, y: 401, value: `${s.moves}`, size: 25, color: C.accent }], step(s, dt) {
        if (s.phase === 'idle')
            return;
        s.anim -= dt;
        if (s.anim > 0)
            return;
        if (s.phase === 'shake') {
            s.phase = 'idle';
            s.pair = null;
            return;
        }
        if (s.phase === 'swap' || s.phase === 'fall') {
            s.matches = matches(s.board);
            if (!s.matches.length) {
                if (s.collected >= s.target) {
                    s.ended = 'win';
                    s.score += 250;
                }
                else if (!s.moves)
                    s.ended = 'lose';
                else if (!legalMoves(s.board).length)
                    fresh(s);
                s.phase = 'idle';
                s.pair = null;
                return;
            }
            s.phase = 'clear';
            s.anim = .2;
            return;
        }
        s.collected += s.matches.length;
        s.score += s.matches.length * 10;
        s.matches.forEach(i => s.board[i] = -1);
        for (let x = 0; x < 7; x++) {
            const column = [];
            for (let y = 6; y >= 0; y--)
                if (s.board[y * 7 + x] >= 0)
                    column.push(s.board[y * 7 + x]);
            for (let y = 6; y >= 0; y--)
                s.board[y * 7 + x] = column[6 - y] ?? Math.floor(random(s) * 4);
        }
        s.cascade++;
        if (s.cascade > 20) {
            fresh(s);
            s.cascade = 0;
        }
        s.phase = 'fall';
        s.anim = .18;
    }, draw(g, s) {
        g.fillStyle(mix(C.accent, C.surface, .94), 1).fillRoundedRect(0, 0, 360, 472, 16);
        g.fillStyle(C.accent, .08).fillRoundedRect(LEFT - 7, TOP - 7, CELL * 7 + 14, CELL * 7 + 14, 12);
        for (let i = 0; i < 49; i++) {
            const x = LEFT + (i % 7 + .5) * CELL, y = TOP + (Math.floor(i / 7) + .5) * CELL;
            g.fillStyle(C.surface, .7).fillRoundedRect(x - 21, y - 21, 42, 42, 6);
            if (i === s.selected)
                g.lineStyle(3, C.primary, 1).strokeRoundedRect(x - 21, y - 21, 42, 42, 6);
            const cleared = s.phase === 'clear' && s.matches.includes(i), r = cleared ? Math.max(1, 18 * s.anim / .2) : 18;
            let dx = 0, dy = 0;
            if (s.phase === 'swap' && s.pair?.includes(i)) {
                const other = s.pair[0] === i ? s.pair[1] : s.pair[0], t = s.anim / .14;
                dx = (other % 7 - i % 7) * CELL * t;
                dy = (Math.floor(other / 7) - Math.floor(i / 7)) * CELL * t;
            }
            diamond(g, x + dx, y + dy, r, COLORS[s.board[i]]);
        }
        g.lineStyle(2, C.accent, .4).strokeCircle(180, 402, 24);
        g.lineStyle(2, C.accent, 1).beginPath().moveTo(154, 400).lineTo(155, 388).lineTo(166, 391).strokePath();
    } };
