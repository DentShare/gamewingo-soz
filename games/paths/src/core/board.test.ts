import { describe, it, expect, beforeEach } from 'vitest';
import { createBoard, begin, extend, commit, cancel, hint, undo, advance, stars, trace, LEVELS, key, connected, filled } from './board';
import { recordPilotLevel } from './progress';
import ru from '../i18n/ru.json';
import uz from '../i18n/uz.json';
function solve(s: ReturnType<typeof createBoard>) { for (const p of s.pairs) {
    expect(begin(s, p.solution[0])).toBe(true);
    for (const c of p.solution.slice(1))
        expect(extend(s, c)).toBe(true);
    expect(commit(s)).toBe(true);
} }
describe('solvable levels', () => {
    for (const l of LEVELS)
        it(`full cover ${l.n}`, () => { for (let seed = 1; seed <= 5; seed++) {
            const s = createBoard(l.n, seed);
            const cells = s.pairs.flatMap(p => p.solution);
            expect(new Set(cells.map(key)).size).toBe(s.size * s.size);
            expect(s.pairs.every(p => p.solution.length >= 3)).toBe(true);
            solve(s);
            expect(s.ended).toBe('win');
            expect(filled(s)).toBe(s.size * s.size);
            expect(stars(s)).toBe(3);
            expect(s.score).toBeLessThanOrEqual(1500);
        } });
    it('only one lever per level', () => { LEVELS.slice(1).forEach((l, i) => expect(Number(l.size > LEVELS[i].size) + Number(l.pairs > LEVELS[i].pairs)).toBe(1)); });
});
describe('safe drawing', () => {
    it('rejects jumps and foreign endpoints', () => { const s = createBoard(), p = s.pairs[0]; begin(s, p.solution[0]); expect(extend(s, { x: 99, y: 99 })).toBe(false); expect(extend(s, s.pairs[1].solution[0])).toBe(false); expect(extend(s, { x: NaN, y: 2 })).toBe(false); });
    it('cancel and tap preserve original', () => { const s = createBoard(), p = s.pairs[0]; begin(s, p.solution[0]); p.solution.slice(1).forEach(c => extend(s, c)); commit(s); const saved = JSON.stringify(s.paths); begin(s, p.solution[0]); cancel(s); expect(JSON.stringify(s.paths)).toBe(saved); begin(s, p.solution[0]); expect(commit(s)).toBe(false); expect(JSON.stringify(s.paths)).toBe(saved); expect(s.moves).toBe(1); });
    it('backtracks and undoes without refunding hints', () => { const s = createBoard(), p = s.pairs[0]; begin(s, p.solution[0]); extend(s, p.solution[1]); extend(s, p.solution[2]); extend(s, p.solution[1]); expect(s.gesture?.draft.length).toBe(2); commit(s); expect(connected(s, 0)).toBe(false); undo(s); expect(s.moves).toBe(0); hint(s); undo(s); expect(s.hintsUsed).toBe(1); hint(s); expect(hint(s)).toBe(false); });
    it('paused time and training are excluded', () => { const s = createBoard(1, 1, true); advance(s, 100); expect(s.elapsedMs).toBe(0); begin(s, s.pairs[0].solution[0]); s.pairs[0].solution.slice(1).forEach(c => extend(s, c)); commit(s); expect(s.trainingComplete).toBe(true); expect(s.ended).toBeNull(); expect(stars(s)).toBe(0); const real = createBoard(); real.paused = true; advance(real, 100); expect(real.elapsedMs).toBe(0); });
    it('fast drag visits intermediate cells', () => { expect(trace({ x: .5, y: .5 }, { x: 4.5, y: .5 })).toEqual([{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 }]); });
    it('does not win with connected pairs but unfilled cells', () => { const s = createBoard(); s.size = 3; s.pairs = [{ id: 0, solution: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }] }]; s.paths = [[]]; begin(s, { x: 0, y: 0 }); extend(s, { x: 1, y: 0 }); extend(s, { x: 2, y: 0 }); commit(s); expect(connected(s, 0)).toBe(true); expect(s.ended).toBeNull(); });
    it('cannot cross another line even away from endpoints', () => { const s = createBoard(); s.paths[1] = [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 }]; s.pairs[0].solution = [{ x: 2, y: 0 }, { x: 3, y: 0 }]; begin(s, { x: 2, y: 0 }); expect(extend(s, { x: 2, y: 1 })).toBe(false); });
});
describe('pilot isolation', () => { beforeEach(() => localStorage.clear()); it('writes only level progress', () => { localStorage.setItem('wallet', 'sentinel'); const s = createBoard(); solve(s); expect(recordPilotLevel(s)).toBe(3); expect(localStorage.getItem('wallet')).toBe('sentinel'); expect([...Array(localStorage.length)].map((_, i) => localStorage.key(i)).every(k => k === 'wallet' || k?.includes('paths'))).toBe(true); }); it('RU/UZ keys match', () => expect(Object.keys(uz).sort()).toEqual(Object.keys(ru).sort())); });
