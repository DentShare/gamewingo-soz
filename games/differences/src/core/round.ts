import { contentFor,levelAt } from './levels';
import type { Detail } from './content';
export const WIDTH=352,HEIGHT=224,MAX_SCORE=500;
export interface Round {
  level:number;story:string;details:Detail[];found:string[];mistakes:number;hintsUsed:number;score:number;elapsedMs:number;
  paused:boolean;training:boolean;trainingComplete:boolean;ended:'win'|'abandoned'|null;settleMs:number;
  hintId:string|null;hintMs:number;miss:{x:number;y:number}|null;missMs:number;cooldownMs:number;
}
export function createRound(n=1,training=false):Round {
  const level=levelAt(n),content=contentFor(level.n,training);
  return{level:level.n,story:content.story.id,details:content.details,found:[],mistakes:0,hintsUsed:0,score:0,elapsedMs:0,
    paused:false,training,trainingComplete:false,ended:null,settleMs:0,hintId:null,hintMs:0,miss:null,missMs:0,cooldownMs:0};
}
export function hitBox(d:Detail,padding:number){
  const w=Math.max(44,d.w*WIDTH+padding*2),h=Math.max(44,d.h*HEIGHT+padding*2);
  return{x:(d.x+d.w/2)*WIDTH-w/2,y:(d.y+d.h/2)*HEIGHT-h/2,w,h};
}
const score=(s:Round)=>Math.max(0,s.found.length*100-s.mistakes*15-s.hintsUsed*25);
export function tap(s:Round,x:number,y:number):'hit'|'repeat'|'miss'|'ignored' {
  if(s.paused||s.ended||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>WIDTH||y<0||y>HEIGHT)return'ignored';
  const padding=levelAt(s.level).params.padding;
  const targets=s.details.filter(d=>{const b=hitBox(d,padding);return x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;})
    .sort((a,b)=>Math.hypot(x-(a.x+a.w/2)*WIDTH,y-(a.y+a.h/2)*HEIGHT)-Math.hypot(x-(b.x+b.w/2)*WIDTH,y-(b.y+b.h/2)*HEIGHT));
  const detail=targets[0];
  if(detail){
    if(s.found.includes(detail.id))return'repeat';
    s.found.push(detail.id);s.score=score(s);if(s.hintId===detail.id){s.hintId=null;s.hintMs=0;}
    if(s.found.length===s.details.length){if(s.training)s.trainingComplete=true;else{s.ended='win';s.settleMs=650;}}
    return'hit';
  }
  if(s.cooldownMs>0)return'ignored';
  if(!s.training)s.mistakes++;s.score=score(s);s.miss={x,y};s.missMs=550;s.cooldownMs=450;return'miss';
}
export function hint(s:Round){
  if(s.paused||s.training||s.ended||s.hintMs>0||s.hintsUsed>=levelAt(s.level).params.hints)return null;
  const target=s.details.find(d=>!s.found.includes(d.id));if(!target)return null;
  s.hintsUsed++;s.hintId=target.id;s.hintMs=2600;s.score=score(s);return target;
}
export function advance(s:Round,delta:number){
  if(s.paused||!Number.isFinite(delta)||delta<=0)return;
  const dt=Math.min(100,delta);if(!s.training&&!s.ended)s.elapsedMs+=dt;
  s.cooldownMs=Math.max(0,s.cooldownMs-dt);s.missMs=Math.max(0,s.missMs-dt);s.hintMs=Math.max(0,s.hintMs-dt);s.settleMs=Math.max(0,s.settleMs-dt);
  if(!s.hintMs)s.hintId=null;if(!s.missMs)s.miss=null;
}
