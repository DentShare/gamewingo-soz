import { describe, it, expect, beforeEach } from 'vitest';
import { LEVELS, levelAt } from './levels';
import { createWorld as freshWorld, advance, hold, release, cancel, candidate, stars, MAX_SCORE, MAX_MS, STEP_MS, pose } from './world';
import { recordPilotLevel } from './progress';
import ru from '../i18n/ru.json';
import uz from '../i18n/uz.json';
function createWorld(level=1, training=false) { const s=freshWorld(level,training); if(!training)s.started=true; return s; }
describe('courses', () => {
    it('has 30 deterministic courses in six chapters with new skills introduced separately', () => { expect(LEVELS).toHaveLength(30); for (const [i, l] of LEVELS.entries()) {
        expect(createWorld(l.n)).toEqual(createWorld(l.n));
        expect(l.chapter).toBe(Math.floor(i/5));
        expect(l.anchors).toBeGreaterThanOrEqual(4);
        expect(l.anchors).toBeLessThanOrEqual(10);
        if(i<15)expect(l.moving||l.fragile||l.obstacles).toBe(false);
    } });
    it('clamps invalid level indexes', () => { expect(levelAt(NaN).n).toBe(1); expect(levelAt(-4).n).toBe(1); expect(levelAt(99).n).toBe(30); });
    for (const level of LEVELS)
        it(`course ${level.n} is winnable with hold/release and no falls`, () => {
            let s = createWorld(level.n);
            // Search actual input timings; do not move bodies or award wins.
            for (const threshold of [.4,.3,.5,.2,.6,.1,.7]) {
            s = createWorld(level.n);
            let wait = 0;
            for (let i = 0; i < 12000 && !s.ended; i++) {
                if (s.rope && s.x > s.anchors[s.rope.id].x + s.rope.length * threshold) {
                    release(s);
                    wait = 24;
                }
                else if (!s.rope && wait <= 0 && candidate(s))
                    hold(s);
                wait--;
                advance(s, STEP_MS);
            }
            if(s.ended==='win' && s.errors===0 && s.grabs>1 && s.gems.some(g=>g.collected))break;
            }
            expect(s.ended, JSON.stringify({ level: level.n, x: s.x, y: s.y, vx: s.vx, vy: s.vy, passed: s.passed, errors: s.errors })).toBe('win');
            expect(s.errors).toBe(0);
            expect(s.grabs).toBeGreaterThan(1);
            expect(s.gems.filter(g => g.collected).length).toBeGreaterThan(0);
            expect(stars(s)).toBe(3);
            expect(s.score).toBeLessThanOrEqual(MAX_SCORE);
        });
});
describe('physics and lifecycle', () => {
    it('waits for the first deliberate touch without spending time or lives',()=>{const s=freshWorld(30),before=JSON.stringify(s);advance(s,100);expect(JSON.stringify(s)).toBe(before);hold(s);advance(s,100);expect(s.elapsedMs).toBeGreaterThan(0);});
    it('moving anchors move and pause stops their clock',()=>{const s=createWorld(16),a=s.anchors.find(a=>a.moving)!;const y=a.y;advance(s,100);expect(a.y).not.toBe(y);s.paused=true;const frozen=JSON.stringify(s);advance(s,100);expect(JSON.stringify(s)).toBe(frozen);});
    it('fragile anchors expire and cannot immediately reattach',()=>{const s=createWorld(21),a=s.anchors.find(a=>a.fragile)!;s.x=a.x-80;s.y=a.y+200;s.vx=s.vy=0;expect(hold(s)).toBe(true);expect(s.rope?.id).toBe(a.id);s.ropeAge=1.795;const events=advance(s,STEP_MS);expect(events).toContain('break');expect(a.spent).toBe(true);expect(s.rope).toBe(null);expect(s.held).toBe(false);expect(candidate(s)?.id).not.toBe(a.id);});
    it('an obstacle collision costs one life and returns to a safe checkpoint',()=>{const s=createWorld(26),o=s.obstacles[0];s.x=o.x-50;s.y=o.y;s.vx=12000;s.vy=0;advance(s,STEP_MS);expect(s.errors).toBe(1);expect(s.lives).toBe(2);expect(s.x).toBe(s.anchors[s.passed-1].x);expect(s.obstacles.every(o=>Math.hypot(s.x-o.x,s.y-o.y)>o.r+12)).toBe(true);});
    it('hold really attaches, release keeps momentum and never auto-regrabs', () => { const s = createWorld(); expect(hold(s)).toBe(true); advance(s, 100); const v = [s.vx, s.vy]; expect(release(s)).toBe(true); expect([s.vx, s.vy]).toEqual(v); advance(s, 40); expect(s.rope).toBe(null); expect(s.held).toBe(false); });
    it('never stretches beyond rope length while attached', () => { const s = createWorld(); hold(s); for (let i = 0; i < 500 && !s.ended; i++) {
        advance(s, STEP_MS);
        if (s.rope) {
            const a = s.anchors[s.rope.id];
            expect(Math.hypot(a.x - s.x, a.y - s.y)).toBeLessThanOrEqual(s.rope.length + 1e-6);
        }
    } });
    it('no far-away grabs; holding waits for reach; cancel clears pending hold', () => { const s = createWorld(); s.x = -100; s.y = 300; expect(hold(s)).toBe(false); expect(s.held).toBe(true); s.x = 70; advance(s, STEP_MS); expect(s.rope).not.toBe(null); cancel(s); expect(s.rope).toBe(null); expect(s.held).toBe(false); expect(s.releases).toBe(0); });
    it('training waits for touch and completes only after real release', () => { const s = createWorld(1, true), initial = JSON.stringify(s); advance(s, 100); expect(JSON.stringify(s)).toBe(initial); hold(s); advance(s, 100); cancel(s); expect(s.trainingComplete).toBe(false); hold(s); release(s); expect(s.trainingComplete).toBe(true); expect(s.elapsedMs).toBe(0); expect(stars(s)).toBe(0); });
    it('pause freezes all state and rejects hold', () => { const s = createWorld(); s.paused = true; const initial = JSON.stringify(s); expect(hold(s)).toBe(false); advance(s, 100); expect(JSON.stringify(s)).toBe(initial); });
    it('a cancelled training attempt can fall and retry without getting stuck', () => { const s = createWorld(1, true); hold(s); cancel(s); s.y = 580; advance(s, STEP_MS); expect(s.ended).toBe(null); expect(s.errors).toBe(0); expect(s.lives).toBe(3); expect(s.attachedOnce).toBe(false); expect(hold(s)).toBe(true); release(s); expect(s.trainingComplete).toBe(true); });
    it('fixed physics is frame-rate independent', () => { const a = createWorld(), b = createWorld(); hold(a); hold(b); for (let i = 0; i < 60; i++)
        advance(a, 1000 / 60); for (let i = 0; i < 120; i++)
        advance(b, 1000 / 120); expect(a.x).toBeCloseTo(b.x, 6); expect(a.y).toBeCloseTo(b.y, 6); });
    it('swept platform crossing bounces even with high falling velocity', () => { const s = createWorld(); s.x = 60; s.y = 440; s.vx = 0; s.vy = 1800; advance(s, 100); expect(s.vy).toBeLessThan(0); expect(s.errors).toBe(0); });
    it('falls use checkpoints, do not replenish gems, and exhaust exactly three lives', () => { const s = createWorld(); s.passed = 2; s.gems[0].collected = true; for (let i = 0; i < 3; i++) {
        s.y = 580;
        advance(s, STEP_MS);
        expect(s.lives).toBe(2 - i);
        if (i < 2)
            expect(s.x).toBe(s.anchors[1].x);
    } expect(s.ended).toBe('lose'); expect(s.gems[0].collected).toBe(true); expect(stars(s)).toBe(0); });
    it('time is active, capped, finite; cannot score after end', () => { const s = createWorld(); advance(s, NaN); advance(s, -1); expect(s.elapsedMs).toBe(0); s.elapsedMs = MAX_MS - STEP_MS / 2; advance(s, STEP_MS); expect(s.elapsedMs).toBe(MAX_MS); expect(s.ended).toBe('time'); const done = JSON.stringify(s); advance(s, 100); hold(s); expect(JSON.stringify(s)).toBe(done); });
    it('visual pose interpolates finite positions', () => { const s = createWorld(); advance(s, STEP_MS * 1.5); const p = pose(s); expect(p.x).toBeGreaterThan(s.previousX); expect(p.x).toBeLessThan(s.x); expect(Number.isFinite(p.y)).toBe(true); });
    it('gems can be collected only once, even after crossing them again', () => { const s = createWorld(), gem = s.gems[0]; s.x = gem.x; s.y = gem.y; s.vx = s.vy = 0; advance(s, STEP_MS); const first = s.score; expect(gem.collected).toBe(true); s.x = gem.x; s.y = gem.y; advance(s, STEP_MS); expect(s.score).toBe(first); });
    it('score cap covers the longest course with every gem and no errors', () => expect(Math.max(...LEVELS.map(l => l.anchors * 75 + 250))).toBe(MAX_SCORE));
});
describe('pilot isolation and text', () => {
    beforeEach(() => localStorage.clear());
    it('writes only own ladder on win; no day, stats or wallet mutation', () => { for (const k of ['wingo:bonus', 'wingo:day', 'wingo:stats'])
        localStorage.setItem(k, 'unchanged'); const s = createWorld(); s.ended = 'win'; s.score = 550; expect(recordPilotLevel(s)).toBe(3); expect(localStorage.length).toBe(4); for (const k of ['wingo:bonus', 'wingo:day', 'wingo:stats'])
        expect(localStorage.getItem(k)).toBe('unchanged'); });
    it('losing/training do not save', () => { const s = createWorld(); s.ended = 'lose'; recordPilotLevel(s); s.ended = 'win'; s.training = true; recordPilotLevel(s); expect(localStorage.length).toBe(0); });
    it('RU/UZ keys and substitutions match with nonempty text', () => { expect(Object.keys(ru).sort()).toEqual(Object.keys(uz).sort()); for (const key of Object.keys(ru) as (keyof typeof ru)[]) {
        expect(ru[key].length).toBeGreaterThan(0);
        expect(uz[key].length).toBeGreaterThan(0);
        expect((ru[key].match(/\{\w+\}/g) ?? []).sort()).toEqual((uz[key].match(/\{\w+\}/g) ?? []).sort());
    } });
});
