import type { GameObjects } from 'phaser';
import { C, VIEW_TOP, VIEW_BOTTOM, motionAllowed } from '@gamewingo/game-ui';
import { candidate, pose, type World } from '../core/world';
export const FIELD = { x: 20, y: 142, w: 360, h: 472 };
// A static aperture above the moving world keeps the same crisp bounds on Canvas
// and Phaser 4 WebGL, without a full-screen mask-filter render target each frame.
export function frame(g: GameObjects.Graphics, background = C.bg) {
    const { x, y, w, h } = FIELD, r = 16;
    g.fillStyle(background, 1).fillRect(0, VIEW_TOP, 400, y - VIEW_TOP).fillRect(0, y + h, 400, VIEW_BOTTOM - y - h).fillRect(0, y, x, h).fillRect(x + w, y, 400 - x - w, h);
    for (const [cx, cy, sx, sy] of [[x + r, y + r, -1, -1], [x + w - r, y + r, 1, -1], [x + r, y + h - r, -1, 1], [x + w - r, y + h - r, 1, 1]]) {
        g.beginPath().moveTo(cx + sx * r, cy + sy * r).lineTo(cx, cy + sy * r);
        for (let i = 0; i <= 12; i++) {
            const a = i / 12 * Math.PI / 2;
            g.lineTo(cx + sx * Math.sin(a) * r, cy + sy * Math.cos(a) * r);
        }
        g.closePath().fillPath();
    }
}
export function mix(a: number, b: number, t: number) { const channel = (shift: number) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t); return (channel(16) << 16) | (channel(8) << 8) | channel(0); }
export function theme(level: number) {
    const r = ((C.accent >> 16) & 255) / 255, g = ((C.accent >> 8) & 255) / 255, b = (C.accent & 255) / 255, max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    const hue = (d ? (max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6 : 0) + (level - 1) * .073;
    const h = ((hue % 1) + 1) % 1, c = .48, x = c * (1 - Math.abs((h * 6) % 2 - 1)), m = .32, v = h < 1 / 6 ? [c, x, 0] : h < 2 / 6 ? [x, c, 0] : h < 3 / 6 ? [0, c, x] : h < 4 / 6 ? [0, x, c] : h < 5 / 6 ? [x, 0, c] : [c, 0, x];
    return (Math.round((v[0] + m) * 255) << 16) | (Math.round((v[1] + m) * 255) << 8) | Math.round((v[2] + m) * 255);
}
type Point = {
    x: number;
    y: number;
};
function poly(g: GameObjects.Graphics, points: Point[], color: number, alpha = 1) { g.fillStyle(color, alpha).beginPath().moveTo(points[0].x, points[0].y); for (const p of points.slice(1))
    g.lineTo(p.x, p.y); g.closePath().fillPath(); }
function courier(g: GameObjects.Graphics, x: number, y: number, angle: number, clock: number, gripped: boolean, scale = 1, squash = 0, falling = false) {
    const cos = Math.cos(angle), sin = Math.sin(angle), point = (a: number, b: number) => ({ x: x + (a * (1 + squash * .25) * cos - b * (1 - squash * .3) * sin) * scale, y: y + (a * (1 + squash * .25) * sin + b * (1 - squash * .3) * cos) * scale });
    const line = (a: number, b: number, c: number, d: number, color: number, width = 5) => { const p = point(a, b), q = point(c, d); g.lineStyle(width * scale, color, 1).lineBetween(p.x, p.y, q.x, q.y); g.fillStyle(color, 1).fillCircle(p.x, p.y, width * scale / 2).fillCircle(q.x, q.y, width * scale / 2); };
    const kick = motionAllowed() ? Math.sin(clock / 170) * (gripped ? 2 : 5) : 0;
    poly(g, [point(-5, -9), point(-20, -5 + kick), point(-36, -10 - kick), point(-30, -1 - kick), point(-18, 3 + kick), point(-6, -3)], C.primary);
    line(-3, 8, -6, 14, C.accentDark, 6);
    line(4, 8, 9, 12, C.accentDark, 6);
    line(-3, 8, -9, 20 + kick, C.accentDark, 6);
    line(4, 8, 12, 17 - kick, C.accentDark, 6);
    line(-9, 20 + kick, -15, 20 + kick, C.ink, 5);
    line(12, 17 - kick, 17, 17 - kick, C.ink, 5);
    line(-5, -4, gripped ? -10 : -16, gripped ? -20 : falling ? -8 : 3, C.accentDark, 5);
    line(6, -4, gripped ? 11 : 16, gripped ? -19 : falling ? -10 : 1, C.accentDark, 5);
    const body = point(0, 2);
    g.fillStyle(C.accent, 1).fillCircle(body.x, body.y, 10 * scale);
    g.fillStyle(C.surface, .16).fillCircle(body.x - 3 * scale, body.y - 3 * scale, 6 * scale);
    line(-5, -1, 5, -1, C.accentSoft, 4);
    const head = point(0, -16);
    g.fillStyle(C.ink, .15).fillCircle(head.x, head.y + 1, 11 * scale);
    g.fillStyle(C.surface, 1).fillCircle(head.x, head.y, 10 * scale);
    const stripe = point(-3, -22);
    g.fillStyle(C.primary, 1).fillCircle(stripe.x, stripe.y, 3 * scale);
    const visor = point(3, -17);
    g.fillStyle(C.accentDark, 1).fillEllipse(visor.x, visor.y, 13 * scale, 7 * scale);
    g.fillStyle(C.surface, .7).fillCircle(visor.x + 2 * scale, visor.y - 1 * scale, 1.8 * scale);
    const parcel = point(-9, 2);
    g.fillStyle(C.chipBg, 1).fillRoundedRect(parcel.x - 5 * scale, parcel.y - 6 * scale, 8 * scale, 12 * scale, 2 * scale);
}
export class FlightVisual {
    camera = 0;
    velocity = 0;
    clock = 0;
    trail: Point[] = [];
    angle = 0;
    squash = 0;
    particles: (Point & {vx: number; vy: number; life: number; color: number})[] = [];
    private impactKey = '';
    advance(s: World, delta: number) {
        const dt = Math.min(100, Math.max(0, delta)) / 1000, target = Math.max(0, pose(s).x - 105), omega = 13, e = Math.exp(-omega * dt), d = this.camera - target, b = this.velocity + omega * d;
        this.camera = target + (d + b * dt) * e;
        this.velocity = (this.velocity - omega * b * dt) * e;
        this.clock += dt * 1000;
        this.angle += (Math.max(-.75, Math.min(.75, s.vx / 650 + (s.rope ? -.15 : s.vy / 1400))) - this.angle) * (1 - Math.exp(-12 * dt));
        this.squash *= Math.exp(-12 * dt);
        const impactKey = s.impact ? `${s.impact.at}:${s.impact.kind}` : '';
        if (s.impact && impactKey !== this.impactKey) {
            this.impactKey = impactKey;
            if (s.impact.kind === 'bounce') this.squash = 1;
            if (s.impact.kind === 'fall') { this.trail = []; this.camera = target; this.velocity = 0; }
            if (motionAllowed()) {
                const count = s.impact.kind === 'gem' ? 12 : 7;
                for (let i = 0; i < count; i++) {
                    const a = i / count * Math.PI * 2;
                    this.particles.push({x:s.impact.x,y:s.impact.y,vx:Math.cos(a)*75,vy:Math.sin(a)*65-25,life:.55,color:s.impact.kind==='gem'?C.gold:theme(s.level)});
                }
            }
        }
        for (const p of this.particles) { p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=100*dt; p.life-=dt; }
        this.particles=this.particles.filter(p=>p.life>0).slice(-48);
        if (Math.abs(this.camera - target) > 400) {
            this.camera = target;
            this.velocity = 0;
        }
        if (motionAllowed()) {
            this.trail.push(pose(s));
            if (this.trail.length > 9)
                this.trail.shift();
        }
        else { this.trail = []; this.particles = []; this.squash = 0; }
    }
}
export function paint(g: GameObjects.Graphics, s: World, v: FlightVisual) {
    g.clear();
    const color = theme(1 + s.config.chapter * 3), X = (x: number) => FIELD.x + x - v.camera, Y = (y: number) => FIELD.y + (y + 10) * .8;
    for (let i = 0; i < 24; i++)
        g.fillStyle(mix(color, C.surface, .68 + i * .009), 1).fillRect(FIELD.x, FIELD.y + i * FIELD.h / 24, FIELD.w, FIELD.h / 24 + 1);
    g.fillStyle(C.goldSoft, .5).fillCircle(FIELD.x+285, FIELD.y+75, 31);
    g.fillStyle(C.surface, .45).fillCircle(FIELD.x+285, FIELD.y+75, 24);
    // Two quiet parallax layers, independent of the game collision geometry.
    for (let layer = 0; layer < 2; layer++) {
        const speed = layer ? .27 : .11, spacing = layer ? 210 : 170, offset = v.camera * speed;
        for (let i = Math.floor(offset / spacing) - 1; i < Math.floor(offset / spacing) + 4; i++) {
            const x = FIELD.x + i * spacing - offset, y = FIELD.y + (layer ? 390 : 332);
            poly(g, [{ x: x - 90, y: FIELD.y + FIELD.h }, { x: x - 50, y: y + 30 }, { x: x + 15, y: y - 25 }, { x: x + 70, y: y + 55 }, { x: x + 140, y: FIELD.y + FIELD.h }], mix(color, C.surface, layer ? .42 : .66));
            if (layer && s.config.chapter % 2 === 0) {
                g.fillStyle(mix(color,C.ink,.15),.35).fillRoundedRect(x+15,y-45,16,92,5);
                g.fillStyle(color,.27).fillCircle(x+23,y-45,26);
            }
        }
    }
    for (let i = 0; i < 4; i++) {
        const x = FIELD.x + ((i * 143 - v.camera * .14) % 540 + 540) % 540 - 70, y = FIELD.y + 35 + (i % 2) * 42;
        g.fillStyle(C.surface, .75).fillEllipse(x, y, 70, 13).fillCircle(x - 9, y - 5, 12).fillCircle(x + 9, y - 3, 9);
    }
    for (const p of s.pads) {
        const x = X(p.x), age = s.impact?.kind==='bounce' && Math.abs(s.impact.y-p.y)<2 && Math.abs(s.impact.x-p.x)<p.w/2+12 ? (s.clockMs-s.impact.at)/1000 : 1,
            compression = motionAllowed() && age<.45 ? Math.sin(age/.45*Math.PI)*6 : 0, y = Y(p.y);
        if (x + p.w / 2 < 0 || x - p.w / 2 > 410)
            continue;
        g.fillStyle(C.ink, .06).fillEllipse(x, y + 22, p.w * .9, 10);
        g.fillStyle(mix(color, C.ink, .2), 1).fillRoundedRect(x - p.w / 2, y, p.w, 15-compression, 7);
        g.lineStyle(2,color,.7).beginPath().moveTo(x-15,y+15-compression).lineTo(x-9,y+22).lineTo(x+8,y+17).lineTo(x+14,y+25).strokePath();
        g.fillStyle(color, 1).fillRoundedRect(x - p.w / 2, y - 3, p.w, 10, 5);
        g.fillStyle(C.surface, .4).fillRoundedRect(x - p.w / 2 + 6, y - 2, p.w - 12, 3, 2);
        g.lineStyle(2, C.surface, .8).beginPath().moveTo(x - 8, y + 4).lineTo(x, y).lineTo(x + 8, y + 4).strokePath();
    }
    const nearby = s.rope ? s.anchors[s.rope.id] : candidate(s);
    for (const a of s.anchors) {
        const x = X(a.x), y = Y(a.y);
        if (x < -25 || x > 425)
            continue;
        const active = nearby?.id === a.id, passed = a.id < s.passed, anchorColor = a.fragile ? C.primary : color;
        if (a.moving) {
            g.lineStyle(2,color,.3).lineBetween(x,Y(a.homeY-20),x,Y(a.homeY+20));
            g.fillStyle(color,.25).fillCircle(x,Y(a.homeY-20),3).fillCircle(x,Y(a.homeY+20),3);
        }
        if (a.spent) { g.lineStyle(2,anchorColor,.3).strokeCircle(x,y,12); continue; }
        g.lineStyle(2, color, .15).lineBetween(x, FIELD.y - 5, x, y - 12);
        if (active) {
            const pulse = motionAllowed() ? Math.sin(v.clock / 220) * 2 : 0;
            g.lineStyle(2, color, .35).strokeCircle(x, y, 21 + pulse);
            g.fillStyle(color, .08).fillCircle(x, y, 20);
        }
        g.fillStyle(C.ink, .1).fillCircle(x, y + 3, 12);
        g.fillStyle(passed ? mix(anchorColor, C.surface, .4) : anchorColor, 1).fillCircle(x, y, 14);
        g.fillStyle(C.surface, 1).fillCircle(x, y, 7);
        g.fillStyle(anchorColor, 1).fillCircle(x, y, 3);
        if (a.fragile) {
            g.lineStyle(3,C.primary,1).beginPath().arc(x,y,19,-Math.PI/2,-Math.PI/2+Math.PI*2*(s.rope?.id===a.id?Math.max(0,1-s.ropeAge/1.8):1),false).strokePath();
        }
        if (active && !s.rope) {
            poly(g,[{x:x-5,y:y-29},{x:x+5,y:y-29},{x,y:y-23}],C.primary);
        }
    }
    for (const o of s.obstacles) {
        const x=X(o.x),y=Y(o.y),rotation=motionAllowed()?v.clock/1100:0;
        if(x < -30 || x > 430)continue;
        g.lineStyle(2,C.danger,.24).lineBetween(x,FIELD.y,x,y-20);
        g.fillStyle(C.danger,.13).fillEllipse(x,y,o.r*2+12,o.r*1.6+10);
        g.lineStyle(2,C.danger,.75).strokeEllipse(x,y,o.r*2,o.r*1.6);
        for(let i=0;i<4;i++){
            const a=rotation+i*Math.PI/2;
            g.lineStyle(7,C.danger,.85).lineBetween(x,y,x+Math.cos(a)*(o.r-4),y+Math.sin(a)*(o.r-4)*.8);
        }
        g.fillStyle(C.surface,1).fillCircle(x,y,5);
    }
    for (const gem of s.gems) {
        if (gem.collected)
            continue;
        const x = X(gem.x), y = Y(gem.y) + (motionAllowed() ? Math.sin(v.clock / 420 + gem.x) * 2 : 0);
        if (x < 0 || x > 400)
            continue;
        poly(g, [{ x, y: y - 10 }, { x: x + 8, y }, { x, y: y + 10 }, { x: x - 8, y }], C.gold);
        poly(g, [{ x, y: y - 10 }, { x: x + 8, y }, { x, y: y + 3 }], C.goldSoft);
        g.lineStyle(1, C.surface, .5).lineBetween(x - 4, y - 1, x, y - 6);
    }
    const finish = X(s.finishX), floor = Y(478);
    g.lineStyle(3, color, 1).lineBetween(finish, floor, finish, floor - 115);
    poly(g, [{ x: finish, y: floor - 115 }, { x: finish + 38, y: floor - 101 }, { x: finish, y: floor - 87 }], C.primary);
    g.fillStyle(C.surface, 1).fillCircle(finish, floor - 117, 4);
    const p = pose(s), x = X(p.x), y = Y(p.y);
    if (!s.rope && nearby) {
        const ax=X(nearby.x),ay=Y(nearby.y);
        for(let i=1;i<9;i++) g.fillStyle(color,.25).fillCircle(x+(ax-x)*i/9,y+(ay-y)*i/9,1.3);
    }
    if (s.rope) {
        const a = s.anchors[s.rope.id], ax = X(a.x), ay = Y(a.y), slack = Math.max(0, s.rope.length - Math.hypot(p.x - a.x, p.y - a.y));
        g.lineStyle(4, C.ink, .08).lineBetween(ax + 1, ay + 3, x + 1, y - 10);
        g.lineStyle(2.5, color, 1).beginPath().moveTo(ax, ay);
        for (let i = 1; i <= 12; i++) {
            const t = i / 12;
            g.lineTo(ax + (x - ax) * t, ay + (y - 12 - ay) * t + Math.sin(t * Math.PI) * slack * .3);
        }
        g.strokePath();
        // A short ballistic preview teaches the release direction, not the full route.
        for(let i=1;i<=6;i++){
            const t=i*.055;
            g.fillStyle(C.primary,.6-i*.065).fillCircle(X(p.x+s.vx*t),Y(p.y+s.vy*t+330*t*t),2.5-i*.2);
        }
    }
    for (let i = 0; i < v.trail.length; i++) {
        const q = v.trail[i];
        g.fillStyle(color, i / v.trail.length * .13).fillCircle(X(q.x) - 6, Y(q.y) + 3, 2 + i * .27);
    }
    for(const q of v.particles) g.fillStyle(q.color,Math.min(1,q.life*2)).fillCircle(X(q.x),Y(q.y),2.5);
    courier(g, x, y, v.angle, s.clockMs, !!s.rope, 1.1, v.squash, s.vy>80);
    if(s.ended==='win' && motionAllowed()) {
        for(let i=0;i<20;i++){
            const age=v.clock/700+i,px=FIELD.x+((i*79+Math.sin(age)*20)%FIELD.w),py=FIELD.y+((age*63+i*31)%FIELD.h);
            g.fillStyle(i%2?C.primary:C.gold,.75).fillRoundedRect(px,py,4,8,1);
        }
    }
    g.fillStyle(C.surface,.75).fillRoundedRect(FIELD.x+14,FIELD.y+12,FIELD.w-28,4,2);
    g.fillStyle(color,1).fillRoundedRect(FIELD.x+14,FIELD.y+12,Math.max(4,(FIELD.w-28)*Math.min(1,s.maxX/s.finishX)),4,2);
}
export function icon(g: GameObjects.Graphics, level = 1) { const color = theme(level); g.fillStyle(color, .08).fillCircle(200, 164, 64); g.lineStyle(3, color, 1).lineBetween(159, 122, 207, 176); g.fillStyle(color, 1).fillCircle(159, 122, 12); g.fillStyle(C.surface, 1).fillCircle(159, 122, 6); courier(g, 207, 190, .3, 0, true, 1.25); g.lineStyle(2, color, .24).beginPath().moveTo(247, 155).lineTo(265, 141).strokePath(); g.fillStyle(color, .45).fillCircle(270, 137, 7); }
