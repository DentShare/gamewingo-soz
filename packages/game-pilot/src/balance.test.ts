import {it,expect} from 'vitest';
import {advance,send,STEP} from './core';
import {engine as football,chooseShot,shoot} from '../../../games/token-football/src/core/world';
import {engine as sheep,deploy,TYPES} from '../../../games/sheep-lanes/src/core/world';
import {engine as hill,ground,LEVELS} from '../../../games/hill-drive/src/core/world';
import {engine as shell} from '../../../games/shell-jump/src/core/world';

it('reports scripted route timings, not human difficulty ratings',()=>{
 const rows:{game:string;level:number;seconds:number;result:string|null;errors:number}[]=[];
 for(let level=1;level<=15;level++){
  const f=football.create(level);for(let i=0;i<14500&&!f.ended;i++){if(f.phase==='player'){const q=chooseShot(f,0);shoot(f,q.id,q.dx,q.dy,0);}advance(football,f,STEP);}
  rows.push({game:'football',level,seconds:+(f.elapsedMs/1000).toFixed(1),result:f.ended,errors:f.errors});
  if(f.ended==='time')console.log('FOOTBALL_TIMEOUT',JSON.stringify({level,goals:f.goals,against:f.against,actions:f.actions,ball:f.bodies[0]}));
  const s=sheep.create(level);for(let i=0;i<6000&&!s.ended;i++){
   if(s.cooldown<=0){const weight=s.coins>=5?3:s.coins>=3?2:1;const lanes=[0,1,2].map(lane=>({lane,risk:s.sheep.filter(q=>q.lane===lane).reduce((v,q)=>v+(q.team===1?TYPES[q.weight-1].force*2:-.3),0)+(s.nextLane===lane?1:0)})).sort((a,b)=>a.risk-b.risk);for(const q of lanes)if(deploy(s,q.lane,0,weight))break;}
   advance(sheep,s,20);
  }rows.push({game:'sheep',level,seconds:+(s.elapsedMs/1000).toFixed(1),result:s.ended,errors:s.errors});
  const h=hill.create(level);for(let i=0;i<6000&&!h.ended;i++){
   const ramp=LEVELS[level-1].ramp,speed=ramp>0&&Math.abs(h.x-ramp)<135?85:140,direction=h.grounded?(h.vx>speed?-1:1):(h.angle+h.omega*.2>ground(h,h.x+h.vx*.15).angle?1:-1);
   if(h.throttle!==direction)send(hill,h,{phase:'down',x:direction===1?280:86,y:435});advance(hill,h,20);
  }rows.push({game:'hill',level,seconds:+(h.elapsedMs/1000).toFixed(1),result:h.ended,errors:h.errors});
  const p=shell.create(level);for(let i=0;i<14400&&!p.ended;i++){
   if(p.landed===p.platforms.length-1)send(shell,p,{phase:'down',x:132,y:435});
   else{const q=p.platforms[p.landed+1],d=390*390+1800*(q.y-14-p.y),t=d>=0?(390+Math.sqrt(d))/900:-1,x=p.x+190*t;
    if(p.onGround||(p.jumps===1&&t>0&&x>=q.x+8&&x<=q.x+q.w-8)){send(shell,p,{phase:'down',x:291,y:435});send(shell,p,{phase:'up',x:291,y:435});}}
   advance(shell,p,STEP);
  }rows.push({game:'shell',level,seconds:+(p.elapsedMs/1000).toFixed(1),result:p.ended,errors:p.errors});
 }
 for(const row of rows){expect(row.result,JSON.stringify(row)).not.toBeNull();if(row.game!=='football')expect(row.result,JSON.stringify(row)).toBe('win');}
 for(const game of ['football','sheep','hill','shell']){const sample=rows.filter(r=>r.game===game);console.log('BALANCE',JSON.stringify({game,min:Math.min(...sample.map(r=>r.seconds)),max:Math.max(...sample.map(r=>r.seconds)),wins:sample.filter(r=>r.result==='win').length,timeouts:sample.filter(r=>r.result==='time').map(r=>r.level),losses:sample.filter(r=>r.result==='lose').map(r=>r.level),errors:sample.reduce((n,r)=>n+r.errors,0)}));}
});
