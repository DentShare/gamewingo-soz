import { describe, it, expect, beforeEach } from 'vitest';
import { createMatch, aim, shoot, moveKeeper, advance, caught, metrics, MAX_SCORE } from './match';
import { CHALLENGES } from './challenges';
import { recordPilotRound } from './progress';
import ru from '../i18n/ru.json';
import uz from '../i18n/uz.json';
const tick = (s: ReturnType<typeof createMatch>, ms: number) => { for (let i = 0; i < ms; i += 20)
    advance(s, 20); };
describe('shooting and honest bot', () => {
    it('precommits independently from player aim', () => { const a = createMatch(42), b = createMatch(42); aim(a, { x: 75, y: 180 }); aim(b, { x: 325, y: 300 }); expect(a.botDive).toEqual(b.botDive); shoot(a); shoot(b); tick(a, 500); tick(b, 500); expect(a.botKeeper).toEqual(b.botKeeper); });
    it('allows one shot, finite targets and green-zone precision', () => { const s = createMatch(1); expect(aim(s, { x: NaN, y: 200 })).toBe(false); expect(aim(s, { x: 200, y: 600 })).toBe(false); aim(s, { x: 70, y: 170 }); s.meter = .6; expect(shoot(s)).toBe(true); expect(shoot(s)).toBe(false); expect(s.shot).toEqual({ x: 70, y: 170 }); expect(s.accurate).toBe(1); tick(s, 1000); expect(s.phase).toBe('playerFeedback'); expect(s.own).toBe(1); });
    it('weak and excessive power miss', () => { for (const power of [.1, .99]) {
        const s = createMatch(2);
        s.meter = power;
        shoot(s);
        tick(s, 1100);
        expect(s.last).toBe('miss');
        expect(s.own).toBe(0);
    } });
    it('keeper catches only at its actual bounded position', () => { const s = createMatch(3); s.phase = 'defend'; s.botShot = { x: 75, y: 180 }; moveKeeper(s, { x: 75, y: 180 }); advance(s, 20); expect(Math.hypot(s.keeper.x - 200, s.keeper.y - 288)).toBeCloseTo(8.8); expect(caught({ x: 75, y: 180 }, s.keeper)).toBe(false); tick(s, 1200); expect(s.phase).toBe('botFlight'); moveKeeper(s, s.botShot); tick(s, 1200); expect(s.saves).toBe(1); expect(s.opponent).toBe(0); });
    it('pause freezes all state, invalid delta ignored', () => { const s = createMatch(); shoot(s); s.paused = true; const snap = JSON.stringify(s); tick(s, 2000); advance(s, NaN); expect(JSON.stringify(s)).toBe(snap); });
    it('training ends after actual shot and never counts elapsed', () => { const s = createMatch(1, true); s.meter = .01; shoot(s); tick(s, 1500); expect(s.accurate).toBe(1); expect(s.trainingComplete).toBe(true); expect(s.elapsedMs).toBe(0); expect(s.ended).toBeNull(); });
});
describe('series boundary', () => {
    it('ties stop after eight pairs', () => { const s = createMatch(10); let guard = 0; while (!s.ended && guard++ < 10000) {
        if (s.phase === 'aim') {
            s.meter = .01;
            shoot(s);
        }
        if (s.phase === 'defend' || s.phase === 'botFlight')
            moveKeeper(s, s.botShot!);
        advance(s, 100);
    } expect(s.ended).toBe('draw'); expect(s.round).toBe(8); expect(s.shots).toBe(8); expect(s.own).toBe(0); expect(s.saves).toBe(8); expect(s.score).toBeLessThanOrEqual(MAX_SCORE); });
    it('a regulation win stops after five pairs', () => { const s = createMatch(11); for (let i = 0; i < 10000 && !s.ended; i++) {
        if (s.phase === 'aim') {
            aim(s, { x: s.botDive.x < 200 ? 330 : 70, y: 170 });
            s.meter = .6;
            shoot(s);
        }
        if (s.phase === 'defend' || s.phase === 'botFlight')
            moveKeeper(s, s.botShot!);
        advance(s, 50);
    } expect(s.ended).toBe('win'); expect(s.round).toBe(5); expect(metrics(s).perfect).toBe(1); expect(metrics(s).shutout).toBe(1); expect(s.score).toBe(1450); });
    it('difficulty locked and faster flight at later challenge', () => { const a = createMatch(3, false, 1), b = createMatch(3, false, 15); a.phase = b.phase = 'playerFeedback'; tick(a, 900); tick(b, 900); expect(b.flightMs).toBeLessThan(a.flightMs); expect(a.difficulty).toBe(1); });
});
describe('pilot progress', () => { beforeEach(() => localStorage.clear()); it('only records consecutive challenges and bests', () => { localStorage.setItem('wallet', 'unchanged'); const r = recordPilotRound({ slug: 'penalties', defs: CHALLENGES, metrics: { goals: 5, saves: 5, accurate: 5, bestStreak: 5, win: 1, winMargin: 5, perfect: 1, shutout: 1 }, score: 1450 }); expect(r.closed.length).toBe(15); expect(localStorage.getItem('wallet')).toBe('unchanged'); expect([...Array(localStorage.length)].map((_, i) => localStorage.key(i)).every(k => k === 'wallet' || k?.includes('penalties'))).toBe(true); }); it('keys RU/UZ match', () => expect(Object.keys(uz).sort()).toEqual(Object.keys(ru).sort())); });
