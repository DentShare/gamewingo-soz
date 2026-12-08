import { describe, it, expect } from 'vitest';
import { advance, send, STEP } from './core';
import { engine as smile, tooth } from '../../../games/smile-care/src/core/world';
import { engine as jewel, legalMoves, matches } from '../../../games/jewel-match/src/core/world';
import { engine as runner, applyGate } from '../../../games/count-run/src/core/world';
import { engine as hill, ground as hillGround, LEVELS as hillLevels } from '../../../games/hill-drive/src/core/world';
import { engine as shell } from '../../../games/shell-jump/src/core/world';
import { engine as fruit } from '../../../games/fruit-slice/src/core/world';
import { engine as football } from '../../../games/token-football/src/core/world';
import { engine as sheep, deploy } from '../../../games/sheep-lanes/src/core/world';
describe('playable mechanics', () => {
    it('legacy pilot ladders change one numerical difficulty lever',()=>{
        const configs=[
            (n:number)=>{const s=smile.create(n);return [s.tasks.length];},
            (n:number)=>{const s=jewel.create(n);return [s.target];},
            (n:number)=>{const s=runner.create(n);return [s.rows.length];},
            (n:number)=>{const s=fruit.create(n);return [s.target,1/s.dangerEvery];},
        ];for(const params of configs)for(let n=2;n<=15;n++){const before=params(n-1),after=params(n);expect(after.filter((v,i)=>v>before[i])).toHaveLength(1);}
    });
    it('football keeps fair kickoff formations and identical shot power',()=>{
        for(let n=2;n<=15;n++){
            const before=football.create(n-1),after=football.create(n);
            expect(after.bodies).toEqual(before.bodies);
            expect(after.power).toBe(before.power);
            expect(after.target).toBeLessThanOrEqual(3);
        }
    });
    for (let n = 1; n <= 15; n++) {
        it(`smile ${n}: matching tools clean every target`, () => { const s = smile.create(n); while (s.cleaned < s.tasks.length) {
            const task = s.tasks.find(t => !t.done)!, p = tooth(task.tooth);
            send(smile, s, { phase: 'down', x: task.kind * 120 + 60, y: 420 });
            send(smile, s, { phase: 'up', x: task.kind * 120 + 60, y: 420 });
            for (let i = 0; i < 3; i++) {
                send(smile, s, { phase: 'down', ...p });
                send(smile, s, { phase: 'up', ...p });
            }
        } expect(s.ended).toBe('win'); expect(s.errors).toBe(0); });
        it(`jewels ${n}: legal moves and cascades reach goal`, () => { const s = jewel.create(n); expect(matches(s.board)).toHaveLength(0); for (let i = 0; i < 30 && !s.ended; i++) {
            const move = legalMoves(s.board)[0];
            expect(move).toBeDefined();
            for (const index of move) {
                const x = 19 + (index % 7 + .5) * 46, y = 48 + (Math.floor(index / 7) + .5) * 46;
                send(jewel, s, { phase: 'down', x, y });
                send(jewel, s, { phase: 'up', x, y });
            }
            for (let k = 0; k < 100 && s.phase !== 'idle' && !s.ended; k++)
                advance(jewel, s, 30);
        } expect(s.ended).toBe('win'); expect(s.collected).toBeGreaterThanOrEqual(s.target); expect(s.errors).toBe(0); });
        it(`runner ${n}: a visible winning route exists`, () => { const s = runner.create(n); for (let i = 0; i < 10000 && !s.ended; i++) {
            const row = s.rows.find(r => !r.done);
            if (row) {
                const left = applyGate(s.crowd, row.gates[0]), right = applyGate(s.crowd, row.gates[1]);
                send(runner, s, { phase: 'down', x: left > right ? 65 : 295, y: 350 });
            }
            advance(runner, s, 20);
        } expect(s.ended).toBe('win'); expect(s.crowd).toBeGreaterThanOrEqual(s.target); expect(s.errors).toBe(0); });
        it(`hills ${n}: controlled driving can reach finish`, () => {
            const s=hill.create(n);
            for(let i=0;i<6000&&!s.ended;i++){
                const ramp=hillLevels[n-1].ramp,safeSpeed=ramp>0&&Math.abs(s.x-ramp)<135?85:140;
                const direction=s.grounded?(s.vx>safeSpeed?-1:1):(s.angle+s.omega*.2>hillGround(s,s.x+s.vx*.15).angle?1:-1);
                if(s.throttle!==direction)send(hill,s,{phase:'down',x:direction===1?280:86,y:435});
                advance(hill,s,20);
            }
            expect(s.ended,JSON.stringify({x:s.x,errors:s.errors,jumps:s.jumps})).toBe('win');expect(s.taken.length).toBeGreaterThan(0);expect(s.errors).toBe(0);
        });
        it(`shell ${n}: timed double jumps can reach the door`, () => { const s = shell.create(n); for (let i = 0; i < 14000 && !s.ended; i++) {
            if (s.landed === s.platforms.length - 1) {
                send(shell, s, { phase: 'down', x: 132, y: 435 });
            }
            else {
                const p = s.platforms[s.landed + 1], discriminant = 390 * 390 + 1800 * (p.y - 14 - s.y), flight = discriminant >= 0 ? (390 + Math.sqrt(discriminant)) / 900 : -1, landing = s.x + 190 * flight;
                const second = s.jumps === 1 && flight > 0 && landing >= p.x + 8 && landing <= p.x + p.w - 8;
                if (s.onGround || second) {
                    send(shell, s, { phase: 'down', x: 291, y: 435 });
                    send(shell, s, { phase: 'up', x: 291, y: 435 });
                }
            }
            advance(shell, s, STEP);
        } expect(s.ended, JSON.stringify({ x: s.x, y: s.y, landed: s.landed, errors: s.errors })).toBe('win'); expect(s.errors).toBe(0); });
    }
    it('wrong smile tool cannot clean a mark', () => { const s = smile.create(1), p = tooth(0); send(smile, s, { phase: 'down', x: 180, y: 420 }); send(smile, s, { phase: 'up', x: 180, y: 420 }); send(smile, s, { phase: 'down', ...p }); expect(s.cleaned).toBe(0); expect(s.errors).toBe(1); });
    it('fruit long swipe cuts each fruit once and cancels safely', () => { const s = fruit.create(1); s.fruits = [{ id: 1, x: 160, y: 220, vx: 0, vy: 0, kind: 0, danger: false, cut: false }]; send(fruit, s, { phase: 'down', x: 70, y: 220 }); send(fruit, s, { phase: 'move', x: 260, y: 220 }); expect(s.sliced).toBe(1); send(fruit, s, { phase: 'move', x: 70, y: 220 }); expect(s.sliced).toBe(1); fruit.cancel(s); expect(s.finger).toBe(null); expect(s.pieces).toHaveLength(2); });
    it('danger consumes one attempt, not multiple hits', () => { const s = fruit.create(1); s.fruits = [{ id: 1, x: 160, y: 220, vx: 0, vy: 0, kind: 0, danger: true, cut: false }]; send(fruit, s, { phase: 'down', x: 70, y: 220 }); send(fruit, s, { phase: 'move', x: 260, y: 220 }); send(fruit, s, { phase: 'move', x: 70, y: 220 }); expect(s.lives).toBe(2); expect(s.errors).toBe(1); });
    it('a missed fruit wave cannot make lives negative or crash the HUD', () => { const s = fruit.create(1); s.activated = true; s.lives = 1; s.fruits = [0, 1, 2].map(id => ({ id, x: 60 + id * 80, y: 535, vx: 0, vy: 100, kind: 0, danger: false, cut: false })); advance(fruit, s, 20); expect(s.lives).toBe(0); expect(s.ended).toBe('lose'); expect(() => fruit.labels(s)).not.toThrow(); });
    it('football drag fires a token and the bot takes a turn', () => { const s = football.create(1), b = s.bodies[1]; send(football, s, { phase: 'down', x: b.x, y: b.y }); send(football, s, { phase: 'up', x: b.x, y: b.y + 65 }); expect(s.actions).toBe(1); expect(s.bodies[1].vy).toBeLessThan(0); for (let i = 0; i < 300 && !s.botShots; i++)
        advance(football, s, 20); expect(s.botShots).toBe(1); });
    it('football only a ball crossing the open goal after kickoff counts', () => { const s = football.create(1); s.kickoff = false; s.phase = 'moving'; s.activated = true; s.bodies[0].x = 180; s.bodies[0].y = 29; s.bodies[0].vy = -150; advance(football, s, STEP); expect(s.goals).toBe(1); expect(s.score).toBe(100); const b = s.bodies[0]; b.x = 60; b.y = 45; b.vy = -150; s.phase = 'moving'; advance(football, s, 100); expect(s.goals).toBe(1); expect(b.vy).toBeGreaterThan(0); });
    it('sheep match coins limit purchases; a paid ram wins a basic push', () => { const s = sheep.create(1); expect(deploy(s, 0, 0, 3)).toBe(false); s.coins = 5; expect(deploy(s, 0, 0, 3)).toBe(true); expect(s.coins).toBe(0); expect(deploy(s, 1, 0, 3)).toBe(false); deploy(s, 0, 1, 1); s.sheep[0].x = 170; s.sheep[1].x = 190; advance(sheep, s, 20); expect(s.sheep[0].vx).toBeGreaterThan(0); sheep.cancel(s); });
    it('sheep may reach the other side and score a real point', () => { const s = sheep.create(1); deploy(s, 0, 0, 1); s.enemyTimer = 100; for (let i = 0; i < 600 && !s.goals; i++)
        advance(sheep, s, 20); expect(s.goals).toBe(1); expect(s.score).toBe(75); });
});
