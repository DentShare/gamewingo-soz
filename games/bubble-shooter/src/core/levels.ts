import { buildLadder } from '@gamewingo/game-progress';
export const LEVELS = buildLadder(15, n => ({
  rows: [2,3,3,4,4,5,5,6,6,7,7,8,8,9,9][n-1],
  colors: [2,2,3,3,4,4,5,5,5,5,5,5,5,5,5][n-1],
  shots: [32,32,32,32,32,32,32,32,29,29,26,26,24,24,22][n-1],
}), (_n, p) => ({ gold: Math.min(p.shots - 4, Math.ceil(p.rows * 1.6 + p.colors)), silver: p.shots - 2 }));
export const LEVERS = { rows: 'more', colors: 'more', shots: 'less' } as const;
export const levelAt = (n: number) => LEVELS[Math.min(15, Math.max(1, Math.floor(n) || 1)) - 1];
