import { base, random, type Base, type Engine } from '@gamewingo/game-pilot/core';
import { draw } from './painter';
import { C } from '@gamewingo/game-pilot/art';

export interface Body { x:number; y:number; vx:number; vy:number; r:number; team:0|1|2; spin:number }
export interface World extends Base {
    local:boolean;turn:0|1;kickoff:boolean; bodies:Body[]; goals:number; against:number; target:number;
    phase:'player'|'moving'|'bot'|'goal'; shotTime:number; lastTeam:0|1;
    aim:{id:number;x:number;y:number;originX?:number;originY?:number}|null; botShots:number; power:number;
    goalTeam:0|1; effects:{x:number;y:number;age:number;strength:number}[];
    trail:{x:number;y:number;age:number}[]; trailTime:number;
}
// Five tactical families. Later tiers search more shots, not stronger physics.
export const FORMATIONS = [[[112,305],[180,385],[248,305],[112,165],[180,85],[248,165]]];
export function reset(s:World,starter:0|1=0) {
    s.bodies=[{x:180,y:235,vx:0,vy:0,r:9,team:2,spin:0},...FORMATIONS[0].map(([x,y],i)=>({x,y,vx:0,vy:0,r:17,team:(i<3?0:1) as 0|1,spin:0}))];
    s.turn=starter;s.kickoff=true;s.phase=starter===1&&!s.local?'bot':'player';s.shotTime=0;s.aim=null;s.trail=[];s.effects=[];
}
export function create(level=1,local=false):World {
    const b=base(level),s:World={...b,local,turn:0,kickoff:true,bodies:[],goals:0,against:0,target:local?3:b.level<=10?2:3,phase:'player',shotTime:0,lastTeam:0,aim:null,botShots:0,power:520,goalTeam:0,effects:[],trail:[],trailTime:0};reset(s);return s;
}
export function botProfile(level:number){
 const tier=Math.floor((Math.max(1,Math.min(15,level))-1)/5);
 return {tier,offsets:tier===0?[-.16,0,.16]:tier===1?[-.32,-.16,-.07,0,.07,.16,.32]:[-.42,-.25,-.12,-.05,0,.05,.12,.25,.42],
 speeds:tier===0?[330,460]:tier===1?[260,390,520]:[190,300,410,520],error:.16-(level-1)*.009,defense:[.05,.15,.3][tier]};
}
export function shoot(s:World,id:number,dx:number,dy:number,team:0|1) {
    const d=Math.hypot(dx,dy),b=s.bodies[id];if(d<8||!b||b.team!==team)return;
    const speed=Math.min(520,d*4);b.vx=dx/d*speed;b.vy=dy/d*speed;
    s.activated=true;s.phase='moving';s.shotTime=0;s.lastTeam=team;
    if(team===0||s.local)s.actions++;
}
// Same physics for actual play and bot rollouts.
export function physics(bodies:Body[],dt:number,onHit?:(x:number,y:number,strength:number)=>void,allowGoals=true):0|1|null {
    if(!Number.isFinite(dt)||dt<=0)return null;
    const steps=Math.ceil(dt/(1/120));
    for(let i=0;i<steps;i++){const goal=physicsStep(bodies,dt/steps,onHit,allowGoals);if(goal!==null)return goal;}
    return null;
}
function physicsStep(bodies:Body[],dt:number,onHit?:(x:number,y:number,strength:number)=>void,allowGoals=true):0|1|null {
    const decay=Math.exp(-1.05*dt),travel=(1-decay)/1.05;
    for(const b of bodies){
        b.x+=b.vx*travel;b.y+=b.vy*travel;b.spin+=(b.vx+b.vy)*travel/b.r;
        b.vx*=decay;b.vy*=decay;
        if(b.x<12+b.r){b.x=12+b.r;b.vx=Math.abs(b.vx)*.78;}
        if(b.x>348-b.r){b.x=348-b.r;b.vx=-Math.abs(b.vx)*.78;}
        const opening=allowGoals&&b.team===2&&b.x>=130+b.r&&b.x<=230-b.r;
        if(b.y<42+b.r&&!opening){b.y=42+b.r;b.vy=Math.abs(b.vy)*.78;}
        if(b.y>428-b.r&&!opening){b.y=428-b.r;b.vy=-Math.abs(b.vy)*.78;}
    }
    for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
        const a=bodies[i],b=bodies[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),r=a.r+b.r;
        if(d>=r)continue;
        const nx=d>.001?dx/d:1,ny=d>.001?dy/d:0,ia=a.team===2?2.2:1,ib=b.team===2?2.2:1;
        a.x-=nx*(r-d)*ia/(ia+ib);a.y-=ny*(r-d)*ia/(ia+ib);
        b.x+=nx*(r-d)*ib/(ia+ib);b.y+=ny*(r-d)*ib/(ia+ib);
        const relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
        if(relative<0){const impulse=-relative*1.84/(ia+ib);a.vx-=impulse*ia*nx;a.vy-=impulse*ia*ny;b.vx+=impulse*ib*nx;b.vy+=impulse*ib*ny;if(relative< -35)onHit?.((a.x+b.x)/2,(a.y+b.y)/2,Math.min(1,-relative/400));}
    }
    const ball=bodies[0];return ball.y+ball.r<=42?0:ball.y-ball.r>=428?1:null;
}
export function chooseShot(s:World,team:0|1=1):{id:number;dx:number;dy:number} {
    const ball=s.bodies[0],profile=botProfile(s.level),{tier,offsets}=profile;
    let best=-Infinity,choice={id:team===0?1:4,dx:0,dy:team===0?-100:100};
    for(let id=1;id<7;id++){
        const b=s.bodies[id];if(b.team!==team)continue;
        const direct=Math.atan2(ball.y-b.y,ball.x-b.x),angles=offsets.map(o=>direct+o);
        if(tier>0)for(const wall of [12,348])angles.push(Math.atan2(ball.y-b.y,2*wall-ball.x-b.x));
        for(const angle of angles)for(const speed of profile.speeds){
            const copy=s.bodies.map(b=>({...b}));copy[id].vx=Math.cos(angle)*speed;copy[id].vy=Math.sin(angle)*speed;
            let goal:0|1|null=null;
            for(let k=0;k<180;k++){goal=physics(copy,1/60,undefined,!s.kickoff);if(goal!==null)break;}
            const end=copy[0],distance=Math.hypot(end.x-180,end.y-(team===1?428:42)),displacement=(end.y-ball.y)*(team===1?1:-1);
            let value=goal===team?10000:goal!==null?-10000:displacement*.75-distance*.3;
            const ownY=team===0?428:42,threat=Math.max(0,180-Math.abs(end.y-ownY));
            const guards=copy.filter(q=>q.team===team&&Math.abs(q.x-180)<65&&Math.abs(q.y-ownY)<105).length;
            value-=threat*profile.defense;
            value+=Math.min(1,guards)*profile.defense*12;
            value-=Math.max(0,(copy[id].y-end.y)*(team===1?1:-1))*.08;
            if(value>best){best=value;choice={id,dx:Math.cos(angle)*speed/4,dy:Math.sin(angle)*speed/4};}
        }
    }
    return choice;
}
export function aimVector(s:World,x=s.aim?.x??0,y=s.aim?.y??0){
    if(!s.aim)return {dx:0,dy:0};const b=s.bodies[s.aim.id];
    return {dx:(s.aim.originX??b.x)-x,dy:(s.aim.originY??b.y)-y};
}
export function aimPreview(s:World){
    if(!s.aim)return null;const b=s.bodies[s.aim.id],{dx,dy}=aimVector(s),d=Math.hypot(dx,dy);
    if(d<8)return null;const nx=dx/d,ny=dy/d;let length=Math.min(190,Math.min(520,d*4)/1.05),hit=-1;
    for(let i=0;i<s.bodies.length;i++){if(i===s.aim.id)continue;const q=s.bodies[i],qx=q.x-b.x,qy=q.y-b.y,along=qx*nx+qy*ny,side=qx*qx+qy*qy-along*along,r=b.r+q.r;
        if(along>0&&side<r*r){const at=along-Math.sqrt(r*r-side);if(at>=0&&at<length){length=at;hit=i;}}
    }
    const wall=Math.min(nx>0?(331-b.x)/nx:nx<0?(29-b.x)/nx:Infinity,ny>0?(411-b.y)/ny:ny<0?(59-b.y)/ny:Infinity);
    if(wall<length){length=Math.max(0,wall);hit=-1;}
    return {x:b.x+nx*length,y:b.y+ny*length,nx,ny,length,hit,power:Math.min(1,d/130)};
}
export const engine:Engine<World>={create,
    input(s,p){if(s.phase!=='player')return;
        if(p.phase==='down'){const id=s.bodies.findIndex(b=>b.team===s.turn&&Math.hypot(b.x-p.x,b.y-p.y)<27);if(id>=0)s.aim={id,x:p.x,y:p.y,originX:p.x,originY:p.y};}
        else if(p.phase==='move'&&s.aim){s.aim.x=p.x;s.aim.y=p.y;}
        else if(p.phase==='up'&&s.aim){const {dx,dy}=aimVector(s,p.x,p.y);shoot(s,s.aim.id,dx,dy,s.turn);s.aim=null;}
        else if(p.phase==='cancel')s.aim=null;
    },cancel(s){s.aim=null;},progress:s=>[s.goals,s.target],
    labels:s=>[
        {x:180,y:14,value:s.goals+' : '+s.against,size:18,color:C.ink},
        {x:180,y:455,value:'',key:s.phase==='goal'?(s.local?'football.goal':s.goalTeam===0?'football.goal':'football.conceded'):s.phase==='player'?(s.kickoff?'football.kickoff':s.local?'football.p'+s.turn:'football.player'):'football.'+s.phase,size:13,color:s.phase==='bot'?C.primary:C.surface},
        ...(s.phase==='goal'?[{x:180,y:230,value:'',key:s.goalTeam===0?'football.goal':'football.conceded',size:28,color:C.surface}]:[]),
        ...(s.local?[{x:58,y:17,value:'',key:'football.p'+s.turn,size:10,color:s.turn===0?C.accentDark:C.primary}]:[]),...(s.aim?[{x:306,y:17,value:Math.round((aimPreview(s)?.power??0)*100)+'%',size:12,color:C.accentDark}]:[]),
    ],
    step(s,dt){
        s.effects.forEach(e=>e.age+=dt);s.effects=s.effects.filter(e=>e.age<.45);
        s.trail.forEach(e=>e.age+=dt);s.trail=s.trail.filter(e=>e.age<.23);
        if(s.phase==='goal'){
            s.shotTime+=dt;if(s.shotTime<1.05)return;
            if(s.goals>=s.target){s.ended='win';s.score+=250;}
            else if(s.against>=s.target)s.ended='lose';
            else reset(s,s.goalTeam===0?1:0);return;
        }
        if(s.phase==='bot'){
            s.shotTime+=dt;if(s.shotTime<.65)return;
            const choice=chooseShot(s),angle=(random(s)-.5)*botProfile(s.level).error,c=Math.cos(angle),v=Math.sin(angle);
            shoot(s,choice.id,choice.dx*c-choice.dy*v,choice.dx*v+choice.dy*c,1);s.botShots++;return;
        }
        if(s.phase!=='moving')return;
        s.shotTime+=dt;
        const goal=physics(s.bodies,dt,(x,y,strength)=>{if(s.effects.length<12)s.effects.push({x,y,strength,age:0});},!s.kickoff);
        const ball=s.bodies[0];s.trailTime+=dt;if(s.trailTime>.025&&Math.hypot(ball.vx,ball.vy)>40){s.trailTime=0;s.trail.push({x:ball.x,y:ball.y,age:0});}
        if(goal!==null){s.goalTeam=goal;s.phase='goal';s.shotTime=0;s.aim=null;s.bodies.forEach(b=>{b.vx=b.vy=0;});if(goal===0){s.goals++;s.score+=100;}else{s.against++;s.errors++;}return;}
        if((s.shotTime>.3&&s.bodies.every(b=>Math.hypot(b.vx,b.vy)<2))||s.shotTime>6.5){s.bodies.forEach(b=>{b.vx=b.vy=0;});s.kickoff=false;s.turn=s.lastTeam===0?1:0;s.phase=s.turn===1&&!s.local?'bot':'player';s.shotTime=0;}
    },draw,
};
