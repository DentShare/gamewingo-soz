import {it} from 'vitest';
import {create,deploy,engine} from '../games/sheep-lanes/src/core/world';
import {advance} from '../packages/game-pilot/src/core';
it('traces visible responses to repeated free sheep',()=>{
 const s=create(15);let wave=0,goals=0,against=0;
 for(let tick=0;tick<6000&&!s.ended;tick++){
  if(tick%20===0)deploy(s,1,0);
  advance(engine,s,20);
  if(s.wave!==wave||s.goals!==goals||s.against!==against){console.log(JSON.stringify({time:Math.round(s.elapsedMs/100)/10,wave:s.wave,next:[s.nextLane,s.nextWeight],counter:s.counterWave,goals:s.goals,against:s.against,units:s.sheep.map(q=>[q.team,q.lane,q.weight,Math.round(q.x)])}));wave=s.wave;goals=s.goals;against=s.against;}
 }
});
