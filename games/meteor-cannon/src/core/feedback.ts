import {playSound} from '@gamewingo/game-ui';
import type {World} from './world';

// Consume gameplay counters, never animation frames. One short impact per 75 ms.
const previous=new WeakMap<World,{hits:number;pickups:number;kills:number;shield:number;lastHit:number}>();
export function feedback(s:World){
 const p=previous.get(s)??{hits:0,pickups:0,kills:0,shield:0,lastHit:-Infinity};
 if(s.pickups>p.pickups)playSound('coin');
 if(s.shieldFx>p.shield)playSound('swipe');
 if(s.kills>p.kills)playSound('ok');
 else if(s.hits>p.hits&&s.clockMs-p.lastHit>=75){playSound('tap');p.lastHit=s.clockMs}
 previous.set(s,{hits:s.hits,pickups:s.pickups,kills:s.kills,shield:s.shieldFx,lastHit:p.lastHit});
}
