import type { GameObjects } from 'phaser';
import { C } from '@gamewingo/game-ui';
export { C };
export function mix(a: number, b: number, t: number) { const ch = (shift: number) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t); return (ch(16) << 16) | (ch(8) << 8) | ch(0); }
export const COLORS = [C.accent, C.primary, C.gold, C.success, mix(C.accent, C.primary, .55), mix(C.accent, C.ink, .3)];
export function circle(g: GameObjects.Graphics, x: number, y: number, r: number, c: number) { g.fillStyle(C.ink, .08).fillCircle(x, y + 3, r); g.fillStyle(c, 1).fillCircle(x, y, r); g.fillStyle(C.surface, .25).fillEllipse(x - r * .25, y - r * .35, r * .9, r * .42); }
export function line(g: GameObjects.Graphics, x: number, y: number, xx: number, yy: number, c: number, width = 3, alpha = 1) { g.lineStyle(width, c, alpha).lineBetween(x, y, xx, yy); g.fillStyle(c, alpha).fillCircle(x, y, width / 2).fillCircle(xx, yy, width / 2); }
export function polygon(g: GameObjects.Graphics, p: {
    x: number;
    y: number;
}[], color: number, alpha = 1) { g.fillStyle(color, alpha).beginPath().moveTo(p[0].x, p[0].y); for (const q of p.slice(1))
    g.lineTo(q.x, q.y); g.closePath().fillPath(); }
export function diamond(g: GameObjects.Graphics, x: number, y: number, r: number, c: number) { polygon(g, [{ x, y: y - r }, { x: x + r * .8, y }, { x, y: y + r }, { x: x - r * .8, y }], c); polygon(g, [{ x, y: y - r }, { x: x + r * .8, y }, { x, y: y + r * .25 }], mix(c, C.surface, .5)); }
