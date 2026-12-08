import type { GameObjects, Scene } from 'phaser';
import { C, motionAllowed } from '@gamewingo/game-ui';
import { WIDTH, HEIGHT, BALL_R, PADDLE_Y, PADDLE_H, type Arena, type Power } from '../core/arena';
export const FIELD_X = 25, FIELD_Y = 112;
export function icon(scene: Scene, x: number, y: number) {
  const g = scene.add.graphics().setPosition(x, y);
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) g.fillStyle([C.primary, C.primarySoft, C.accent][row])
    .fillRoundedRect(-65 + col * 34, -46 + row * 20, 28, 15, 4);
  g.fillStyle(C.primary).fillCircle(16, 27, 8).fillStyle(C.accent).fillRoundedRect(-30, 46, 60, 9, 4);
  return g;
}
function powerSymbol(g: GameObjects.Graphics, kind: Power, x: number, y: number) {
  g.lineStyle(2, C.white);
  if (kind === 'wide') g.lineBetween(x - 7, y, x + 7, y).lineBetween(x - 7, y - 4, x - 7, y + 4).lineBetween(x + 7, y - 4, x + 7, y + 4);
  if (kind === 'slow') g.strokeCircle(x, y, 7).lineBetween(x, y, x, y - 4).lineBetween(x, y, x + 4, y + 2);
  if (kind === 'multi') g.fillStyle(C.white).fillCircle(x - 5, y + 3, 3).fillCircle(x + 5, y + 3, 3).fillCircle(x, y - 5, 3);
}
export function paint(g: GameObjects.Graphics, s: Arena) {
  g.clear().fillStyle(C.surface).fillRoundedRect(0, 0, WIDTH, HEIGHT, 12);
  const palette = [C.primaryPressed, C.primary, C.primarySoft, C.accentDark, C.accent, C.accentSoft, C.accentDark];
  for (const b of s.bricks) if (b.hp > 0) {
    g.fillStyle(palette[b.row % palette.length]).fillRoundedRect(b.x, b.y, b.w, b.h, 5);
    if (b.hp > 1) g.lineStyle(2, C.white, 0.65).lineBetween(b.x + 8, b.y + 6, b.x + b.w - 8, b.y + 6);
    else if (b.maxHp > 1) g.lineStyle(1.5, C.white, 0.6).beginPath().moveTo(b.x + b.w / 2, b.y)
      .lineTo(b.x + b.w / 2 - 4, b.y + 9).lineTo(b.x + b.w / 2 + 3, b.y + 13).lineTo(b.x + b.w / 2 - 2, b.y + b.h).strokePath();
  }
  g.fillStyle(C.accent).fillRoundedRect(s.paddleX - s.paddleWidth / 2, PADDLE_Y, s.paddleWidth, PADDLE_H, 7);
  g.fillStyle(C.accentSoft).fillRoundedRect(s.paddleX - s.paddleWidth / 4, PADDLE_Y + 4, s.paddleWidth / 2, 3, 2);
  for (const b of s.balls) {
    if (motionAllowed() && !s.ready) g.lineStyle(4, C.primarySoft, 0.3).lineBetween(b.x - b.vx * .035, b.y - b.vy * .035, b.x, b.y);
    g.fillStyle(C.primary).fillCircle(b.x, b.y, BALL_R).fillStyle(C.primarySoft).fillCircle(b.x - 2.5, b.y - 2.5, 2.5);
  }
  for (const d of s.drops) {
    g.fillStyle(d.kind === 'wide' ? C.accentDark : d.kind === 'slow' ? C.primarySoft : C.primary).fillRoundedRect(d.x - 13, d.y - 13, 26, 26, 8);
    powerSymbol(g, d.kind, d.x, d.y);
  }
}
export function hearts(g: GameObjects.Graphics, lives: number) {
  g.clear();
  for (let i = 0; i < 3; i++) {
    const x = 215 + i * 27, y = FIELD_Y + HEIGHT + 25;
    g.fillStyle(i < lives ? C.primary : C.divider).fillCircle(x - 4, y - 3, 5).fillCircle(x + 4, y - 3, 5)
      .fillTriangle(x - 9, y - 2, x + 9, y - 2, x, y + 9);
  }
}
