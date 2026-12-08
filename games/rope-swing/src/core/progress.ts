import { recordLevel } from '@gamewingo/game-progress';
import { stars, type World } from './world';
export function recordPilotLevel(s: World) { const n = stars(s); if (n)
    recordLevel('rope-swing', s.level, n, s.score); return n; }
