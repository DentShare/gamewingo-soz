import { base, type Base, type Engine } from '@gamewingo/game-pilot/core';
import { C } from '@gamewingo/game-pilot/art';
import { draw } from './painter';

export interface Platform {
 x:number;y:number;w:number;index:number;baseX:number;
 kind:'solid'|'moving'|'fragile'|'shell';age:number;trigger:number;gone:number;
}
export interface World extends Base {
 platforms:Platform[];shells:Platform[];x:number;y:number;vx:number;vy:number;direction:number;facing:number;
 onGround:boolean;jumps:number;landed:number;lives:number;cameraX:number;cameraY:number;finishX:number;
 support:number|null;checkpoint:number;grace:number;buffer:number;recovery:number;squash:number;
 shellId:number;burst:number;effects:{x:number;y:number;age:number;kind:'jump'|'land'}[];
}
const PATTERNS=[
 [54,68,55,74,62,80,65],
 [62,52,76,60,72,56,82],
 [66,74,52,78,58,76,62],
 [58,80,62,70,54,82,64],
 [72,58,78,54,80,64,74],
];
export function create(level=1):World{
 const b=base(level),tier=Math.floor((b.level-1)/5),count=3+tier*2,pattern=PATTERNS[(b.level-1)%5];
 let y=360,x=0;
 const platforms:Platform[]=[];
 for(let i=0;i<=count;i++){
  if(i){x+=134+((i+b.level)%3)*6;y-=pattern[i-1];}
  platforms.push({x,y,w:i?112-((i+b.level)%3)*4:134,index:i,baseX:x,kind:i>0&&i<count?(tier>=2&&i%3===0?'fragile':tier>=1&&i%2===0?'moving':'solid'):'solid',age:0,trigger:-1,gone:0});
 }
 return {...b,platforms,shells:[],x:40,y:346,vx:0,vy:0,direction:0,facing:1,onGround:true,jumps:0,landed:0,lives:3,cameraX:0,cameraY:0,finishX:x+74,support:0,checkpoint:0,grace:.1,buffer:0,recovery:0,squash:0,shellId:0,burst:0,effects:[]};
}
export function jump(s:World){
 if(s.recovery>0)return false;
 if(s.onGround||s.grace>0){s.vy=-350;s.jumps=1;}
 else if(s.jumps===1){
  s.shells.push({x:s.x-15,y:s.y+18,w:30,index:--s.shellId,baseX:s.x-15,kind:'shell',age:0,trigger:-1,gone:0});
  if(s.shells.length>8)s.shells.shift();s.vy=-390;s.jumps=2;s.burst=.3;
 }else return false;
 s.effects.push({x:s.x,y:s.y+10,age:0,kind:'jump'});s.vx=s.facing*190;s.onGround=false;s.support=null;s.grace=0;s.buffer=0;s.actions++;s.activated=true;return true;
}
function respawn(s:World){
 s.errors++;s.lives--;s.direction=0;s.buffer=0;
 if(!s.lives){s.ended='lose';return;}
 const p=s.platforms[s.checkpoint];s.x=p.x+35;s.y=p.y-14;s.vx=s.vy=0;s.onGround=true;s.jumps=0;s.support=p.index;s.grace=.1;s.recovery=.65;
 s.shells=[];s.cameraX=Math.max(0,s.x-100);s.cameraY=Math.min(0,s.y-240);
}
export const engine:Engine<World>={create,
 input(s,p){
  if(p.phase==='up'||p.phase==='cancel'){s.direction=0;return;}
  if(s.recovery>0||p.phase!=='down'||p.y<399||p.y>467)return;
  if((p.x>=10&&p.x<=80)||(p.x>=97&&p.x<=167)){s.direction=p.x<90?-1:1;s.facing=s.direction;s.activated=true;}
  else if(p.x>=239&&p.x<=343){if(!jump(s))s.buffer=.1;}
 },cancel(s){s.direction=0;s.buffer=0;},
 progress:s=>[s.landed,s.platforms.length-1],
 labels:s=>[
  {x:60,y:24,value:'♥ '.repeat(Math.max(0,s.lives)).trim()||'—',size:16,color:C.primary},
  {x:249,y:24,value:'',key:s.recovery>0?'shell.retry':s.jumps===2?'shell.used':'shell.ready',size:12,color:C.accentDark},
  {x:180,y:65,value:'',key:s.level>=11?'shell.fragile':s.level>=6?'shell.moving':'shell.hint',size:12,color:C.accentDark},
  {x:45,y:432,value:'‹',size:40,color:C.surface},{x:132,y:432,value:'›',size:40,color:C.surface},
  {x:291,y:434,value:'',key:'shell.jump',size:15,color:C.surface},
 ],
 step(s,dt){
  s.effects.forEach(p=>p.age+=dt);s.effects=s.effects.filter(p=>p.age<.45);
  s.squash=Math.max(0,s.squash-dt*5);s.burst=Math.max(0,s.burst-dt);s.buffer=Math.max(0,s.buffer-dt);
  for(const p of s.platforms){
   const oldX=p.x;
   if(p.kind==='moving')p.x=p.baseX+Math.sin(s.clockMs/1000*1.15+p.index)*14;
   if(p.trigger>=0){p.trigger+=dt;if(p.trigger>1.25){p.gone+=dt;if(p.gone>2.5){p.gone=0;p.trigger=-1;}}}
   if(s.onGround&&s.support===p.index){s.x+=p.x-oldX;if(p.gone>0){s.onGround=false;s.support=null;s.grace=.1;}}
  }
  s.shells.forEach(p=>p.age+=dt);s.shells=s.shells.filter(p=>p.age<7);
  if(s.recovery>0){s.recovery=Math.max(0,s.recovery-dt);return;}
  const oldY=s.y,wasGrounded=s.onGround;
  if(wasGrounded)s.grace=.1;else s.grace=Math.max(0,s.grace-dt);
  if(s.direction)s.vx=s.direction*190;else if(s.onGround)s.vx*=Math.exp(-15*dt);
  s.vy+=900*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.onGround=false;s.support=null;
  if(s.vy>=0){
   const candidates=[...s.platforms,...s.shells].filter(p=>p.gone===0&&s.x>=p.x-7&&s.x<=p.x+p.w+7&&oldY+14<=p.y+2&&s.y+14>=p.y).sort((a,b)=>a.y-b.y);
   const p=candidates[0];
   if(p){
    if(!wasGrounded){s.squash=1;s.effects.push({x:s.x,y:p.y,age:0,kind:'land'});}
    s.y=p.y-14;s.vy=0;s.onGround=true;s.support=p.index;s.jumps=0;s.grace=.1;
    if(p.kind==='fragile'&&p.trigger<0)p.trigger=0;
    if(p.index>s.landed){s.landed=p.index;s.score+=75;}
    if(p.index>=0&&p.kind==='solid'&&p.index>s.checkpoint)s.checkpoint=p.index;
    if(s.buffer>0)jump(s);
   }
  }
  s.cameraX+=(Math.max(0,s.x-100)-s.cameraX)*(1-Math.exp(-8*dt));
  s.cameraY+=(Math.min(0,s.y-240)-s.cameraY)*(1-Math.exp(-8*dt));
  if(s.x>=s.finishX&&s.onGround&&s.support===s.platforms.length-1){s.ended='win';s.score+=250;}
  else if(s.y>s.platforms[s.checkpoint].y+230||s.x< -30)respawn(s);
 },draw,
};
