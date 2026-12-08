import {levelAt} from './levels';
export const TAU=Math.PI*2,SECTORS=12,GAP=94,MAX_MS=180000,MAX_SCORE=2000,STEP_MS=1000/120;
export type Ring={depth:number;sectors:('safe'|'gap'|'danger')[];cleared:boolean;clearedBy?:'gap'|'smash';clearedRotation?:number};
export type World={level:number;seed:number;rings:Ring[];rotation:number;targetRotation:number;rotationVelocity:number;previousRotation:number;previousBallZ:number;accumulatorMs:number;rotated:number;ballZ:number;vy:number;passed:number;chain:number;bestChain:number;smashes:number;errors:number;lives:number;score:number;elapsedMs:number;paused:boolean;training:boolean;trainingComplete:boolean;ended:'win'|'lose'|'time'|'abandoned'|null;bounceMs:number;flashMs:number;lastEvent:'bounce'|'pass'|'smash'|'danger'|'finish'|null};
export const wrap=(a:number)=>((a%TAU)+TAU)%TAU;
export const signed=(a:number)=>wrap(a+Math.PI)-Math.PI;
function random(seed:number){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
export function createWorld(level=1,seed=0x5716+level*997,training=false):World{
 const def=levelAt(level),rng=random(seed),rings:Ring[]=[];
 for(let i=0;i<def.rings;i++){
  const start=i===0?6:Math.floor(rng()*SECTORS),sectors:Ring['sectors']=Array(SECTORS).fill('safe');
  for(let j=0;j<def.gap;j++)sectors[(start+j)%SECTORS]='gap';
  const candidates=sectors.map((v,j)=>v==='safe'?j:-1).filter(j=>j>=0);
  for(let j=0;j<(training?0:def.hazards);j++){const at=Math.floor(rng()*candidates.length);sectors[candidates.splice(at,1)[0]]='danger';}
  rings.push({depth:i*GAP,sectors,cleared:false});
 }
 return{level:def.n,seed,rings,rotation:0,targetRotation:0,rotationVelocity:0,previousRotation:0,previousBallZ:-65,accumulatorMs:0,rotated:0,ballZ:-65,vy:0,passed:0,chain:0,bestChain:0,smashes:0,errors:0,lives:3,score:0,elapsedMs:0,paused:false,training,trainingComplete:false,ended:null,bounceMs:0,flashMs:0,lastEvent:null};
}
export function sectorAt(ring:Ring,rotation:number){return ring.sectors[Math.floor(wrap(Math.PI/2-rotation)/TAU*SECTORS)%SECTORS];}
export function gapRotation(ring:Ring){const indices=ring.sectors.map((v,i)=>v==='gap'?i:-1).filter(i=>i>=0);return wrap(Math.PI/2-(indices[Math.floor(indices.length/2)]+.5)*TAU/SECTORS);}
export function rotate(s:World,delta:number){if(s.paused||s.ended||s.trainingComplete||!Number.isFinite(delta))return false;const d=Math.max(-Math.PI,Math.min(Math.PI,delta));s.targetRotation=wrap(s.targetRotation+d);s.rotated+=Math.abs(d);return true;}
export function advance(s:World,delta:number){
 const events:NonNullable<World['lastEvent']>[]=[];
 if(s.paused||s.ended||s.trainingComplete||!Number.isFinite(delta))return events;
 s.accumulatorMs+=Math.max(0,Math.min(100,delta));
 while(s.accumulatorMs+1e-9>=STEP_MS&&!s.ended&&!s.trainingComplete){
  const ms=STEP_MS,dt=ms/1000;s.accumulatorMs=Math.max(0,s.accumulatorMs-ms);
  s.previousBallZ=s.ballZ;s.previousRotation=s.rotation;
  if(!s.training){s.elapsedMs=Math.min(MAX_MS,s.elapsedMs+ms);if(s.elapsedMs>=MAX_MS){s.ended='time';break;}}
  const error=signed(s.rotation-s.targetRotation),frequency=50,decay=Math.exp(-frequency*dt),step=(s.rotationVelocity+frequency*error)*dt;
  s.rotation=wrap(s.targetRotation+(error+step)*decay);
  s.rotationVelocity=(s.rotationVelocity-frequency*step)*decay;
  s.bounceMs=Math.max(0,s.bounceMs-ms);s.flashMs=Math.max(0,s.flashMs-ms);
  const previous=s.ballZ;s.vy=Math.min(1050,s.vy+1150*dt);s.ballZ+=s.vy*dt;
  const ring=s.rings[s.passed],depth=ring?.depth??s.rings.length*GAP;
  if(s.vy<=0||previous>depth||s.ballZ<depth)continue;
  if(!ring){s.ballZ=depth;s.vy=0;s.ended='win';s.score=Math.min(MAX_SCORE,s.score+250);s.lastEvent='finish';events.push('finish');break;}
  const kind=sectorAt(ring,s.rotation),charged=s.chain>=3;
  if(kind==='gap'||charged){
   ring.cleared=true;ring.clearedBy=kind==='gap'?'gap':'smash';ring.clearedRotation=s.rotation;s.passed++;s.score+=50;
   if(kind!=='gap'){s.smashes++;s.score+=50;s.chain=0;s.flashMs=150;s.lastEvent='smash';events.push('smash');}
   else{s.chain++;s.bestChain=Math.max(s.bestChain,s.chain);s.lastEvent='pass';events.push('pass');}
   if(s.training&&s.rotated>.15)s.trainingComplete=true;
  }else{
   s.ballZ=depth-.001;s.vy=-320;s.chain=0;s.bounceMs=180;
   if(kind==='danger'){s.errors++;s.lives--;s.score=Math.max(0,s.score-50);s.flashMs=180;s.lastEvent='danger';events.push('danger');if(s.lives===0)s.ended='lose';}
   else{s.lastEvent='bounce';events.push('bounce');}
  }
 }
 return events;
}
export function stars(s:World){return s.training||s.ended!=='win'?0:s.errors===0?3:s.errors===1?2:1;}
