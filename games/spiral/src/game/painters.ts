import type {GameObjects} from 'phaser';
import {C,motionAllowed} from '@gamewingo/game-ui';
import {GAP,TAU,sectorAt,type World,type Ring} from '../core/world';
import {mix,levelPalette,ringArcs,renderPose,type TowerVisual,type Arc} from './visual';
export const FIELD={x:24,y:139,w:352,h:480},BASE=230,RX=120,RY=36;
const THICKNESS=19,INNER=33;
type Point={x:number;y:number};
function polygon(g:GameObjects.Graphics,p:Point[],color:number,alpha=1){
 if(!p.length||alpha<=.005)return;
 g.fillStyle(color,alpha).beginPath().moveTo(p[0].x,p[0].y);
 for(const q of p.slice(1))g.lineTo(q.x,q.y);
 g.closePath().fillPath();
}
function point(cx:number,y:number,a:number,r:number):Point{return{x:cx+Math.cos(a)*r,y:y+Math.sin(a)*r*RY/RX};}
function arcPoints(cx:number,y:number,a:number,b:number,r:number){
 const count=Math.max(2,Math.ceil(Math.abs(b-a)/.045));
 return Array.from({length:count+1},(_,i)=>point(cx,y,a+(b-a)*i/count,r));
}
function band(g:GameObjects.Graphics,cx:number,y:number,a:number,b:number,outer:number,inner:number,color:number,alpha:number){
 polygon(g,[...arcPoints(cx,y,a,b,outer),...arcPoints(cx,y,b,a,inner)],color,alpha);
}
function rim(g:GameObjects.Graphics,cx:number,y:number,a:number,b:number,r:number,color:number,alpha:number,width=1){
 const points=arcPoints(cx,y,a,b,r);g.lineStyle(width,color,alpha).beginPath().moveTo(points[0].x,points[0].y);
 for(const p of points.slice(1))g.lineTo(p.x,p.y);
 g.strokePath();
}
function face(g:GameObjects.Graphics,cx:number,y:number,a:number,b:number,color:number,front:boolean,alpha:number){
 if(front){
  const count=Math.max(1,Math.ceil((b-a)/.12));
  for(let i=0;i<count;i++){
   const start=a+(b-a)*i/count,end=a+(b-a)*(i+1)/count,p=point(cx,y,start,RX),q=point(cx,y,end,RX),shade=.23+.19*(.5+.5*Math.cos((start+end)/2-.4));
   polygon(g,[p,q,{x:q.x,y:q.y+THICKNESS},{x:p.x,y:p.y+THICKNESS}],mix(color,C.ink,shade),alpha);
  }
  rim(g,cx,y+THICKNESS,a,b,RX,C.ink,alpha*.14);
 }else{
  const p=arcPoints(cx,y,a,b,INNER);
  polygon(g,[...p,...[...p].reverse().map(q=>({x:q.x,y:q.y+THICKNESS}))],mix(color,C.ink,.38),alpha);
 }
 band(g,cx,y,a,b,RX,INNER,mix(color,C.surface,.09),alpha);
 band(g,cx,y,a,b,RX,RX-4,mix(color,C.surface,.27),alpha);
 band(g,cx,y,a,b,INNER+4,INNER,mix(color,C.ink,.17),alpha);
 rim(g,cx,y,a,b,RX,C.surface,alpha*.32,1.1);
 if(color===C.danger){
  for(let angle=a+.08;angle<b-.03;angle+=.21){
   const p=point(cx,y,angle,57),q=point(cx,y,angle+.055,108);
   g.lineStyle(3,C.surface,alpha*.88).lineBetween(p.x,p.y,q.x,q.y);
  }
 }
}
function parts(a:number,b:number,front:boolean){
 const start=((a%TAU)+TAU)%TAU,end=start+b-a,cuts=[start,end,...[Math.PI,TAU,TAU+Math.PI].filter(n=>n>start&&n<end)].sort((x,y)=>x-y);
 return cuts.slice(1).map((n,i)=>[cuts[i],n]).filter(([x,y])=>(Math.sin((x+y)/2)>=0)===front);
}
function cap(g:GameObjects.Graphics,cx:number,y:number,angle:number,color:number,alpha:number,start:boolean){
 if((start?-Math.cos(angle):Math.cos(angle))<=0)return;
 const p=point(cx,y,angle,INNER),q=point(cx,y,angle,RX);
 polygon(g,[p,q,{x:q.x,y:q.y+THICKNESS},{x:p.x,y:p.y+THICKNESS}],mix(color,C.ink,start?.24:.36),alpha);
 g.lineStyle(1,C.surface,alpha*.35).lineBetween(p.x,p.y,q.x,q.y);
}
function ring(g:GameObjects.Graphics,source:Ring,rotation:number,y:number,color:number,front:boolean,alpha:number,spread=0,spin=0){
 const arcs=ringArcs(source);
 for(const arc of arcs){
  // On a smash, each physical sector becomes a separate volumetric fragment.
  const fragments:Arc[]=spread>0?Array.from({length:Math.round((arc.end-arc.start)/(Math.PI/6))},(_,i)=>({...arc,start:arc.start+i*Math.PI/6,end:arc.start+(i+1)*Math.PI/6,startCap:true,endCap:true})):[arc];
  for(const piece of fragments){
   const middle=(piece.start+piece.end)/2+rotation,a=piece.start+rotation+spin,b=piece.end+rotation+spin,cx=200+Math.cos(middle)*spread,cy=y+Math.sin(middle)*spread*.35,surface=piece.kind==='danger'?C.danger:color;
   for(const [start,end] of parts(a,b,front))face(g,cx,cy,start,end,surface,front,alpha);
   if(piece.startCap&&((Math.sin(a)>=0)===front))cap(g,cx,cy,a,surface,alpha,true);
   if(piece.endCap&&((Math.sin(b)>=0)===front))cap(g,cx,cy,b,surface,alpha,false);
  }
 }
}
function pillar(g:GameObjects.Graphics,pole:number,cameraZ:number){
 const top=FIELD.y+12,bottom=FIELD.y+FIELD.h-12,left=178,width=44;
 g.fillStyle(mix(pole,C.ink,.16)).fillEllipse(200,bottom,44,15);
 // A continuous cylinder gradient from the same theme hue.
 for(let i=0;i<30;i++){
  const t=i/29,light=Math.pow(Math.max(0,Math.cos((t-.35)*Math.PI)),2),color=mix(mix(pole,C.ink,.16),mix(pole,C.surface,.39),light);
  g.fillStyle(color).fillRect(left+i*width/30,top,width/30+.2,bottom-top);
 }
 g.fillStyle(mix(pole,C.surface,.3)).fillEllipse(200,top,44,15);
 g.lineStyle(1,C.surface,.25).lineBetween(185,top+4,185,bottom-2);
 for(let z=Math.floor(cameraZ/120)*120;z<cameraZ+650;z+=120){
  const y=BASE+z-cameraZ;
  if(y>top+12&&y<bottom-5)g.lineStyle(1,C.surface,.045).strokeEllipse(200,y,43,12);
 }
}
export function paint(g:GameObjects.Graphics,s:World,view:TowerVisual){
 const palette=levelPalette(s.level),pose=renderPose(s),cameraZ=view.cameraZ,decorative=motionAllowed();
 g.clear();g.fillStyle(palette.background).fillRoundedRect(FIELD.x,FIELD.y,FIELD.w,FIELD.h,24);
 g.fillStyle(C.surface,.36).fillEllipse(139,FIELD.y+151,185,260);
 g.fillStyle(palette.main,.055).fillEllipse(200,603,264,25);
 const finish:Ring={depth:s.rings.length*GAP,sectors:Array(12).fill('safe'),cleared:false};
 const draw=(front:boolean)=>{
  const drawOne=(r:Ring,rotation:number,alpha:number,drop=0,spread=0,spin=0,isFinish=false)=>{
   const y=BASE+r.depth-cameraZ+drop,upper=FIELD.y+46,lower=FIELD.y+FIELD.h-60;
   if(y<=upper||y>=lower)return;
   const fade=Math.min(1,(y-upper)/28,(lower-y)/28);
   ring(g,r,rotation,y,isFinish?mix(palette.main,C.surface,.28):palette.main,front,alpha*fade,spread,spin);
  };
  s.rings.forEach(r=>{if(!r.cleared)drawOne(r,pose.rotation,1);});drawOne(finish,pose.rotation,1,0,0,0,true);
  if(decorative)for(const e of view.effects){
   const progress=e.age/(e.smash?420:300),fade=(1-progress)*(1-progress);
   drawOne(s.rings[e.index],e.smash?e.rotation:pose.rotation,fade,progress*progress*(e.smash?42:17),e.smash?progress*37:0,e.smash?progress*.35:0);
  }
 };
 draw(false);pillar(g,palette.pole,cameraZ);
 // Ambient contact shading on the column, not over empty gaps.
 for(const r of s.rings){
  const y=BASE+r.depth-cameraZ;
  if(!r.cleared&&y>FIELD.y+45&&y<FIELD.y+FIELD.h-60)g.fillStyle(C.ink,.10).fillEllipse(200,y+16,43,14);
 }
 draw(true);
 const radius=13,next=s.rings[s.passed]??finish,plane=BASE+next.depth-cameraZ+RY,foot=BASE+pose.z-cameraZ+RY,air=Math.max(0,plane-foot),shadowScale=Math.max(.2,1-air/125);
 if(sectorAt(next,pose.rotation)!=='gap'&&plane>FIELD.y&&plane<FIELD.y+FIELD.h-15){
  g.fillStyle(C.ink,.06*shadowScale).fillEllipse(201,plane-3,41*shadowScale,13*shadowScale);
  g.fillStyle(C.ink,.17*shadowScale).fillEllipse(200,plane-3,27*shadowScale,7*shadowScale);
 }
 const impact=s.bounceMs>0?Math.exp(-(180-s.bounceMs)/40)*.29:0,stretch=decorative?Math.min(.18,Math.abs(s.vy)/5300):0;
 const rx=radius*(1+impact-stretch*.48),ry=radius*(1-impact+stretch),y=foot-ry;
 if(decorative&&s.vy>100)for(let i=4;i>0;i--)g.fillStyle(palette.ball,.035*(5-i)).fillEllipse(200,y-s.vy*i*.012,Math.max(4,23-i*4),Math.max(4,23-i*4));
 if(s.chain>=3){g.fillStyle(palette.ball,.08).fillCircle(200,y,radius+9);g.lineStyle(1,palette.ball,.22).strokeCircle(200,y,radius+5);}
 g.fillStyle(palette.ballDark).fillEllipse(200,y,rx*2,ry*2);
 for(let i=9;i>=1;i--){
  const ratio=i/10,light=(1-ratio)*.85,color=mix(palette.ball,C.surface,light*light);
  g.fillStyle(color).fillEllipse(200-(1-ratio)*4,y-(1-ratio)*5,rx*2*ratio,ry*2*ratio);
 }
 g.fillStyle(C.surface,.8).fillEllipse(195,y-6,5,3);
 if(s.flashMs>0)g.lineStyle(2,s.lastEvent==='danger'?C.danger:palette.ball,s.flashMs/180*.5).strokeRoundedRect(FIELD.x+2,FIELD.y+2,FIELD.w-4,FIELD.h-4,22);
}
export function icon(g:GameObjects.Graphics,level=1){
 const p=levelPalette(level);
 g.fillStyle(p.pole).fillRoundedRect(190,109,20,108,8);
 for(const y of [139,189]){
  g.fillStyle(mix(p.main,C.ink,.27)).fillEllipse(200,y,105,34);
  g.fillStyle(p.main).fillEllipse(200,y-6,105,29);
  g.fillStyle(p.pole).fillEllipse(200,y-6,24,8);
 }
 g.fillStyle(p.ballDark).fillCircle(229,111,11);g.fillStyle(p.ball).fillCircle(228,110,10);g.fillStyle(C.surface,.7).fillCircle(226,107,3);
}
