import { recordLevel, starsFor } from '@gamewingo/game-progress';
import { levelAt } from './levels';
import type { Board } from './board';
/** Pilot deliberately excludes missions, wallet and reward settlement. */
export function recordPilotLevel(s: Board) {
  if(s.training||s.ended!=='win')return 0;
  const stars=starsFor(levelAt(s.level).goals,s.shots);
  recordLevel('bubble-shooter',s.level,stars,s.score);return stars;
}
