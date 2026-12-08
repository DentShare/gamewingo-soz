import { buildLadder } from '@gamewingo/game-progress';
import { STORIES } from './content';
export const LEVELS=buildLadder(15,n=>({
  count:[2,3,4,4,4,5,5,5,5,5,5,5,5,5,5][n-1],
  hints:[3,3,3,2,1,3,2,1,1,1,1,1,1,0,0][n-1],
  padding:[12,12,12,12,12,12,12,12,10,8,6,4,2,2,0][n-1],
}),()=>({gold:0,silver:3}));
export const LEVERS={count:'more',hints:'less',padding:'less'} as const;
export const levelAt=(n:number)=>LEVELS[Math.min(15,Math.max(1,Math.floor(n)||1))-1];
export function contentFor(n:number,training=false){
  const level=levelAt(n),story=STORIES[Math.floor((level.n-1)/5)];
  const rotate=(level.n-1)%story.details.length;
  return{story,details:training?[story.details[0]]:[...story.details.slice(rotate),...story.details.slice(0,rotate)].slice(0,level.params.count)};
}
