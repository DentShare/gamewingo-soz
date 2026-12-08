export type Cell = {
    x: number;
    y: number;
};
export type Pair = {
    id: number;
    solution: Cell[];
};
export type Snapshot = {
    paths: Cell[][];
    moves: number;
};
export type Board = {
    level: number;
    size: number;
    pairs: Pair[];
    seed: number;
    paths: Cell[][];
    moves: number;
    hintsUsed: number;
    elapsedMs: number;
    paused: boolean;
    training: boolean;
    trainingComplete: boolean;
    ended: 'win' | 'abandoned' | null;
    score: number;
    previous: Snapshot | null;
    gesture: {
        id: number;
        draft: Cell[];
        before: Snapshot;
    } | null;
};
export const MAX_SCORE = 1500;
export const LEVELS = Array.from({ length: 15 }, (_, i) => ({ n: i + 1, size: [5, 5, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8][i], pairs: [4, 5, 5, 6, 7, 7, 8, 9, 10, 10, 11, 12, 13, 14, 15][i] }));
export const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
export const key = (c: Cell) => `${c.x},${c.y}`;
const copy = (paths: Cell[][]) => paths.map(p => p.map(c => ({ ...c })));
function rng(seed: number) { let n = seed >>> 0; return () => { n += 0x6D2B79F5; let t = n; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function createBoard(level = 1, seed = 0x57494e + level * 997, training = false): Board {
    const def = LEVELS[Math.max(0, Math.min(14, Math.floor(level) - 1))], random = rng(seed), size = def.size;
    let cover: Cell[] = Array.from({ length: size * size }, (_, i) => ({ x: Math.floor(i / size) % 2 ? size - 1 - i % size : i % size, y: Math.floor(i / size) }));
    for (let i = 0; i < size * size * 22; i++) {
        if (random() < .5)
            cover.reverse();
        const p = cover[0];
        const neighbors = cover.map((c, j) => ({ c, j })).filter(({ c, j }) => j > 1 && Math.abs(c.x - p.x) + Math.abs(c.y - p.y) === 1);
        if (neighbors.length) {
            const k = neighbors[Math.floor(random() * neighbors.length)].j;
            cover = [...cover.slice(0, k).reverse(), ...cover.slice(k)];
        }
    }
    const lengths = Array(def.pairs).fill(3) as number[];
    for (let n = size * size - 3 * def.pairs; n > 0; n--)
        lengths[Math.floor(random() * lengths.length)]++;
    let offset = 0;
    const pairs = lengths.map((length, id) => { const solution = cover.slice(offset, offset + length); offset += length; return { id, solution }; });
    return { level: def.n, size, pairs, seed, paths: pairs.map(() => []), moves: 0, hintsUsed: 0, elapsedMs: 0, paused: false, training, trainingComplete: false, ended: null, score: 0, previous: null, gesture: null };
}
export const ready = (s: Board) => !s.paused && !s.ended && !s.trainingComplete;
export function endpoint(s: Board, c: Cell) { return s.pairs.find(p => same(c, p.solution[0]) || same(c, p.solution[p.solution.length - 1]))?.id ?? -1; }
export function connected(s: Board, id: number, path = s.paths[id]) { const p = s.pairs[id]; return path.length > 1 && ((same(path[0], p.solution[0]) && same(path[path.length - 1], p.solution[p.solution.length - 1])) || (same(path[0], p.solution[p.solution.length - 1]) && same(path[path.length - 1], p.solution[0]))); }
export const filled = (s: Board) => s.paths.reduce((n, p) => n + p.length, 0);
export const completed = (s: Board) => s.pairs.filter(p => connected(s, p.id)).length;
export function begin(s: Board, c: Cell) {
    if (!ready(s) || s.gesture || !Number.isInteger(c.x) || !Number.isInteger(c.y))
        return false;
    let id = endpoint(s, c), draft = [c];
    if (id < 0) {
        id = s.paths.findIndex(p => p.some(q => same(q, c)));
        if (id < 0)
            return false;
        draft = s.paths[id].slice(0, s.paths[id].findIndex(q => same(q, c)) + 1);
    }
    s.gesture = { id, draft: draft.map(q => ({ ...q })), before: { paths: copy(s.paths), moves: s.moves } };
    return true;
}
export function extend(s: Board, c: Cell) {
    const g = s.gesture;
    if (!ready(s) || !g || !Number.isInteger(c.x) || !Number.isInteger(c.y) || c.x < 0 || c.y < 0 || c.x >= s.size || c.y >= s.size)
        return false;
    const last = g.draft[g.draft.length - 1];
    if (Math.abs(last.x - c.x) + Math.abs(last.y - c.y) !== 1)
        return false;
    const back = g.draft.findIndex(q => same(q, c));
    if (back >= 0) {
        g.draft = g.draft.slice(0, back + 1);
        return true;
    }
    if (connected(s, g.id, g.draft))
        return false;
    if (endpoint(s, c) >= 0 && endpoint(s, c) !== g.id)
        return false;
    if (s.paths.some((p, id) => id !== g.id && p.some(q => same(q, c))))
        return false;
    g.draft.push({ ...c });
    return true;
}
function evaluate(s: Board) {
    if (s.training) {
        s.trainingComplete = completed(s) > 0;
        return;
    }
    if (completed(s) === s.pairs.length && filled(s) === s.size * s.size)
        s.ended = 'win';
    s.score = Math.max(0, s.pairs.length * 100 - Math.max(0, s.moves - s.pairs.length) * 10 - s.hintsUsed * 50);
}
export function commit(s: Board) {
    const g = s.gesture;
    if (!g)
        return false;
    s.gesture = null;
    if (!ready(s) || g.draft.length < 2 || JSON.stringify(g.draft) === JSON.stringify(g.before.paths[g.id]))
        return false;
    s.previous = g.before;
    s.paths[g.id] = g.draft;
    s.moves++;
    evaluate(s);
    return true;
}
export function cancel(s: Board) { s.gesture = null; }
export function undo(s: Board) { if (!ready(s) || s.gesture || !s.previous || s.training)
    return false; s.paths = copy(s.previous.paths); s.moves = s.previous.moves; s.previous = null; evaluate(s); return true; }
export function hint(s: Board) {
    if (!ready(s) || s.gesture || s.training || s.hintsUsed >= 2)
        return false;
    const pair = s.pairs.find(p => JSON.stringify(s.paths[p.id]) !== JSON.stringify(p.solution) && JSON.stringify([...s.paths[p.id]].reverse()) !== JSON.stringify(p.solution));
    if (!pair)
        return false;
    s.previous = { paths: copy(s.paths), moves: s.moves };
    const used = new Set(pair.solution.map(key));
    s.paths = s.paths.map((p, id) => id === pair.id ? pair.solution.map(c => ({ ...c })) : p.some(c => used.has(key(c))) ? [] : p);
    s.moves++;
    s.hintsUsed++;
    evaluate(s);
    return true;
}
export function advance(s: Board, delta: number) { if (ready(s) && !s.training && Number.isFinite(delta))
    s.elapsedMs += Math.max(0, Math.min(100, delta)); }
export function stars(s: Board) { if (s.training || s.ended !== 'win')
    return 0; const effective = s.moves + 2 * s.hintsUsed; return effective <= s.pairs.length + 2 ? 3 : effective <= s.pairs.length + 6 ? 2 : 1; }
/** Supercover grid walk: even a fast gesture visits each crossed cell. */
export function trace(a: Cell, b: Cell): Cell[] {
    if (![a.x, a.y, b.x, b.y].every(Number.isFinite))
        return [];
    let x = Math.floor(a.x), y = Math.floor(a.y);
    const tx = Math.floor(b.x), ty = Math.floor(b.y), dx = b.x - a.x, dy = b.y - a.y, sx = Math.sign(dx), sy = Math.sign(dy), out: Cell[] = [];
    let mx = dx === 0 ? Infinity : ((sx > 0 ? x + 1 : x) - a.x) / dx, my = dy === 0 ? Infinity : ((sy > 0 ? y + 1 : y) - a.y) / dy;
    for (let i = 0; i < 64 && (x !== tx || y !== ty); i++) {
        if (mx <= my) {
            x += sx;
            mx += 1 / Math.abs(dx);
        }
        else {
            y += sy;
            my += 1 / Math.abs(dy);
        }
        out.push({ x, y });
    }
    return out;
}
