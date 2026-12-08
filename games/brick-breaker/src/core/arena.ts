export const WIDTH = 350, HEIGHT = 530, BALL_R = 8, PADDLE_Y = 474, PADDLE_H = 14;
export const STEP_MS = 1000 / 240, MAX_MS = 180_000, MAX_WAVES = 15;
export const MAX_SCORE = MAX_WAVES * (42 * 20 + 100);
export type Power = 'wide' | 'slow' | 'multi';
export interface Ball { id: number; x: number; y: number; vx: number; vy: number }
export interface Brick { id: number; x: number; y: number; w: number; h: number; hp: number; maxHp: number; row: number }
export interface Drop { x: number; y: number; kind: Power }
export interface Arena {
  seed: number; wave: number; waves: number; lives: number; score: number;
  bricks: Brick[]; balls: Ball[]; drops: Drop[]; destroyed: number; rally: number; bestRally: number; powerups: number;
  paddleX: number; targetX: number; paddleWidth: number; wideMs: number; slowMs: number;
  elapsedMs: number; remainder: number; ready: boolean; readyDelayMs: number; paused: boolean;
  training: boolean; trainingComplete: boolean; ended: 'lives' | 'time' | 'won' | null; nextBallId: number;
}
export interface ArenaEvent { type: 'brick' | 'armor' | 'paddle' | 'life' | 'wave' | 'power'; x?: number; y?: number; kind?: Power }
/** Each successive wave makes exactly one difficulty lever harder. */
export function difficulty(wave: number) {
  const table = [
    [4, 0, 280, 104], [5, 0, 280, 104], [5, 1, 280, 104], [5, 1, 310, 104], [6, 1, 310, 104],
    [6, 1, 310, 94], [6, 1, 340, 94], [6, 2, 340, 94], [7, 2, 340, 94], [7, 2, 340, 84],
    [7, 2, 370, 84], [7, 3, 370, 84], [7, 3, 400, 84], [7, 3, 400, 76], [7, 3, 430, 76],
  ];
  const [rows, armoredRows, speed, paddleWidth] = table[Math.max(0, Math.min(14, Math.floor(wave) - 1))];
  return { rows, armoredRows, speed, paddleWidth };
}
export function createBricks(wave: number, seed: number): Brick[] {
  const d = difficulty(wave), bricks: Brick[] = [];
  for (let row = 0; row < d.rows; row++) for (let col = 0; col < 6; col++) {
    const hp = row < d.armoredRows && (row + col + seed % 2) % 2 === 0 ? 2 : 1;
    bricks.push({ id: row * 6 + col, x: 13 + col * 55, y: 30 + row * 29, w: 49, h: 23, hp, maxHp: hp, row });
  }
  return bricks;
}
export function createArena(seed = 1, training = false): Arena {
  const s: Arena = { seed: seed >>> 0, wave: 1, waves: 0, lives: 3, score: 0,
    bricks: createBricks(1, seed), balls: [], drops: [], destroyed: 0, rally: 0, bestRally: 0, powerups: 0,
    paddleX: WIDTH / 2, targetX: WIDTH / 2, paddleWidth: 104, wideMs: 0, slowMs: 0,
    elapsedMs: 0, remainder: 0, ready: true, readyDelayMs: 0, paused: false,
    training, trainingComplete: false, ended: null, nextBallId: 1 };
  if (training) s.bricks = [{ id: 0, x: 143, y: 320, w: 64, h: 23, hp: 1, maxHp: 1, row: 0 }];
  dock(s); return s;
}
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
function dock(s: Arena) { s.balls = [{ id: s.nextBallId++, x: s.paddleX, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0 }]; s.ready = true; }
export function movePaddle(s: Arena, x: number) {
  if (!Number.isFinite(x) || s.paused || s.ended || s.trainingComplete) return;
  s.targetX = clamp(x, s.paddleWidth / 2, WIDTH - s.paddleWidth / 2);
}
export function launch(s: Arena): boolean {
  if (s.ended || s.paused || s.trainingComplete || !s.ready || s.readyDelayMs > 1e-7) return false;
  s.ready = false;
  const speed = difficulty(s.wave).speed;
  s.balls[0].vx = s.training ? 0 : speed * 0.27 * (s.seed % 2 ? 1 : -1);
  s.balls[0].vy = -Math.sqrt(speed * speed - s.balls[0].vx ** 2);
  return true;
}
function ballSpeed(s: Arena) { return difficulty(s.wave).speed * (s.slowMs > 0 ? 0.72 : 1); }
function normalize(b: Ball, speed: number, allowVertical = false) {
  const len = Math.hypot(b.vx, b.vy);
  if (!len) return;
  b.vx *= speed / len; b.vy *= speed / len;
  // Prevent an almost horizontal orbit from trapping a round indefinitely.
  if (Math.abs(b.vy) < speed * 0.35) { b.vy = Math.sign(b.vy || -1) * speed * 0.35; b.vx = Math.sign(b.vx || 1) * Math.sqrt(speed ** 2 - b.vy ** 2); }
  if (!allowVertical && Math.abs(b.vx) < speed * 0.12) { b.vx = Math.sign(b.vx || 1) * speed * 0.12; b.vy = Math.sign(b.vy || -1) * Math.sqrt(speed ** 2 - b.vx ** 2); }
}
/** Circle/AABB collision with an outward normal, including the inside-center case. */
export function contact(b: Ball, rect: {x: number; y: number; w: number; h: number}) {
  const cx = clamp(b.x, rect.x, rect.x + rect.w), cy = clamp(b.y, rect.y, rect.y + rect.h);
  const dx = b.x - cx, dy = b.y - cy, distance = Math.hypot(dx, dy);
  if (distance >= BALL_R) return null;
  if (distance > 1e-8) return { nx: dx / distance, ny: dy / distance, depth: BALL_R - distance };
  const edges = [
    { nx: -1, ny: 0, depth: BALL_R + b.x - rect.x },
    { nx: 1, ny: 0, depth: BALL_R + rect.x + rect.w - b.x },
    { nx: 0, ny: -1, depth: BALL_R + b.y - rect.y },
    { nx: 0, ny: 1, depth: BALL_R + rect.y + rect.h - b.y },
  ];
  return edges.sort((a, c) => a.depth - c.depth)[0];
}
export function applyPower(s: Arena, kind: Power): boolean {
  if (s.ended || s.training || s.paused || s.ready) return false;
  if (kind === 'wide') { s.wideMs = 10_000; s.paddleWidth = Math.min(148, difficulty(s.wave).paddleWidth + 44); }
  if (kind === 'slow') s.slowMs = 8000;
  if (kind === 'multi') {
    const source = s.balls[0];
    if (!source) return false;
    const angle = Math.atan2(source.vy, source.vx), speed = ballSpeed(s);
    for (const offset of [-0.38, 0.38]) if (s.balls.length < 5) {
      const b = { ...source, id: s.nextBallId++, vx: Math.cos(angle + offset) * speed, vy: Math.sin(angle + offset) * speed };
      normalize(b, speed); s.balls.push(b);
    }
  }
  s.powerups++;
  return true;
}
function resetPowers(s: Arena) { s.wideMs = 0; s.slowMs = 0; s.paddleWidth = difficulty(s.wave).paddleWidth; s.drops = []; }
function tick(s: Arena, events: ArenaEvent[]) {
  const dt = STEP_MS / 1000;
  if (!s.training) { s.elapsedMs = Math.min(MAX_MS, s.elapsedMs + STEP_MS); if (s.elapsedMs >= MAX_MS - 1e-7) { s.ended = 'time'; return; } }
  s.readyDelayMs = Math.max(0, s.readyDelayMs - STEP_MS);
  s.wideMs = Math.max(0, s.wideMs - STEP_MS); s.slowMs = Math.max(0, s.slowMs - STEP_MS);
  s.paddleWidth = s.wideMs > 0 ? Math.min(148, difficulty(s.wave).paddleWidth + 44) : difficulty(s.wave).paddleWidth;
  s.targetX = clamp(s.targetX, s.paddleWidth / 2, WIDTH - s.paddleWidth / 2);
  s.paddleX = clamp(s.paddleX + clamp(s.targetX - s.paddleX, -900 * dt, 900 * dt), s.paddleWidth / 2, WIDTH - s.paddleWidth / 2);
  if (s.ready) { s.balls[0].x = s.paddleX; return; }
  for (const b of s.balls) {
    normalize(b, ballSpeed(s), s.training);
    const oldY = b.y;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < BALL_R) { b.x = BALL_R; b.vx = Math.abs(b.vx); }
    if (b.x > WIDTH - BALL_R) { b.x = WIDTH - BALL_R; b.vx = -Math.abs(b.vx); }
    if (b.y < BALL_R) { b.y = BALL_R; b.vy = Math.abs(b.vy); }
    const paddle = { x: s.paddleX - s.paddleWidth / 2, y: PADDLE_Y, w: s.paddleWidth, h: PADDLE_H };
    if (b.vy > 0 && oldY <= PADDLE_Y && contact(b, paddle)) {
      const fraction = clamp((b.x - s.paddleX) / (s.paddleWidth / 2), -1, 1), angle = fraction * Math.PI / 3;
      b.x = clamp(b.x, BALL_R, WIDTH - BALL_R); b.y = PADDLE_Y - BALL_R - 0.05;
      b.vx = Math.sin(angle) * ballSpeed(s); b.vy = -Math.cos(angle) * ballSpeed(s);
      events.push({ type: 'paddle' });
    }
    for (const brick of s.bricks) {
      if (brick.hp <= 0) continue;
      const hit = contact(b, brick); if (!hit) continue;
      b.x += hit.nx * (hit.depth + 0.05); b.y += hit.ny * (hit.depth + 0.05);
      const dot = b.vx * hit.nx + b.vy * hit.ny;
      if (dot < -1e-7) {
        b.vx -= 2 * dot * hit.nx; b.vy -= 2 * dot * hit.ny; brick.hp--;
        if (brick.hp === 0) {
          s.destroyed++; s.rally++; s.bestRally = Math.max(s.bestRally, s.rally); s.score += 20;
          events.push({ type: 'brick', x: brick.x + brick.w / 2, y: brick.y + brick.h / 2 });
          if (s.training) { s.trainingComplete = true; return; }
          if (s.destroyed % 6 === 0) s.drops.push({ x: brick.x + brick.w / 2, y: brick.y + brick.h / 2,
            kind: (['wide', 'slow', 'multi'] as const)[(s.destroyed / 6 - 1) % 3] });
        } else events.push({ type: 'armor', x: brick.x + brick.w / 2, y: brick.y + brick.h / 2 });
      }
      break;
    }
  }
  s.balls = s.balls.filter(b => b.y - BALL_R <= HEIGHT);
  if (!s.balls.length) {
    if (s.training) { dock(s); return; }
    s.lives--; s.rally = 0; resetPowers(s); events.push({ type: 'life' });
    if (s.lives <= 0) { s.ended = 'lives'; return; }
    dock(s); s.readyDelayMs = 350;
  }
  if (s.bricks.every(b => b.hp === 0)) {
    s.waves++; s.score += 100; events.push({ type: 'wave' });
    if (s.wave >= MAX_WAVES) { s.ended = 'won'; return; }
    s.wave++; s.bricks = createBricks(s.wave, s.seed); resetPowers(s); dock(s); s.readyDelayMs = 900;
  }
  for (const drop of s.drops) {
    drop.y += 100 * dt;
    if (drop.y + 12 >= PADDLE_Y && drop.y - 12 <= PADDLE_Y + PADDLE_H && Math.abs(drop.x - s.paddleX) <= s.paddleWidth / 2 + 12) {
      if (applyPower(s, drop.kind)) events.push({ type: 'power', kind: drop.kind });
      drop.y = HEIGHT + 100;
    }
  }
  s.drops = s.drops.filter(d => d.y < HEIGHT + 12);
}
export function advance(s: Arena, deltaMs: number): ArenaEvent[] {
  const events: ArenaEvent[] = [];
  if (s.paused || s.ended || s.trainingComplete || !Number.isFinite(deltaMs) || deltaMs <= 0) return events;
  s.remainder += Math.min(100, deltaMs);
  while (s.remainder + 1e-8 >= STEP_MS && !s.ended && !s.trainingComplete) {
    tick(s, events); s.remainder = Math.max(0, s.remainder - STEP_MS);
  }
  return events;
}
