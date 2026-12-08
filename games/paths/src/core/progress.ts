import { recordLevel } from '@gamewingo/game-progress';
import { stars, type Board } from './board';
export function recordPilotLevel(s: Board) { const n = stars(s); if (n)
    recordLevel('paths', s.level, n, s.score); return n; }
