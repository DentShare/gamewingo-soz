import { base, type Base, type Engine } from '@gamewingo/game-pilot/core';
import { C } from '@gamewingo/game-pilot/art';
import { draw } from './painter';

const PROFILES=[
 [320,320,295,315,280,310,320],
 [325,320,270,305,250,305,320],
 [320,320,290,320,275,325,285,320],
 [320,310,260,295,235,280,320,320],
 [320,320,270,325,255,315,260,320],
 [325,320,290,260,315,280,325,300,320],
 [320,315,250,300,265,325,245,300,320],
 [320,320,285,325,250,315,275,325,320],
 [320,305,245,285,235,315,260,300,320],
 [320,320,265,325,250,315,235,305,320],
 [320,315,280,325,245,300,270,325,280,320],
 [320,320,245,300,275,325,235,305,260,320],
 [325,315,275,325,240,310,265,325,245,320],
 [320,305,235,300,260,325,245,310,275,320],
 [320,320,255,325,235,300,270,325,240,320],
];
export const LEVELS=PROFILES.map((profile,i)=>({
 profile,finish:(profile.length-1)*150-45,
 ramp:i>=2?450+(i%3)*150:-1,
 mud:i>=5?750+(i%2)*150:-1,
 theme:Math.floor(i/5),
}));
export interface World extends Base {
 x:number;y:number;vx:number;vy:number;angle:number;omega:number;throttle:number;fuel:number;
 finish:number;amplitude:number;grounded:boolean;lives:number;coins:number[];taken:number[];camera:number;flipMs:number;
 wheelAngle:number;suspension:number;springV:number;checkpoint:number;recovery:number;
 landings:number;jumps:number;dust:{x:number;y:number;age:number}[];dustTimer:number;flash:number;
}
export function height(s:World,x:number){
 const cfg=LEVELS[s.level-1],u=Math.max(0,Math.min(cfg.profile.length-1,x/150)),i=Math.min(cfg.profile.length-2,Math.floor(u)),t=u-i;
 let y=cfg.profile[i]+(cfg.profile[i+1]-cfg.profile[i])*(1-Math.cos(t*Math.PI))/2;
 if(cfg.ramp>=0&&Math.abs(x-cfg.ramp)<65)y-=55*(1+Math.cos((x-cfg.ramp)*Math.PI/65))/2;
 return y;
}
export function ground(s:World,x:number){
 const left=height(s,x-23),right=height(s,x+23);
 return {y:(left+right)/2-27,angle:Math.atan2(right-left,46)};
}
export function create(level=1):World{
 const b=base(level),cfg=LEVELS[b.level-1],s:World={...b,x:55,y:0,vx:0,vy:0,angle:0,omega:0,throttle:0,fuel:70,finish:cfg.finish,amplitude:Math.max(...cfg.profile)-Math.min(...cfg.profile),grounded:true,lives:3,coins:[],taken:[],camera:0,flipMs:0,wheelAngle:0,suspension:0,springV:0,checkpoint:55,recovery:0,landings:0,jumps:0,dust:[],dustTimer:0,flash:0};
 s.y=ground(s,s.x).y;s.angle=ground(s,s.x).angle;s.coins=Array.from({length:Math.floor((s.finish-160)/280)},(_,i)=>230+i*280);return s;
}
function crash(s:World){
 s.errors++;s.lives--;s.throttle=0;s.recovery=.85;s.flash=1;
 if(s.lives<=0){s.ended='lose';return;}
 s.x=s.checkpoint;s.y=ground(s,s.x).y;s.angle=ground(s,s.x).angle;
 s.vx=s.vy=s.omega=s.springV=s.suspension=0;s.grounded=true;s.fuel=70;s.camera=Math.max(0,s.x-105);
}
export const engine:Engine<World>={create,
 input(s,p){
  if(p.phase==='up'||p.phase==='cancel'){s.throttle=0;return;}
  if(s.recovery>0)return;
  const pedal=p.y>=398&&p.y<=467?(p.x>=24&&p.x<=149?-1:p.x>=211&&p.x<=336?1:0):0;
  if(p.phase==='down'&&pedal){s.throttle=pedal;s.activated=true;s.actions++;}
  else if(p.phase==='move'&&s.throttle!==0)s.throttle=pedal;
 },cancel(s){s.throttle=0;},
 progress:s=>[Math.min(Math.floor(s.x/10),Math.floor(s.finish/10)),Math.floor(s.finish/10)],
 labels:s=>[
  {x:68,y:27,value:Math.ceil(s.fuel)+'%',size:17,color:s.fuel<20?C.danger:C.accentDark},
  {x:282,y:27,value:'♥ '.repeat(Math.max(0,s.lives)).trim()||'—',size:17,color:C.primary},
  {x:86,y:437,value:'',key:'hill.brake',size:16,color:C.surface},
  {x:274,y:437,value:'',key:'hill.gas',size:16,color:C.surface},
  {x:180,y:76,value:'',key:s.recovery>0?'hill.retry':!s.grounded?'hill.air':s.flash>0?'hill.checkpoint':'hill.route',size:12,color:C.accentDark},
 ],
 step(s,dt){
  s.flash=Math.max(0,s.flash-dt);s.dust.forEach(p=>p.age+=dt);s.dust=s.dust.filter(p=>p.age<.6);
  if(s.recovery>0){s.recovery=Math.max(0,s.recovery-dt);return;}
  const cfg=LEVELS[s.level-1],oldGround=ground(s,s.x),wasGrounded=s.grounded;
  const mud=cfg.mud>0&&Math.abs(s.x-cfg.mud)<65;
  if(s.grounded){
   const motor=s.throttle===1?235:s.throttle===-1?(s.vx>5?-380:-85):0;
   s.vx+=(motor+Math.sin(oldGround.angle)*170)*dt;
   s.vx*=Math.exp(-(mud?2.3:.65)*dt);s.vx=Math.max(-48,Math.min(215,s.vx));
   s.vy=(ground(s,s.x+2).y-ground(s,s.x-2).y)/4*s.vx;
  }else{
   s.omega+=(-s.throttle*2.5-s.omega*1.8)*dt;s.angle+=s.omega*dt;
  }
  s.x=Math.max(25,s.x+s.vx*dt);if(s.x<=25&&s.vx<0)s.vx=0;
  const curvature=(ground(s,s.x+3).y-2*ground(s,s.x).y+ground(s,s.x-3).y)/9;
  const attached=wasGrounded&&curvature*s.vx*s.vx<=550;
  const launching=wasGrounded&&!attached;
  s.y+=s.vy*dt+260*dt*dt;s.vy+=520*dt;
  const floor=ground(s,s.x);
  if(attached||(!launching&&s.y>=floor.y)){
   const difference=Math.atan2(Math.sin(s.angle-floor.angle),Math.cos(s.angle-floor.angle));
   if(!wasGrounded&&Math.abs(difference)>(s.level<=3?1.45:1.05)){crash(s);return;}
   if(!wasGrounded){s.landings++;s.springV=Math.min(50,Math.abs(s.vy)*.18);}
   s.y=floor.y;s.vy=0;s.grounded=true;
   s.angle=floor.angle+difference;
   s.angle+=(floor.angle-s.angle)*(1-Math.exp(-15*dt));s.omega=0;
  }else{
   s.grounded=false;if(wasGrounded){s.jumps++;s.omega=0;s.y=Math.min(s.y,floor.y-.02);}
  }
  s.springV+=(-s.suspension*125-s.springV*12)*dt;s.suspension+=s.springV*dt;
  s.wheelAngle+=s.vx*dt/13;
  s.fuel=Math.max(0,s.fuel-dt*(s.throttle>0?3.8:.65));
  for(const [i,x] of s.coins.entries())if(!s.taken.includes(i)&&Math.abs(s.x-x)<27&&Math.abs(s.y-(height(s,x)-30))<65){s.taken.push(i);s.fuel=Math.min(100,s.fuel+24);s.score+=25;}
  const checkpoint=Math.floor(s.x/400)*400;
  if(checkpoint>s.checkpoint&&checkpoint<s.finish-100){s.checkpoint=checkpoint;s.flash=1.2;}
  s.camera+=(Math.max(0,s.x-105)-s.camera)*(1-Math.exp(-7*dt));
  s.dustTimer+=dt;if(s.grounded&&Math.abs(s.vx)>35&&s.dustTimer>.06){s.dustTimer=0;s.dust.push({x:s.x-27,y:s.y+22,age:0});}
  if(s.x>=s.finish){s.ended='win';s.score+=250;s.throttle=0;}
  else if(!s.fuel)crash(s);
 },draw,
};
