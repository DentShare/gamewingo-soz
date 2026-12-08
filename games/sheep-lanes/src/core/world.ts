import { base, type Base, type Engine } from '@gamewingo/game-pilot/core';
import { C } from '@gamewingo/game-pilot/art';
import { draw } from './painter';

export const TYPES=[
    {cost:0,force:1,speed:58,key:'sheep.flock'},
    {cost:3,force:2,speed:90,key:'sheep.scout'},
    {cost:5,force:4,speed:42,key:'sheep.ram'},
];
export const LEVELS=Array.from({length:15},(_,i)=>({
    target:3+Math.floor(i/5),
    interval:3.8-i*.10,
    mud:i>=5?i%3:-1,
    tactical:i>=3,
    heavy:i>=5,
    pattern:i%3,
}));
export interface Sheep {id:number;lane:number;x:number;team:0|1;weight:number;vx:number;age:number;contact:boolean;}
export interface World extends Base {
    sheep:Sheep[];coins:number;earned:number;spent:number;freeCooldown:number;celebrate:number;coinFx:{x:number;y:number;age:number;amount:number}[];selection:number;nextId:number;enemyTimer:number;enemyInterval:number;
    goals:number;against:number;target:number;sent:number;
    nextLane:number;nextWeight:number;wave:number;cooldown:number;enemyHistory:number[];counterWave:number;
    feedback:'ready'|'coins'|'blocked'|'reload';feedbackTime:number;
    effects:{x:number;lane:number;age:number;team:0|1}[];
    laneFlash:number;laneFlashTime:number;damageTime:number;
}
export function create(level=1):World {
    const b=base(level),cfg=LEVELS[b.level-1];
    return {...b,laneFlash:-1,laneFlashTime:0,damageTime:0,sheep:[],coins:0,earned:0,spent:0,freeCooldown:0,celebrate:0,coinFx:[],selection:0,nextId:1,enemyTimer:2.6,enemyInterval:cfg.interval,goals:0,against:0,target:cfg.target,sent:0,nextLane:cfg.pattern,nextWeight:1,wave:0,cooldown:0,enemyHistory:[],counterWave:-3,feedback:'ready',feedbackTime:0,effects:[]};
}
export function deploy(s:World,lane:number,team:0|1,weight=1){
    if(!Number.isInteger(lane)||lane<0||lane>2||!Number.isInteger(weight)||weight<1||weight>3||s.ended||s.paused||s.celebrate>0||s.against>=4)return false;
    const type=TYPES[weight-1],x=team===0?24:336;
    const reject=(reason:'coins'|'blocked'|'reload')=>{if(team===0){s.feedback=reason;s.feedbackTime=.9;}return false;};
    if(team===0&&s.coins<type.cost)return reject('coins');
    if(team===0&&weight===1&&s.freeCooldown>0)return reject('reload');
    if((team===0&&s.cooldown>0)||s.sheep.some(q=>q.lane===lane&&Math.abs(q.x-x)<36))return reject('blocked');
    if(team===0){s.coins-=type.cost;s.spent+=type.cost;if(weight===1)s.freeCooldown=1.5;s.sent++;s.actions++;s.activated=true;s.cooldown=.15;s.feedback='ready';s.laneFlash=lane;s.laneFlashTime=.45;}
    s.sheep.push({id:s.nextId++,lane,x,team,weight,vx:0,age:0,contact:false});return true;
}
function planEnemy(s:World){
    const cfg=LEVELS[s.level-1];s.wave++;
    // Record successful waves only; retries must not change the announced lane.
    s.enemyHistory.push(s.nextLane);s.enemyHistory=s.enemyHistory.slice(-4);
    if(cfg.tactical){
        const concentrated=[0,1,2].some(lane=>s.sheep.filter(q=>q.team===0&&q.lane===lane).length>=3);
        const lanes=[0,1,2].map(lane=>{
            const own=s.sheep.filter(q=>q.lane===lane&&q.team===1).reduce((v,q)=>v+TYPES[q.weight-1].force,0);
            const threat=s.sheep.filter(q=>q.lane===lane&&q.team===0).reduce((v,q)=>v+TYPES[q.weight-1].force*(.5+q.x/180),0);
            const recent=s.enemyHistory.filter(l=>l===lane).length;
            // Existing reinforcements reduce both defensive need and attack priority.
            const priority=(s.wave%3===0&&!concentrated?-threat:threat)-own-recent*.75;
            return {lane,recent,priority};
        });
        // At most two consecutive waves, and at most two in any five-wave window.
        const eligible=lanes.filter(q=>q.recent<2&&!(s.enemyHistory.slice(-2).length===2&&s.enemyHistory.slice(-2).every(l=>l===q.lane)));
        const rotation=(s.wave+cfg.pattern)%3;
        eligible.sort((a,b)=>b.priority-a.priority||((a.lane-rotation+3)%3)-((b.lane-rotation+3)%3));
        s.nextLane=eligible[0].lane;
    }else s.nextLane=(s.wave+cfg.pattern)%3;
    const roster=s.level<=2?[1]:s.level<=5?[1,2,1]:s.level<=8?[1,2,1,3,1]:s.level<=12?[1,2,1,3,2,1]:[1,2,3,1,2,1];
    // Quiet openings stay light; visible concentration can trigger a warned counter.
    s.nextWeight=s.wave<=2?1:roster[(s.wave-3)%roster.length];
    // Respond only while planning the NEXT visible wave; never change an announcement.
    // Counter roles are ordinary scouts/rams, not extra force or unannounced units.
    const pressure=s.sheep.filter(q=>q.team===0&&q.lane===s.nextLane);
    const own=s.sheep.filter(q=>q.team===1&&q.lane===s.nextLane).reduce((n,q)=>n+TYPES[q.weight-1].force,0);
    const incoming=pressure.reduce((n,q)=>n+TYPES[q.weight-1].force,0);
    if(s.level>=4&&s.wave>=1&&pressure.length>=2&&incoming-own>=-1){
        const counter=s.level>=6&&incoming+2-own>2?3:2;
        if(counter>s.nextWeight){s.nextWeight=counter;s.counterWave=s.wave;}
    }
    s.enemyTimer=s.enemyInterval;
}
export function moveSheep(s:World,dt:number){
    const cfg=LEVELS[s.level-1];
    const previous=new Map(s.sheep.map(q=>[q.id,q.x]));
    for(const q of s.sheep){
        q.age+=dt;q.contact=false;
        const mud=q.lane===cfg.mud&&q.x>135&&q.x<225?.64:1;
        // Paid player units reach the front sooner; keep the tested enemy pacing.
        const speed=q.team===0?TYPES[q.weight-1].speed:[58,76,31][q.weight-1];
        const target=(q.team===0?1:-1)*speed*mud;
        q.vx+=(target-q.vx)*(1-Math.exp(-10*dt));q.x+=q.vx*dt;
    }
    for(let lane=0;lane<3;lane++){
        const ordered=s.sheep.filter(q=>q.lane===lane).sort((a,b)=>a.x-b.x);
        for(let start=0;start<ordered.length;){
            let end=start+1;while(end<ordered.length&&ordered[end].x-ordered[end-1].x<=36.2)end++;
            const group=ordered.slice(start,end);
            if(group.length>1){
                const both=group.some(q=>q.team===0)&&group.some(q=>q.team===1);
                const center=group.reduce((n,q)=>n+previous.get(q.id)!,0)/group.length;
                let speed:number;
                if(both){const force=group.reduce((n,q)=>n+(q.team===0?1:-1)*TYPES[q.weight-1].force,0);speed=Math.max(-45,Math.min(45,force*12));}
                else speed=group[0].team===0?Math.min(...group.map(q=>q.vx)):Math.max(...group.map(q=>q.vx));
                for(let i=0;i<group.length;i++){const q=group[i];q.contact=both;q.vx=speed;q.x=center+speed*dt+(i-(group.length-1)/2)*36;}
            }
            start=end;
        }
    }
}
export function reward(s:World,amount:number,x:number,y:number){
    s.coins=Math.min(999999,s.coins+amount);s.earned+=amount;
    s.coinFx.push({x,y,age:0,amount});s.coinFx=s.coinFx.slice(-12);
}
export const engine:Engine<World>={create,
    input(s,p){
        if(p.phase!=='down')return;
        if(p.y>=400&&p.y<=467&&p.x>=0&&p.x<360){s.selection=Math.floor(p.x/120);return;}
        const lane=Math.floor((p.y-100)/95);
        if(p.x>=0&&p.x<=360&&lane>=0&&lane<3&&p.y<100+lane*95+80)deploy(s,lane,0,s.selection+1);
    },cancel(){},progress:s=>[s.goals,s.target],
    labels:s=>[
        {x:57,y:22,value:'',key:'sheep.tier'+Math.floor((s.level-1)/5),size:11,color:C.accentDark},
        {x:326,y:165+s.nextLane*95,value:Math.max(0,s.enemyTimer).toFixed(1),size:12,color:C.primary},
        {x:296,y:22,value:'♥'.repeat(Math.max(0,4-s.against)),size:13,color:C.primary},
        ...s.coinFx.filter(e=>e.age<.65).map(e=>({x:e.x,y:e.y-e.age*20,value:'+'+e.amount,size:14,color:C.accentDark})),
        {x:180,y:22,value:s.goals+' : '+s.against,size:22,color:C.accentDark},
        {x:64,y:64,value:String(s.coins),size:17,color:C.accentDark},
        {x:235,y:64,value:'',key:'sheep.'+s.feedback,size:12,color:s.feedback==='ready'?C.accentDark:C.primary},
        ...TYPES.flatMap((t,i)=>[{x:60+i*120,y:413,value:'',key:t.key,size:11,color:s.selection===i?C.surface:C.accentDark},{x:60+i*120,y:457,value:i===0?(s.freeCooldown>0?s.freeCooldown.toFixed(1):'') :String(t.cost),key:i===0&&s.freeCooldown<=0?'sheep.free':undefined,size:12,color:s.selection===i?C.surface:C.accentDark},{x:60+i*120,y:438,value:'',key:'sheep.stats'+i,size:9,color:s.selection===i?C.surface:C.accentDark}]),
    ],
    step(s,dt){
        if(s.ended)return;
        s.coinFx.forEach(e=>e.age+=dt);s.coinFx=s.coinFx.filter(e=>e.age<1);
        if(s.celebrate>0){s.celebrate+=dt;if(s.celebrate>=1)s.ended='win';return;}
        s.laneFlashTime=Math.max(0,s.laneFlashTime-dt);s.damageTime=Math.max(0,s.damageTime-dt);
        if(s.against>=4){if(s.damageTime<=0)s.ended='lose';return;}
        s.freeCooldown=Math.max(0,s.freeCooldown-dt);s.cooldown=Math.max(0,s.cooldown-dt);
        s.feedbackTime-=dt;if(s.feedbackTime<=0)s.feedback='ready';
        s.effects.forEach(e=>e.age+=dt);s.effects=s.effects.filter(e=>e.age<.7);
        s.enemyTimer-=dt;
        if(s.enemyTimer<=0){if(deploy(s,s.nextLane,1,s.nextWeight))planEnemy(s);else s.enemyTimer=.25;}
        moveSheep(s,dt);
        s.sheep=s.sheep.filter(q=>{
            if(q.x>=354||q.x<=6){
                const crossed=q.team===0?q.x>=354:q.x<=6;
                s.effects.push({x:q.x>=354?338:22,lane:q.lane,age:0,team:q.team});
                if(crossed){if(q.team===0){s.goals++;s.score+=75;reward(s,5,300,125+q.lane*95);}else{s.against++;s.errors++;s.damageTime=.65;}}
                if(!crossed&&q.team===1)reward(s,3,300,125+q.lane*95);
                return false;
            }return true;
        });
        if(s.goals>=s.target){s.celebrate=.001;s.score+=250;}
        else if(s.against>=4&&s.damageTime<=0)s.ended='lose';
    },draw,
};
