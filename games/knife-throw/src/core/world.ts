export const TAU=Math.PI*2,CX=200,CY=283,RADIUS=86,LAUNCH_Y=562,FLIGHT_MS=180,HIT_COOLDOWN_MS=110,MAX_MS=180000,MAX_SCORE=30000;
export type World={seed:number;rng:number;stage:number;rotation:number;omega:number;direction:number;stageMs:number;flipAt:number;needed:number;landed:number;stuck:number[];apples:{angle:number;taken:boolean}[];flight:{ms:number;y:number}|null;cooldown:number;clearMs:number;flashMs:number;lives:number;hits:number;fruits:number;stages:number;misses:number;shots:number;streak:number;bestStreak:number;score:number;elapsedMs:number;paused:boolean;training:boolean;trainingComplete:boolean;ended:'lose'|'time'|'abandoned'|null};
export const wrap=(a:number)=>((a%TAU)+TAU)%TAU;
export const angleDistance=(a:number,b:number)=>Math.abs(((a-b+Math.PI)%TAU+TAU)%TAU-Math.PI);
function random(s:World){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
function stage(s:World){
 s.rotation=0;s.direction=s.stage%2?1:-1;s.omega=s.direction*(1+Math.min(2,(s.stage-1)*.17));s.stageMs=0;s.flipAt=s.stage<3?Infinity:Math.max(2200,3600-s.stage*110);
 s.needed=Math.min(12,5+Math.floor((s.stage-1)/2));s.landed=0;s.stuck=[];s.apples=[];
 if(!s.training){for(let i=0;i<Math.min(4,Math.floor((s.stage-1)/2));i++)s.stuck.push(wrap(Math.PI+(.3+i*.7)));for(let i=0;i<3;i++)s.apples.push({angle:wrap(.1+i*TAU/3+(random(s)-.5)*.35),taken:false});}
}
export function createWorld(seed=Date.now()>>>0,training=false):World{
 const s:World={seed,rng:seed,stage:1,rotation:0,omega:1,direction:1,stageMs:0,flipAt:Infinity,needed:5,landed:0,stuck:[],apples:[],flight:null,cooldown:0,clearMs:0,flashMs:0,lives:3,hits:0,fruits:0,stages:0,misses:0,shots:0,streak:0,bestStreak:0,score:0,elapsedMs:0,paused:false,training,trainingComplete:false,ended:null};stage(s);return s;
}
export const ready=(s:World)=>!s.paused&&!s.ended&&!s.trainingComplete&&!s.flight&&s.cooldown<=0&&s.clearMs<=0;
export function fire(s:World){if(!ready(s))return false;s.flight={ms:0,y:LAUNCH_Y};s.shots++;return true;}
export function collisionAt(s:World,angle=Math.PI/2,margin=.205){return s.stuck.some(a=>angleDistance(a+s.rotation,angle)<margin);}
function miss(s:World){s.flight=null;s.misses++;s.lives--;s.streak=0;s.flashMs=250;s.cooldown=300;if(s.lives===0)s.ended='lose';}
export function advance(s:World,delta:number){
 const events:('hit'|'fruit'|'miss'|'clear')[]=[];if(s.paused||s.ended||s.trainingComplete||!Number.isFinite(delta))return events;
 let left=Math.max(0,Math.min(100,delta));
 while(left>0&&!s.ended&&!s.trainingComplete){
  const ms=Math.min(left,1000/240),dt=ms/1000;left-=ms;if(!s.training){s.elapsedMs=Math.min(MAX_MS,s.elapsedMs+ms);if(s.elapsedMs>=MAX_MS){s.ended='time';break;}}
  s.cooldown=Math.max(0,s.cooldown-ms);s.flashMs=Math.max(0,s.flashMs-ms);
  if(s.clearMs>0){s.clearMs=Math.max(0,s.clearMs-ms);if(s.clearMs===0){s.stage++;stage(s);}continue;}
  s.stageMs+=ms;if(s.stageMs>=s.flipAt){s.direction*=-1;s.flipAt+=Math.max(2200,3600-s.stage*110);}
  const desired=s.direction*(1+Math.min(2,(s.stage-1)*.17));s.omega+=Math.max(-7*dt,Math.min(7*dt,desired-s.omega));s.rotation=wrap(s.rotation+s.omega*dt);
  if(!s.flight)continue;s.flight.ms+=ms;s.flight.y=LAUNCH_Y+(CY+RADIUS-LAUNCH_Y)*Math.min(1,s.flight.ms/FLIGHT_MS);
  if(s.flight.y<=CY+RADIUS+49&&collisionAt(s,Math.PI/2,.115)){miss(s);events.push('miss');continue;}
  if(s.flight.ms<FLIGHT_MS)continue;
  if(collisionAt(s)){miss(s);events.push('miss');continue;}
  const local=wrap(Math.PI/2-s.rotation);s.stuck.push(local);s.flight=null;s.hits++;s.landed++;s.streak++;s.bestStreak=Math.max(s.bestStreak,s.streak);s.score+=10;s.cooldown=HIT_COOLDOWN_MS;events.push('hit');
  for(const apple of s.apples)if(!apple.taken&&angleDistance(apple.angle,local)<.23){apple.taken=true;s.fruits++;s.score+=30;events.push('fruit');}
  if(s.training){s.trainingComplete=true;break;}
  if(s.landed>=s.needed){s.stages++;s.score+=80;s.clearMs=650;events.push('clear');}
  s.score=Math.min(MAX_SCORE,s.score);
 }
 return events;
}
export const metrics=(s:World)=>({hits:s.hits,fruits:s.fruits,stages:s.stages,bestStreak:s.bestStreak});
