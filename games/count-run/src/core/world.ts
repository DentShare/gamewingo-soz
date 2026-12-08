import { base, type Base, type Engine } from '@gamewingo/game-pilot/core';
import { C, circle, line, polygon, mix } from '@gamewingo/game-pilot/art';
export type Gate = {
    op: '+' | '-' | '×';
    value: number;
};
export interface Row {
    z: number;
    gates: [
        Gate,
        Gate
    ];
    enemy: number;
    done: boolean;
}
export interface World extends Base {
    rows: Row[];
    z: number;
    lane: number;
    targetLane: number;
    crowd: number;
    passed: number;
    finger: boolean;
    finish: number;
    target: number;
}
export function applyGate(n: number, g: Gate) { return Math.max(0, Math.min(250, g.op === '+' ? n + g.value : g.op === '-' ? n - g.value : n * g.value)); }
export function create(level = 1): World { const b = base(level), count = 4 + b.level; const rows: Row[] = Array.from({ length: count }, (_, i) => { const good: Gate = i % 3 === 2 ? { op: '×', value: 2 } : { op: '+', value: 5 + i % 4 }, bad: Gate = { op: '-', value: 3 + i % 5 }; return { z: 190 + i * 175, gates: (i % 2 ? [bad, good] : [good, bad]) as [
        Gate,
        Gate
    ], enemy: i % 3 === 2 ? 5 + Math.floor(i / 3) : 0, done: false }; }); return { ...b, rows, z: 0, lane: 0, targetLane: 0, crowd: 10, passed: 0, finger: false, finish: rows[rows.length - 1].z + 160, target: 10 }; }
export function project(z: number, lane: number) { const depth = Math.max(0, Math.min(1, 1 - z / 650)), scale = .18 + .82 * depth; return { x: 180 + lane * 102 * scale, y: 62 + 350 * depth * depth, scale }; }
export const engine: Engine<World> = { create, input(s, p) { if (p.phase === 'down' || p.phase === 'move' && s.finger) {
        s.finger = true;
        s.targetLane = Math.max(-1, Math.min(1, (p.x - 180) / 100));
        if (p.phase === 'down') {
            s.actions++;
            s.activated = true;
        }
    }
    else if (p.phase === 'up' || p.phase === 'cancel')
        s.finger = false; }, cancel(s) { s.finger = false; }, progress: s => [s.passed, s.rows.length], step(s, dt) { s.lane += (s.targetLane - s.lane) * (1 - Math.exp(-12 * dt)); s.z += 125 * dt; for (const row of s.rows)
        if (!row.done && s.z >= row.z) {
            row.done = true;
            const gate = row.gates[s.lane < 0 ? 0 : 1], before = s.crowd;
            s.crowd = applyGate(s.crowd, gate);
            if (s.crowd < before)
                s.errors++;
            if (row.enemy) {
                s.crowd = Math.max(0, s.crowd - row.enemy);
            }
            s.passed++;
            s.score += Math.max(0, s.crowd) * 2;
            if (!s.crowd)
                s.ended = 'lose';
        } if (s.z >= s.finish && !s.ended) {
        s.ended = s.crowd >= s.target ? 'win' : 'lose';
        if (s.ended === 'win')
            s.score += 250;
    } }, labels(s) { const out = [{ x: project(0, s.lane).x, y: 378, value: String(s.crowd), size: 22, color: C.accentDark }]; for (const row of s.rows) {
        const dz = row.z - s.z;
        if (row.done || dz < 0 || dz > 650)
            continue;
        for (let side = 0; side < 2; side++) {
            const p = project(dz, side === 0 ? -1 : 1);
            out.push({ x: p.x, y: p.y - 33 * p.scale, value: row.gates[side].op + row.gates[side].value, size: Math.max(12, 22 * p.scale), color: C.surface });
        }
        if (row.enemy) {
            const p = project(dz - 50, 0);
            out.push({ x: p.x, y: p.y - 4, value: '−' + row.enemy, size: 12, color: C.danger });
        }
    } return out; }, draw(g, s) {
        g.fillStyle(mix(C.accent, C.surface, .9), 1).fillRoundedRect(0, 0, 360, 472, 16);
        polygon(g, [{ x: 144, y: 55 }, { x: 216, y: 55 }, { x: 354, y: 450 }, { x: 6, y: 450 }], C.surface);
        for (let i = 0; i < 20; i++) {
            const z = (i * 45 - s.z % 45 + 700) % 700, p = project(z, 0);
            line(g, 180 - 150 * p.scale, p.y, 180 + 150 * p.scale, p.y, C.accent, 2, .12);
        }
        for (const row of [...s.rows].reverse()) {
            const dz = row.z - s.z;
            if (row.done || dz < 0 || dz > 650)
                continue;
            for (let side = 0; side < 2; side++) {
                const p = project(dz, side === 0 ? -1 : 1), good = row.gates[side].op !== '-';
                g.fillStyle(good ? C.success : C.primary, .85).fillRoundedRect(p.x - 46 * p.scale, p.y - 61 * p.scale, 92 * p.scale, 63 * p.scale, 4);
                line(g, p.x - 48 * p.scale, p.y, p.x - 48 * p.scale, p.y - 65 * p.scale, C.accentDark, 3 * p.scale);
            }
        }
        const p = project(0, s.lane), count = Math.min(28, s.crowd);
        for (let i = 0; i < count; i++) {
            const x = p.x + ((i % 6) - 2.5) * 9, y = 418 - Math.floor(i / 6) * 10;
            circle(g, x, y, 4, C.accent);
            line(g, x, y + 3, x, y + 11, C.accent, 4);
        }
        if (s.finish - s.z < 650) {
            const f = project(s.finish - s.z, 0);
            line(g, 180 - 150 * f.scale, f.y, 180 + 150 * f.scale, f.y, C.primary, 5);
        }
    } };
