import {recordLevel,starsFor} from '@gamewingo/game-progress';
import {levelAt} from './levels';import type {Round} from './round';
export function recordPilotLevel(s:Round){
  if(s.training||s.ended!=='win')return 0;
  const stars=starsFor(levelAt(s.level).goals,s.mistakes+s.hintsUsed);
  recordLevel('differences',s.level,stars,s.score);return stars;
}
