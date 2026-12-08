import {C} from '@gamewingo/game-ui';
import {STEP_MS,signed,wrap,type World,type Ring} from '../core/world';

export type Palette={main:number;pole:number;ball:number;ballDark:number;background:number};
export const mix=(a:number,b:number,t:number)=>{
 const channel=(shift:number)=>Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t);
 return (channel(16)<<16)|(channel(8)<<8)|channel(0);
};
function hsl(color:number){
 const r=((color>>16)&255)/255,g=((color>>8)&255)/255,b=(color&255)/255,max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
 const h=d===0?0:max===r?((g-b)/d+(g<b?6:0))/6:max===g?((b-r)/d+2)/6:((r-g)/d+4)/6;
 return {h,s:d===0?0:d/(1-Math.abs(2*l-1)),l};
}
function rgb(h:number,s:number,l:number){
 const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h*6)%2-1)),m=l-c/2;
 const [r,g,b]=h<1/6?[c,x,0]:h<2/6?[x,c,0]:h<3/6?[0,c,x]:h<4/6?[0,x,c]:h<5/6?[x,0,c]:[c,0,x];
 return (Math.round((r+m)*255)<<16)|(Math.round((g+m)*255)<<8)|Math.round((b+m)*255);
}
/** Every gameplay hue is derived from the brand accent, never a second hardcoded RGB palette. */
export function levelPalette(level:number):Palette{
 const i=Math.max(0,Math.min(14,Math.floor(level)-1)),seed=hsl(C.accent),offset=[0,.12,.25,-.35,-.08,.05,.31,-.30,.17,-.04,.26,.08,-.32,.01,.34][i];
 const hue=(seed.h+offset+1)%1,main=rgb(hue,Math.min(.62,seed.s*1.5+(i%3)*.035),seed.l+.045-Math.floor(i/5)*.015);
 const ball=hue>.045&&hue<.23?C.accentDark:C.primary;
 return {main,pole:mix(main,C.ink,.44),ball,ballDark:mix(ball,C.ink,.24),background:mix(C.surface,main,.035)};
}
export type Arc={start:number;end:number;kind:'safe'|'danger';startCap:boolean;endCap:boolean};
export function ringArcs(ring:Ring):Arc[]{
 const runs:{start:number;end:number;kind:Ring['sectors'][number]}[]=[];
 ring.sectors.forEach((kind,i)=>{const last=runs[runs.length-1];if(last?.kind===kind)last.end=i+1;else runs.push({start:i,end:i+1,kind});});
 return runs.filter(r=>r.kind!=='gap').map(r=>({start:r.start*Math.PI/6,end:r.end*Math.PI/6,kind:r.kind as 'safe'|'danger',startCap:ring.sectors[(r.start+11)%12]==='gap',endCap:ring.sectors[r.end%12]==='gap'}));
}
export function renderPose(s:World){
 const t=s.ended||s.trainingComplete?1:Math.max(0,Math.min(1,s.accumulatorMs/STEP_MS));
 return{z:s.previousBallZ+(s.ballZ-s.previousBallZ)*t,rotation:wrap(s.previousRotation+signed(s.rotation-s.previousRotation)*t)};
}
export type RingEffect={index:number;rotation:number;age:number;smash:boolean};
export class TowerVisual{
 cameraZ=0;cameraVelocity=0;cameraTarget=0;time=0;observedPassed=0;effects:RingEffect[]=[];
 advance(s:World,delta:number,reduced=false){
  if(s.paused||!Number.isFinite(delta))return;
  const ms=Math.max(0,Math.min(100,delta)),dt=ms/1000;this.time+=ms;
  for(const e of this.effects)e.age+=ms;
  for(let index=this.observedPassed;index<s.passed;index++)if(!reduced)this.effects.push({index,rotation:s.rings[index].clearedRotation??s.rotation,age:0,smash:s.rings[index].clearedBy==='smash'});
  this.observedPassed=s.passed;this.effects=this.effects.filter(e=>e.age<(e.smash?420:300));
  this.cameraTarget=Math.max(this.cameraTarget,renderPose(s).z-40,0);
  // Analytic critically damped spring: continuous velocity, independent of refresh rate.
  const frequency=18,error=this.cameraZ-this.cameraTarget,step=(this.cameraVelocity+frequency*error)*dt,decay=Math.exp(-frequency*dt);
  this.cameraZ=this.cameraTarget+(error+step)*decay;this.cameraVelocity=(this.cameraVelocity-frequency*step)*decay;
  if(this.cameraZ>this.cameraTarget){this.cameraZ=this.cameraTarget;this.cameraVelocity=0;}
 }
}
