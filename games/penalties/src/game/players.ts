import type { GameObjects } from 'phaser';
import { C } from '@gamewingo/game-ui';
import type { Match,Point } from '../core/match';
type XY=readonly [number,number];
export type PlayerPose={keeperAngle:number;kick:number;breath:number;attack:boolean};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
function mix(a:number,b:number,t:number){const channel=(shift:number)=>Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t);return(channel(16)<<16)|(channel(8)<<8)|channel(0);}
const SKIN=mix(C.tint,C.primarySoft,.32),SKIN_SHADE=mix(SKIN,C.primaryPressed,.17),HAIR_SHADE=mix(C.ink,C.muted,.27);

/** Uses only the active simulation clock. Never reveals the bot's precommitted dive during aiming. */
export function playerPose(s:Match,reduced=false):PlayerPose{
    const attack=s.phase==='aim'||s.phase.startsWith('player');
    const flying=s.phase==='playerFlight'||s.phase==='botFlight';
    const kick=flying?Math.sin(Math.min(1,s.phaseMs/360)*Math.PI):0;
    let keeperAngle=0;
    if(attack&&(s.phase==='playerFlight'||s.phase==='playerFeedback')){
        const progress=s.phase==='playerFeedback'?1:clamp((s.phaseMs-260)/430,0,1);
        keeperAngle=clamp((s.botDive.x-200)/135,-1,1)*Math.sin(progress*Math.PI/2)*.85;
    }else if(!attack){
        const progress=s.phase==='defend'?.28:1;
        keeperAngle=clamp((s.keeper.x-200)/135,-1,1)*.75*progress;
    }
    return{attack,keeperAngle,kick,breath:reduced||flying?0:Math.sin(s.phaseMs/650)*.65};
}

type Athlete={origin:Point;kit:number;trim:number;keeper:boolean;rear:boolean;angle:number;kick:number;breath:number};
function athlete(g:GameObjects.Graphics,o:Athlete){
    const cos=Math.cos(o.angle),sin=Math.sin(o.angle);
    const p=([x,y]:XY):Point=>({x:o.origin.x+x*cos-y*sin,y:o.origin.y+x*sin+y*cos+o.breath});
    const polygon=(points:XY[],color:number,alpha=1)=>{
        const q=points.map(p);g.fillStyle(color,alpha).beginPath().moveTo(q[0].x,q[0].y);
        for(const v of q.slice(1))g.lineTo(v.x,v.y);
        g.closePath().fillPath();
    };
    const circle=(q:XY,r:number,color:number,alpha=1)=>{const v=p(q);g.fillStyle(color,alpha).fillCircle(v.x,v.y,r);};
    const line=(points:XY[],color:number,width:number,alpha=1)=>{const q=points.map(p);g.lineStyle(width,color,alpha).beginPath().moveTo(q[0].x,q[0].y);for(const v of q.slice(1))g.lineTo(v.x,v.y);g.strokePath();for(const v of [q[0],q[q.length-1]])g.fillStyle(color,alpha).fillCircle(v.x,v.y,width/2);};
    const boot=(q:XY,flip:number)=>{
        const [x,y]=q;
        polygon([[x-5,y-4],[x+4,y-4],[x+flip*11,y+1],[x+flip*10,y+5],[x-5,y+5]],C.ink);
        line([[x-4,y+5],[x+flip*9,y+5]],C.surface,2);
        line([[x-1,y-1],[x+3,y]],o.trim,1.4);line([[x-1,y+1],[x+3,y+2]],o.trim,1.4);
    };
    g.fillStyle(C.ink,.16).fillEllipse(o.origin.x,o.origin.y+56,70,14);
    // Articulated thighs, calves, socks and boots, rather than a pair of thick sticks.
    const legs: {hip:XY;knee:XY;ankle:XY;flip:number}[]=[
        {hip:[-8,17],knee:[-12,34],ankle:[-15,52],flip:-1},
        {hip:[8,17],knee:[10-8*o.kick,34-18*o.kick],ankle:[17-19*o.kick,51-32*o.kick],flip:1},
    ];
    for(const leg of legs){
        line([leg.hip,leg.knee],SKIN,9);line([leg.hip,[leg.knee[0],leg.knee[1]-6]],C.ink,12);
        line([leg.knee,leg.ankle],C.surface,8);line([[leg.knee[0],leg.knee[1]+3],[leg.knee[0]+.5,leg.knee[1]+6]],o.trim,8.4);
        boot(leg.ankle,leg.flip);
    }
    // Upper arms have short sleeves; forearms retain skin and visible elbows.
    for(const sign of [-1,1]){
        const shoulder:XY=[sign*14,-8];
        const elbow:XY=o.keeper?[sign*28,-15]:[sign*(24+7*o.kick),7-12*o.kick];
        const hand:XY=o.keeper?[sign*40,-29]:[sign*(23+12*o.kick),22-24*o.kick];
        line([shoulder,elbow],o.kit,11);line([elbow,hand],SKIN,7.5);circle(elbow,4,SKIN);
        if(o.keeper){
            line([[hand[0]-sign*3,hand[1]+3],hand],o.trim,10);
            circle(hand,7.6,C.ink,.2);circle(hand,6.5,C.surface);
            line([[hand[0]-3,hand[1]-2],[hand[0]+3,hand[1]-2]],o.trim,1.6);
            circle([hand[0]-sign*5,hand[1]+2],3.4,C.surface);
        }else circle(hand,4.2,SKIN);
    }
    // Neck, tapered jersey, side shading, shoulder seams and ribbed hem.
    polygon([[-5,-22],[5,-22],[6,-11],[-6,-11]],SKIN_SHADE);
    polygon([[-16,-12],[-6,-16],[6,-16],[16,-12],[15,12],[11,22],[-11,22],[-15,12]],o.kit);
    polygon([[8,-14],[16,-12],[15,12],[11,22],[5,22],[8,5]],mix(o.kit,C.ink,.19));
    polygon([[-15,-10],[-8,-14],[-8,15],[-12,19]],C.surface,.12);
    line([[-15,-10],[-8,-13]],o.trim,2.5);line([[15,-10],[8,-13]],o.trim,2.5);
    line([[-11,20],[11,20]],o.trim,2);line([[-5,-15],[0,-10],[5,-15]],o.trim,2.2);
    if(o.rear){
        // Original jersey number 9, drawn as geometry, not a branded logo.
        const q=p([0,-1]);g.lineStyle(2.6,o.trim).strokeCircle(q.x,q.y,4.3);line([[4,0],[3,10],[-2,11]],o.trim,2.6);
    }else{
        line([[-1,-2],[2,-4],[2,8]],o.trim,2.6);line([[-2,9],[6,9]],o.trim,2.6);
        circle([-8,-7],2.5,o.trim);circle([-8,-7],1,o.kit);
    }
    // Ear silhouettes, shaded head, shaped hair and a readable face on the goalkeeper.
    circle([-11,-31],3,SKIN_SHADE);circle([11,-31],3,SKIN_SHADE);circle([0,-32],12.5,SKIN_SHADE);circle([-1,-33],11.5,SKIN);
    if(o.rear){
        polygon([[-12,-31],[-12,-39],[-8,-44],[2,-46],[10,-42],[12,-35],[9,-25],[-8,-26]],C.ink);
        line([[-7,-40],[1,-42],[7,-39]],HAIR_SHADE,2.5);
    }else{
        polygon([[-12,-32],[-12,-39],[-7,-45],[2,-46],[11,-42],[12,-33],[8,-35],[6,-40],[-1,-38],[-8,-40],[-9,-32]],C.ink);
        line([[-7,-42],[0,-43],[6,-41]],HAIR_SHADE,2);
        line([[-7,-34],[-3,-35]],C.ink,1.5);line([[3,-35],[7,-34]],C.ink,1.5);
        circle([-4.5,-31.5],2.1,C.surface);circle([4.5,-31.5],2.1,C.surface);circle([-4.2,-31.5],1.1,C.ink);circle([4.2,-31.5],1.1,C.ink);
        line([[.5,-31],[1,-27]],SKIN_SHADE,1.4);line([[-3,-24],[3,-24]],mix(C.ink,SKIN,.55),1.2);
        circle([-7,-28],2,C.primarySoft,.35);circle([7,-28],2,C.primarySoft,.35);
    }
}

export function drawPlayers(g:GameObjects.Graphics,s:Match,reduced=false){
    const pose=playerPose(s,reduced),keeper=pose.attack?s.botKeeper:s.keeper;
    athlete(g,{origin:keeper,kit:pose.attack?C.surface:C.primary,trim:pose.attack?C.accentDark:C.surface,keeper:true,rear:false,angle:pose.keeperAngle,kick:0,breath:pose.breath});
    athlete(g,{origin:{x:200,y:444},kit:pose.attack?C.primary:C.accentDark,trim:C.surface,keeper:false,rear:true,angle:-pose.kick*.10,kick:pose.kick,breath:pose.breath*.5});
}
