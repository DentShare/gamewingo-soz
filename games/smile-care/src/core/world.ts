import { base, distanceToSegment, type Base, type Engine, type Gesture } from '@gamewingo/game-pilot/core';
import { C, circle, line, mix, polygon } from '@gamewingo/game-pilot/art';
export interface Task {
    tooth: number;
    kind: number;
    work: number;
    done: boolean;
}
export interface World extends Base {
    tasks: Task[];
    tool: number;
    finger: {
        x: number;
        y: number;
    } | null;
    wrong: boolean;
    cleaned: number;
    shine: number;
}
export const tooth = (i: number) => ({ x: 70 + (i % 6) * 44, y: i < 6 ? 216 : 280 });
export function create(level = 1): World { const b = base(level); return { ...b, tasks: Array.from({ length: 3 + b.level }, (_, i) => ({ tooth: i % 12, kind: i % 3, work: 0, done: false })), tool: 0, finger: null, wrong: false, cleaned: 0, shine: 0 }; }
function clean(s: World, p: Gesture) {
    for (const task of s.tasks) {
        if (task.done)
            continue;
        if (s.tasks.some(t => !t.done && t.tooth === task.tooth && s.tasks.indexOf(t) < s.tasks.indexOf(task)))
            continue;
        const q = tooth(task.tooth);
        if (distanceToSegment(q.x, q.y, s.finger?.x ?? p.x, s.finger?.y ?? p.y, p.x, p.y) > 20)
            continue;
        if (task.kind !== s.tool) {
            if (!s.wrong) {
                s.errors++;
                s.wrong = true;
            }
            continue;
        }
        task.work++;
        s.actions++;
        s.activated = true;
        s.shine = .2;
        if (task.work >= 3) {
            task.done = true;
            s.cleaned++;
            s.score += 25;
        }
        break;
    }
    if (s.cleaned === s.tasks.length)
        s.ended = 'win';
}
export const engine: Engine<World> = { create, input(s, p) { if (p.phase === 'down') {
        s.wrong = false;
        if (p.y >= 385 && p.y <= 460) {
            s.tool = Math.max(0, Math.min(2, Math.floor(p.x / 120)));
            return;
        }
        s.finger = { x: p.x, y: p.y };
        clean(s, p);
    }
    else if (p.phase === 'move' && s.finger && Math.hypot(p.x - s.finger.x, p.y - s.finger.y) >= 7) {
        clean(s, p);
        s.finger = { x: p.x, y: p.y };
    }
    else if (p.phase === 'up' || p.phase === 'cancel')
        s.finger = null; }, cancel(s) { s.finger = null; s.wrong = false; }, step(s, dt) { s.shine = Math.max(0, s.shine - dt); }, progress: s => [s.cleaned, s.tasks.length], labels: s => [0, 1, 2].map(i => ({ x: 60 + i * 120, y: 453, value: String(i + 1), size: 12, color: s.tool === i ? C.accent : C.muted })), draw(g, s) {
        g.fillStyle(mix(C.accent, C.surface, .91), 1).fillRoundedRect(0, 0, 360, 472, 16);
        g.fillStyle(C.chipBg, 1).fillRoundedRect(54, 32, 252, 312, 95);
        g.fillStyle(C.primarySoft, .25).fillEllipse(77, 174, 35, 24).fillEllipse(283, 174, 35, 24);
        for (const x of [127, 233]) {
            circle(g, x, 110, 27, C.surface);
            g.fillStyle(C.accentDark, 1).fillEllipse(x + 3, 113, 20, 29);
            g.fillStyle(C.surface, 1).fillCircle(x + 8, 106, 5);
            line(g, x - 15, 71, x + 12, 69, C.primaryPressed, 4);
        }
        g.fillStyle(C.primaryPressed, 1).fillRoundedRect(45, 181, 270, 141, 60);
        g.fillStyle(mix(C.primaryPressed, C.ink, .6), 1).fillRoundedRect(54, 190, 252, 124, 48);
        g.fillStyle(C.primary, .6).fillEllipse(180, 297, 136, 23);
        for (let i = 0; i < 12; i++) {
            const p = tooth(i), task = s.tasks.find(t => t.tooth === i && !t.done);
            g.fillStyle(C.ink, .1).fillRoundedRect(p.x - 17, p.y - 18, 35, 39, 9);
            g.fillStyle(C.surface, 1).fillRoundedRect(p.x - 17, p.y - 20, 34, 38, 9);
            if (task) {
                const color = [C.gold, C.accentSoft, C.primarySoft][task.kind];
                g.fillStyle(color, 1 - task.work * .22).fillCircle(p.x - 4, p.y - 2, 8).fillCircle(p.x + 6, p.y + 4, 6);
                if (task.kind === 1) {
                    g.lineStyle(1, C.surface, 1).strokeCircle(p.x - 4, p.y - 2, 7);
                }
            }
            else if (s.shine > 0) {
                line(g, p.x - 7, p.y, p.x + 7, p.y, C.gold, 2);
                line(g, p.x, p.y - 7, p.x, p.y + 7, C.gold, 2);
            }
        }
        for (let i = 0; i < 3; i++) {
            const x = 60 + i * 120;
            g.fillStyle(s.tool === i ? C.accent : C.surface, 1).fillRoundedRect(x - 48, 386, 96, 58, 12);
            if (i === 0) {
                line(g, x - 15, 426, x + 8, 401, s.tool === i ? C.surface : C.accent, 8);
                for (let j = 0; j < 4; j++)
                    line(g, x + 3 + j * 4, 398, x + 10 + j * 4, 405, C.gold, 3);
            }
            if (i === 1) {
                polygon(g, [{ x, y: 396 }, { x: x + 12, y: 417 }, { x, y: 430 }, { x: x - 12, y: 417 }], s.tool === i ? C.surface : C.accent);
            }
            if (i === 2) {
                for (let k = 0; k < 4; k++) {
                    const a = k * Math.PI / 4;
                    line(g, x - Math.cos(a) * 16, 415 - Math.sin(a) * 16, x + Math.cos(a) * 16, 415 + Math.sin(a) * 16, s.tool === i ? C.surface : C.gold, 3);
                }
            }
        }
    } };
