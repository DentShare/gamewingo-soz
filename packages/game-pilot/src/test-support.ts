import { describe, it, expect, beforeEach } from 'vitest';
import { advance, send, base, recordPilot, earnedStars, MAX_MS, type Base, type Engine } from './core';
export function contract<W extends Base>(slug: string, engine: Engine<W>, ru: Record<string, string>, uz: Record<string, string>) {
    describe(slug + ' shared pilot contract', () => {
        beforeEach(() => localStorage.clear());
        it('15 deterministic levels, finite UI geometry, no pre-input clock', () => { for (let n = 1; n <= 15; n++) {
            const s = engine.create(n);
            expect(s).toEqual(engine.create(n));
            expect(s.level).toBe(n);
            expect(engine.progress(s)[1]).toBeGreaterThan(0);
            for (const label of engine.labels(s)) {
                expect(Number.isFinite(label.x) && Number.isFinite(label.y)).toBe(true);
                if (label.key) { expect(ru[label.key]?.length).toBeGreaterThan(0); expect(uz[label.key]?.length).toBeGreaterThan(0); }
                else expect(label.value.length).toBeGreaterThan(0);
            }
            advance(engine, s, 100);
            expect(s.elapsedMs).toBe(0);
        } });
        it('pause freezes the whole state and ignores input, non-finite deltas are rejected', () => { const s = engine.create(1); s.activated = true; s.paused = true; const snapshot = JSON.stringify(s); advance(engine, s, 100); send(engine, s, { phase: 'down', x: 180, y: 200 }); expect(JSON.stringify(s)).toBe(snapshot); s.paused = false; advance(engine, s, NaN); expect(s.elapsedMs).toBe(0); });
        it('active clock is capped and ended states cannot be replayed', () => { const s = engine.create(1); s.activated = true; s.elapsedMs = MAX_MS - 1; advance(engine, s, 20); expect(s.ended).toBe('time'); expect(s.elapsedMs).toBe(MAX_MS); const snapshot = JSON.stringify(s); send(engine, s, { phase: 'down', x: 180, y: 200 }); advance(engine, s, 100); expect(JSON.stringify(s)).toBe(snapshot); });
        it('training never saves or advances active clock; only own ladder is written', () => { const s = engine.create(1); s.training = true; s.activated = true; advance(engine, s, 20); expect(s.elapsedMs).toBe(0); s.ended = 'win'; expect(recordPilot(slug, s)).toBe(0); for (const key of ['wingo:bonus', 'wingo:day', 'wingo:stats'])
            localStorage.setItem(key, 'unchanged'); s.training = false; expect(recordPilot(slug, s)).toBe(3); expect(localStorage.length).toBe(4); for (const key of ['wingo:bonus', 'wingo:day', 'wingo:stats'])
            expect(localStorage.getItem(key)).toBe('unchanged'); s.ended = 'lose'; expect(earnedStars(s)).toBe(0); });
        it('RU/UZ keys and placeholders match', () => { expect(Object.keys(ru).sort()).toEqual(Object.keys(uz).sort()); for (const key of Object.keys(ru)) {
            expect(ru[key].trim().length).toBeGreaterThan(0);
            expect(uz[key].trim().length).toBeGreaterThan(0);
            expect((ru[key].match(/\{\w+\}/g) ?? []).sort()).toEqual((uz[key].match(/\{\w+\}/g) ?? []).sort());
        } });
        it('invalid level input normalizes safely', () => { expect(engine.create(NaN).level).toBe(base(NaN).level); expect(engine.create(99).level).toBe(15); });
    });
}
