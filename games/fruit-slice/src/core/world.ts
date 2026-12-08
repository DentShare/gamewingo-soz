import { base, random, distanceToSegment, type Base, type Engine } from '@gamewingo/game-pilot/core';
import { C, COLORS, circle, line, polygon, mix } from '@gamewingo/game-pilot/art';
export interface Fruit {
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    kind: number;
    danger: boolean;
    cut: boolean;
}
export interface World extends Base {
    fruits: Fruit[];
    pieces: {
        x: number;
        y: number;
        vx: number;
        vy: number;
        color: number;
        life: number;
        side: number;
    }[];
    finger: {
        x: number;
        y: number;
    } | null;
    trail: {
        x: number;
        y: number;
        age: number;
    }[];
    sliced: number;
    target: number;
    lives: number;
    spawn: number;
    nextId: number;
    combo: number;
    wave: number;
    dangerEvery: number;
}
export function create(level = 1): World { const b = base(level); return { ...b, fruits: [], pieces: [], finger: null, trail: [], sliced: 0, target: 6 + Math.floor((b.level - 1) / 2) * 2, lives: 3, spawn: .05, nextId: 1, combo: 0, wave: 0, dangerEvery: 8 - Math.ceil((b.level - 1) / 2) }; }
function spawn(s: World) { const count = 2 + s.wave % 2; for (let i = 0; i < count; i++)
    s.fruits.push({ id: s.nextId++, x: 65 + i * 110 + random(s) * 25, y: 484, vx: (180 - (65 + i * 110)) * .32, vy: -570 - random(s) * 60, kind: Math.floor(random(s) * 4), danger: s.wave > 0 && s.wave % s.dangerEvery === 0 && i === count - 1, cut: false }); s.wave++; }
function swipe(s: World, x: number, y: number) {
    const a = s.finger ?? { x, y };
    if (Math.hypot(x - a.x, y - a.y) < 5)
        return;
    for (const f of s.fruits) {
        if (s.ended)
            break;
        if (f.cut || distanceToSegment(f.x, f.y, a.x, a.y, x, y) > 24)
            continue;
        f.cut = true;
        if (f.danger) {
            s.errors++;
            s.lives = Math.max(0, s.lives - 1);
            s.combo = 0;
            if (!s.lives)
                s.ended = 'lose';
        }
        else {
            s.actions++;
            s.sliced++;
            s.combo++;
            s.score += 20 + Math.min(5, s.combo) * 5;
            for (const side of [-1, 1])
                s.pieces.push({ x: f.x, y: f.y, vx: f.vx + side * 90, vy: -100, color: COLORS[f.kind], life: .65, side });
        }
    }
    s.trail.push({ x, y, age: 0 });
    s.finger = { x, y };
    if (s.sliced >= s.target)
        s.ended = 'win';
}
export const engine: Engine<World> = { create, input(s, p) { if (p.phase === 'down') {
        s.activated = true;
        s.finger = { x: p.x, y: p.y };
        s.combo = 0;
    }
    else if (p.phase === 'move' && s.finger)
        swipe(s, p.x, p.y);
    else if (p.phase === 'up') {
        if (s.finger)
            swipe(s, p.x, p.y);
        s.finger = null;
    }
    else if (p.phase === 'cancel')
        s.finger = null; }, cancel(s) { s.finger = null; s.combo = 0; s.trail = []; }, progress: s => [Math.min(s.sliced, s.target), s.target], labels: s => [{ x: 180, y: 30, value: '● '.repeat(Math.max(0, s.lives)).trim(), color: C.accent, size: 15 }], step(s, dt) { s.spawn -= dt; if (s.spawn <= 0) {
        spawn(s);
        s.spawn = 1.65;
    } for (const f of s.fruits) {
        f.vy += 810 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
    } for (const f of s.fruits) {
        if (s.ended)
            break;
        if (!f.cut && !f.danger && f.y > 530 && f.vy > 0) {
            f.cut = true;
            s.errors++;
            s.lives = Math.max(0, s.lives - 1);
            if (!s.lives)
                s.ended = 'lose';
        }
    } s.fruits = s.fruits.filter(f => f.y < 550 && !f.cut); for (const p of s.pieces) {
        p.x += p.vx * dt;
        p.vy += 700 * dt;
        p.y += p.vy * dt;
        p.life -= dt;
    } s.pieces = s.pieces.filter(p => p.life > 0); s.trail.forEach(p => p.age += dt); s.trail = s.trail.filter(p => p.age < .22); }, draw(g, s) {
        g.fillStyle(mix(C.primary, C.surface, .94), 1).fillRoundedRect(0, 0, 360, 472, 16);
        for (let y = 0; y < 472; y += 48)
            line(g, 0, y, 360, y, C.primary, .7, .05);
        for (const f of s.fruits) {
            circle(g, f.x, f.y, 23, f.danger ? C.ink : COLORS[f.kind]);
            if (f.danger) {
                line(g, f.x - 7, f.y - 7, f.x + 7, f.y + 7, C.surface, 3);
                line(g, f.x + 7, f.y - 7, f.x - 7, f.y + 7, C.surface, 3);
            }
            else {
                line(g, f.x, f.y - 21, f.x + 5, f.y - 30, C.accentDark, 3);
                polygon(g, [{ x: f.x + 3, y: f.y - 26 }, { x: f.x + 17, y: f.y - 31 }, { x: f.x + 13, y: f.y - 21 }], C.success);
            }
        }
        for (const p of s.pieces) {
            g.fillStyle(p.color, Math.min(1, p.life * 3)).fillCircle(p.x, p.y, 18);
            g.fillStyle(C.surface, .65).fillEllipse(p.x - p.side * 7, p.y, 7, 28);
        }
        for (let i = 1; i < s.trail.length; i++)
            line(g, s.trail[i - 1].x, s.trail[i - 1].y, s.trail[i].x, s.trail[i].y, C.surface, 5, 1 - s.trail[i].age / .22);
    } };
