import type { GameObjects } from 'phaser';
import { C, motionAllowed } from '@gamewingo/game-ui';
import { drawPlayers } from './players';
import type { Match, Point } from '../core/match';
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function ball(g: GameObjects.Graphics, p: Point, r: number, alpha = 1) { g.fillStyle(C.ink, .13 * alpha).fillEllipse(p.x, p.y + r * .9, r * 2.2, r * .6); g.fillStyle(C.surface, alpha).fillCircle(p.x, p.y, r); g.lineStyle(1, C.ink, .45 * alpha).strokeCircle(p.x, p.y, r); g.fillStyle(C.ink, alpha); for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    g.fillCircle(p.x + Math.cos(a) * r * .65, p.y + Math.sin(a) * r * .65, r * .17);
} g.fillCircle(p.x, p.y, r * .3); }
export function paint(g: GameObjects.Graphics, s: Match) {
    g.clear();
    g.fillStyle(C.accentDark).fillRoundedRect(24, 139, 352, 390, 24);
    for (let i = 1; i < 5; i++)
        g.fillStyle(C.accent, (i % 2 ? .16 : .38)).fillRect(24, 145 + i * 62, 352, 62);
    g.fillStyle(C.ink, .14).fillRoundedRect(44, 155, 312, 174, 10);
    g.fillStyle(C.surface, .13).fillRect(50, 160, 300, 160);
    g.lineStyle(1, C.surface, .23);
    for (let x = 50; x <= 350; x += 20)
        g.lineBetween(x, 160, x, 320);
    for (let y = 160; y <= 320; y += 20)
        g.lineBetween(50, y, 350, y);
    g.lineStyle(6, C.surface).beginPath().moveTo(50, 320).lineTo(50, 160).lineTo(350, 160).lineTo(350, 320).strokePath();
    g.lineStyle(2, C.surface, .5).beginPath().moveTo(25, 365).lineTo(75, 365).lineTo(110, 420).lineTo(290, 420).lineTo(325, 365).lineTo(375, 365).strokePath();
    g.strokeEllipse(200, 440, 180, 42);
    g.fillStyle(C.surface, .9).fillCircle(200, 485, 3);
    const attack = s.phase === 'aim' || s.phase.startsWith('player');
    // Trajectory sits behind the athletes, never across their faces or jerseys.
    if(s.phase==='aim'){
        g.lineStyle(2,C.surface,.35);
        for(let t=.12;t<.98;t+=.065)g.strokeCircle(lerp(200,s.aim.x,t),lerp(486,s.aim.y,t),1.5);
    }
    drawPlayers(g,s,!motionAllowed());
    if (s.phase === 'aim') {
        g.lineStyle(2, C.primarySoft).strokeCircle(s.aim.x, s.aim.y, 15).lineBetween(s.aim.x - 22, s.aim.y, s.aim.x + 22, s.aim.y).lineBetween(s.aim.x, s.aim.y - 22, s.aim.x, s.aim.y + 22);
        ball(g, { x: 200, y: 486 }, 14);
    }
    else if (s.phase === 'playerFlight' || s.phase === 'botFlight') {
        const t = Math.min(1, s.phaseMs / s.flightMs), p = s.shot!;
        for (let n = 2; n >= 0; n--) {
            const q = Math.max(0, t - n * .045);
            ball(g, { x: lerp(200, p.x, q), y: lerp(486, p.y, q) - Math.sin(q * Math.PI) * 48 }, lerp(14, 8, q), n ? .12 : 1);
        }
    }
    else if (s.shot)
        ball(g, s.shot, 8);
    else
        ball(g, { x: 200, y: 486 }, 14);
    if (!attack && s.phase === 'botFlight') {
        g.lineStyle(2, C.primarySoft, .8).strokeCircle(s.shot!.x, s.shot!.y, 18);
    }
    if (!attack) {
        g.lineStyle(2, C.surface, .6).strokeCircle(s.keeperTarget.x, s.keeperTarget.y, 21);
    }
    if (s.phase === 'aim') {
        g.fillStyle(C.slot).fillRoundedRect(45, 564, 310, 16, 8);
        g.fillStyle(C.accent, .75).fillRect(45 + 310 * .45, 564, 310 * .30, 16);
        g.fillStyle(C.primary).fillRoundedRect(45 + 310 * s.meter - 4, 558, 8, 28, 4);
    }
    else if (s.phase === 'defend') {
        g.fillStyle(C.slot).fillRoundedRect(45, 564, 310, 12, 6);
        g.fillStyle(C.accent).fillRoundedRect(45, 564, 310 * Math.max(.01, 1 - s.phaseMs / 1150), 12, 6);
    }
}
export function icon(g: GameObjects.Graphics) { g.fillStyle(C.accentDark).fillRoundedRect(137, 112, 126, 102, 20); g.lineStyle(5, C.surface).beginPath().moveTo(150, 188).lineTo(150, 128).lineTo(250, 128).lineTo(250, 188).strokePath(); g.lineStyle(1, C.surface, .3); for (let x = 160; x < 250; x += 15)
    g.lineBetween(x, 130, x, 185); for (let y = 145; y < 185; y += 15)
    g.lineBetween(150, y, 250, y); ball(g, { x: 218, y: 184 }, 19); }
