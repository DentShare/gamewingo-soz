export type Point = {
    x: number;
    y: number;
};
export type Phase = 'aim' | 'playerFlight' | 'playerFeedback' | 'defend' | 'botFlight' | 'botFeedback' | 'ended';
export type Match = {
    seed: number;
    rng: number;
    difficulty: number;
    round: number;
    phase: Phase;
    phaseMs: number;
    elapsedMs: number;
    paused: boolean;
    training: boolean;
    trainingComplete: boolean;
    ended: 'win' | 'lose' | 'draw' | 'abandoned' | null;
    aim: Point;
    meter: number;
    botKeeper: Point;
    botDive: Point;
    keeper: Point;
    keeperTarget: Point;
    shot: Point | null;
    botShot: Point | null;
    flightMs: number;
    last: 'goal' | 'save' | 'miss' | null;
    own: number;
    opponent: number;
    saves: number;
    accurate: number;
    streak: number;
    bestStreak: number;
    score: number;
    shots: number;
};
export const MAX_SCORE = 2200, GOAL = { left: 50, right: 350, top: 160, bottom: 320 };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
function random(s: Match) { s.rng = (s.rng + 0x6D2B79F5) >>> 0; let t = s.rng; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
function zone(s: Match): Point { return { x: [85, 200, 315][Math.floor(random(s) * 3)], y: random(s) < .5 ? 195 : 285 }; }
function prepareAttack(s: Match) { s.phase = 'aim'; s.phaseMs = 0; s.meter = .6; s.aim = { x: 200, y: 235 }; s.botKeeper = { x: 200, y: 288 }; s.botDive = zone(s); s.shot = null; s.botShot = null; s.last = null; }
function prepareDefense(s: Match) {
    s.phase = 'defend';
    s.phaseMs = 0;
    s.keeper = { x: 200, y: 288 };
    s.keeperTarget = { ...s.keeper };
    const d = s.difficulty / 15;
    s.botShot = { x: random(s) < .5 ? 75 + random(s) * (75 - 35 * d) : 325 - random(s) * (75 - 35 * d), y: 180 + random(s) * 115 };
    s.shot = null;
    s.last = null;
    s.flightMs = 1100 - d * 420;
}
export function createMatch(seed = Date.now() >>> 0, training = false, difficulty = 1): Match {
    const s: Match = { seed, rng: seed, difficulty: clamp(difficulty, 1, 15), round: 1, phase: 'aim', phaseMs: 0, elapsedMs: 0, paused: false, training, trainingComplete: false, ended: null, aim: { x: 200, y: 235 }, meter: .6, botKeeper: { x: 200, y: 288 }, botDive: { x: 200, y: 288 }, keeper: { x: 200, y: 288 }, keeperTarget: { x: 200, y: 288 }, shot: null, botShot: null, flightMs: 1000, last: null, own: 0, opponent: 0, saves: 0, accurate: 0, streak: 0, bestStreak: 0, score: 0, shots: 0 };
    prepareAttack(s);
    return s;
}
export const inGoal = (p: Point) => Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= GOAL.left && p.x <= GOAL.right && p.y >= GOAL.top && p.y <= GOAL.bottom;
export function aim(s: Match, p: Point) { if (s.paused || s.phase !== 'aim' || s.trainingComplete || !inGoal(p))
    return false; s.aim = { ...p }; return true; }
export function shoot(s: Match) {
    if (s.paused || s.phase !== 'aim' || s.trainingComplete || s.ended)
        return false;
    const m = s.training ? .6 : s.meter, accurate = m >= .45 && m <= .75;
    s.shots++;
    if (accurate) {
        s.accurate++;
        s.streak++;
        s.bestStreak = Math.max(s.bestStreak, s.streak);
    }
    else
        s.streak = 0;
    const spread = accurate ? 0 : 65;
    s.shot = { x: s.aim.x + (random(s) - .5) * spread, y: s.aim.y + (random(s) - .5) * spread };
    if (m < .18)
        s.shot.y = 365;
    if (m > .94)
        s.shot.y = 120;
    s.phase = 'playerFlight';
    s.phaseMs = 0;
    s.flightMs = 1000;
    return true;
}
export function moveKeeper(s: Match, p: Point) { if (s.paused || (s.phase !== 'defend' && s.phase !== 'botFlight') || !inGoal(p))
    return false; s.keeperTarget = { x: clamp(p.x, 65, 335), y: clamp(p.y, 175, 305) }; return true; }
function move(p: Point, target: Point, speed: number, dt: number) { const dx = target.x - p.x, dy = target.y - p.y, d = Math.hypot(dx, dy), step = Math.min(d, speed * dt / 1000); if (d > 0) {
    p.x += dx / d * step;
    p.y += dy / d * step;
} }
export function caught(ball: Point, keeper: Point) { return ((ball.x - keeper.x) / 44) ** 2 + ((ball.y - keeper.y) / 48) ** 2 <= 1; }
export function metrics(s: Match) { const win = Number(s.ended === 'win'); return { goals: s.own, saves: s.saves, accurate: s.accurate, bestStreak: s.bestStreak, win, winMargin: win ? Math.max(0, s.own - s.opponent) : 0, perfect: Number(!!win && s.own >= 5 && s.saves >= 3), shutout: Number(!!win && s.opponent === 0) }; }
function score(s: Match) { s.score = Math.min(MAX_SCORE, s.own * 100 + s.saves * 120 + s.accurate * 30 + (s.ended === 'win' ? 200 : 0)); }
function finishPair(s: Match) { if (s.round >= 5 && (s.own !== s.opponent || s.round === 8)) {
    s.ended = s.own > s.opponent ? 'win' : s.own < s.opponent ? 'lose' : 'draw';
    s.phase = 'ended';
    score(s);
}
else {
    s.round++;
    prepareAttack(s);
} }
export function advance(s: Match, delta: number) {
    if (s.paused || s.ended || s.trainingComplete || !Number.isFinite(delta))
        return null;
    const dt = clamp(delta, 0, 100);
    s.phaseMs += dt;
    if (!s.training)
        s.elapsedMs += dt;
    let event: Match['last'] = null;
    if (s.phase === 'aim')
        s.meter = s.training ? .6 : (Math.sin(s.phaseMs / 620) + 1) / 2;
    if (s.phase === 'playerFlight') {
        if (s.phaseMs > 260)
            move(s.botKeeper, s.botDive, 220 + s.difficulty * 4, dt);
        if (s.phaseMs >= s.flightMs) {
            s.last = !inGoal(s.shot!) ? 'miss' : caught(s.shot!, s.botKeeper) ? 'save' : 'goal';
            if (s.last === 'goal')
                s.own++;
            event = s.last;
            score(s);
            s.phase = 'playerFeedback';
            s.phaseMs = 0;
            if (s.training)
                s.trainingComplete = true;
        }
    }
    else if (s.phase === 'playerFeedback' && s.phaseMs >= 850)
        prepareDefense(s);
    else if (s.phase === 'defend' || s.phase === 'botFlight') {
        move(s.keeper, s.keeperTarget, 440, dt);
        if (s.phase === 'defend' && s.phaseMs >= 1150) {
            s.phase = 'botFlight';
            s.phaseMs = 0;
            s.shot = { ...s.botShot! };
        }
        else if (s.phase === 'botFlight' && s.phaseMs >= s.flightMs) {
            s.last = caught(s.shot!, s.keeper) ? 'save' : 'goal';
            if (s.last === 'save')
                s.saves++;
            else
                s.opponent++;
            event = s.last;
            score(s);
            s.phase = 'botFeedback';
            s.phaseMs = 0;
        }
    }
    else if (s.phase === 'botFeedback' && s.phaseMs >= 850)
        finishPair(s);
    return event;
}
