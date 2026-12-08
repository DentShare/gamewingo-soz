import type {GameObjects} from 'phaser';import {C,motionAllowed} from '@gamewingo/game-ui';import {CX,CY,RADIUS,TAU,LAUNCH_Y,type World} from '../core/world';
export const FIELD={x:24,y:139,w:352,h:486};type Point={x:number;y:number};
function polygon(g:GameObjects.Graphics,p:Point[],color:number,alpha=1){g.fillStyle(color,alpha).beginPath().moveTo(p[0].x,p[0].y);for(const q of p.slice(1))g.lineTo(q.x,q.y);g.closePath().fillPath();}
function knife(g:GameObjects.Graphics,tip:Point,angle:number,alpha=1,scale=1){
 const p=(r:number,t:number)=>({x:tip.x+(Math.cos(angle)*r-Math.sin(angle)*t)*scale,y:tip.y+(Math.sin(angle)*r+Math.cos(angle)*t)*scale});
 polygon(g,[p(0,0),p(12,-5),p(30,-4),p(32,4),p(11,5)],C.divider,alpha);polygon(g,[p(0,0),p(13,-1),p(30,-1),p(30,4),p(11,5)],C.surface,alpha);
 polygon(g,[p(31,-9),p(35,-9),p(35,9),p(31,9)],C.accentDark,alpha);polygon(g,[p(35,-4),p(55,-4),p(58,-2),p(58,2),p(55,4),p(35,4)],C.ink,alpha);
 for(let i=0;i<3;i++){const a=p(39+i*5,-4),b=p(39+i*5,4);g.lineStyle(1,C.accentSoft,alpha).lineBetween(a.x,a.y,b.x,b.y);}
 const rivet=p(53,0);g.fillStyle(C.divider,alpha).fillCircle(rivet.x,rivet.y,1.5*scale);
}
function apple(g:GameObjects.Graphics,x:number,y:number,alpha=1){
 g.fillStyle(C.primaryPressed,alpha).fillEllipse(x-4,y,14,18);g.fillStyle(C.primary,alpha).fillEllipse(x+3,y,15,18);g.fillStyle(C.surface,alpha*.6).fillEllipse(x+5,y-4,3,6);g.lineStyle(2,C.ink,alpha*.65).lineBetween(x,y-7,x+2,y-13);g.fillStyle(C.accent,alpha).fillEllipse(x+6,y-12,10,5);
}
function target(g:GameObjects.Graphics,x:number,y:number,r:number,rotation:number,alpha=1){
 g.fillStyle(C.ink,.08*alpha).fillEllipse(x+2,y+r+27,r*1.4,18);g.fillStyle(C.primaryPressed,alpha).fillCircle(x,y+6,r+3);g.fillStyle(C.primarySoft,alpha).fillCircle(x,y,r);g.fillStyle(C.chipBg,alpha).fillCircle(x,y,r-8);g.fillStyle(C.tint,alpha).fillCircle(x,y,r-15);
 for(const f of [.26,.48,.68,.84]){g.lineStyle(1.5,C.primaryPressed,alpha*.33).strokeEllipse(x+Math.sin(rotation)*2,y,r*f*2,r*f*1.87);}
 g.fillStyle(C.primarySoft,alpha*.7).fillCircle(x+Math.cos(rotation)*r*.12,y+Math.sin(rotation)*r*.12,4);
 for(let i=0;i<5;i++){const a=rotation+i*TAU/5+.3,from={x:x+Math.cos(a)*r*.81,y:y+Math.sin(a)*r*.81},to={x:x+Math.cos(a+.03)*r*.98,y:y+Math.sin(a+.03)*r*.98};g.lineStyle(2,C.primaryPressed,alpha*.5).lineBetween(from.x,from.y,to.x,to.y);}
 g.lineStyle(1,C.surface,alpha*.7).strokeCircle(x-1,y-1,r-8);
}
function broken(g:GameObjects.Graphics,s:World){
 const progress=1-s.clearMs/650,alpha=1-progress;
 for(let i=0;i<6;i++){
  const a=i*TAU/6+s.rotation,b=a+TAU/6-.03,mid=(a+b)/2,shift=progress*65,x=CX+Math.cos(mid)*shift,y=CY+Math.sin(mid)*shift+progress*progress*25;
  const points=[{x,y},...Array.from({length:12},(_,j)=>({x:x+Math.cos(a+(b-a)*j/11)*RADIUS,y:y+Math.sin(a+(b-a)*j/11)*RADIUS}))];polygon(g,points,i%2?C.chipBg:C.primarySoft,alpha);
 }
}
export function paint(g:GameObjects.Graphics,s:World){
 g.clear();g.fillStyle(C.surface).fillRoundedRect(FIELD.x,FIELD.y,FIELD.w,FIELD.h,24);g.fillStyle(C.accent,.035).fillCircle(CX,CY,147);
 const alpha=s.clearMs>0?Math.max(0,s.clearMs/650):1;
 if(s.clearMs>0&&motionAllowed())broken(g,s);else target(g,CX,CY,RADIUS,s.rotation,alpha);
 for(const a of s.stuck){const angle=a+s.rotation;knife(g,{x:CX+Math.cos(angle)*(RADIUS-10),y:CY+Math.sin(angle)*(RADIUS-10)},angle,alpha);}
 for(const a of s.apples)if(!a.taken){const angle=a.angle+s.rotation;apple(g,CX+Math.cos(angle)*(RADIUS+8),CY+Math.sin(angle)*(RADIUS+8),alpha);}
 const direction=s.omega>=0?1:-1,arrowY=456;g.lineStyle(3,C.accent,.7).beginPath().moveTo(183,arrowY+3).lineTo(217,arrowY+3).strokePath();polygon(g,[{x:200+direction*17,y:arrowY-3},{x:200+direction*25,y:arrowY+3},{x:200+direction*17,y:arrowY+9}],C.accent,.7);
 for(let i=0;i<s.needed;i++)g.fillStyle(i<s.landed?C.accent:C.slot).fillCircle(200+(i-(s.needed-1)/2)*18,489,5);
 if(s.flight){
  if(motionAllowed())g.lineStyle(2,C.primary,.16).lineBetween(CX,s.flight.y+67,CX,Math.min(LAUNCH_Y+25,s.flight.y+110));knife(g,{x:CX,y:s.flight.y},Math.PI/2);
 }else if(s.clearMs<=0)knife(g,{x:CX,y:LAUNCH_Y},Math.PI/2,s.cooldown>0?.3:1);
 for(let i=0;i<3;i++){
  const x=318+i*17,y=600,color=i<s.lives?C.danger:C.divider;g.fillStyle(color).fillCircle(x-2.5,y,3.6).fillCircle(x+2.5,y,3.6);polygon(g,[{x:x-6,y},{x:x+6,y},{x,y:y+8}],color);
 }
 if(s.flashMs>0)g.lineStyle(2,C.danger,s.flashMs/250*.7).strokeRoundedRect(FIELD.x+2,FIELD.y+2,FIELD.w-4,FIELD.h-4,22);
}
export function icon(g:GameObjects.Graphics){target(g,200,155,47,.3);knife(g,{x:225,y:183},Math.PI/4,1,.6);apple(g,169,116);}
