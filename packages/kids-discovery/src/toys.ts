import type {Scene,GameObjects} from 'phaser';
import {C} from '@gamewingo/game-ui';

type G=GameObjects.Graphics;
export function toyMix(a:number,b:number,t:number){return [16,8,0].reduce((v,s)=>v|(Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t)<<s),0)}
function polygon(g:G,points:number[]){g.beginPath().moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);g.closePath().fillPath()}
function face(g:G,kind:string,size:number,x:number,y:number){
 const h=size/2,w=kind==='tall'?size*.4:size,height=kind==='bar'?size*.4:size;
 if(kind==='circle')g.fillCircle(x,y,h);
 else if(kind==='triangle')polygon(g,[x,y-h,x+h*.96,y+h*.82,x-h*.96,y+h*.82]);
 else if(kind==='star'){const pts:number[]=[];for(let i=0;i<10;i++){const r=i%2?h*.44:h,a=-Math.PI/2+i*Math.PI/5;pts.push(x+Math.cos(a)*r,y+Math.sin(a)*r)}polygon(g,pts)}
 else g.fillRoundedRect(x-w/2,y-height/2,w,height,Math.min(size*.13,9));
}
/** Same front silhouette at every size: a raised rim, inset face and soft highlight. */
export function paintToyShape(g:G,kind:string,size:number,color:number,cx=0,cy=0,alpha=1){
 const depth=Math.max(1,Math.min(7,size*.075));
 g.fillStyle(C.ink,.075*alpha);face(g,kind,size*1.01,cx+1,cy+depth+2);
 g.fillStyle(toyMix(color,C.ink,.22),alpha);face(g,kind,size,cx,cy+depth);
 g.fillStyle(toyMix(color,C.surface,.24),alpha);face(g,kind,size,cx,cy);
 g.fillStyle(color,alpha);face(g,kind,size*.91,cx,cy+size*.008);
 g.fillStyle(toyMix(color,C.surface,.055),alpha);face(g,kind,size*.80,cx-size*.018,cy-size*.035);
 if(size>=24){g.fillStyle(C.surface,.23*alpha).fillEllipse(cx-size*.12,cy-size*(kind==='bar'?.09:.22),size*(kind==='tall'?.16:.30),size*.085)}
}
function oval(g:G,x:number,y:number,w:number,h:number,color:number){
 g.fillStyle(toyMix(color,C.ink,.18)).fillEllipse(x,y+3,w,h);
 g.fillStyle(color).fillEllipse(x,y,w,h);
 g.fillStyle(C.surface,.25).fillEllipse(x-w*.15,y-h*.22,w*.35,h*.16);
}
/** Countable toys: one silhouette per object, with a stable centre for the number hint. */
export function makeToyItem(scene:Scene,x:number,y:number,kind:string,size:number):GameObjects.Container{
 const root=scene.add.container(x,y),g=scene.add.graphics();root.add(g);const s=size;
 if(kind==='star')paintToyShape(g,'star',s,C.gold);
 else if(kind==='ball'){paintToyShape(g,'circle',s*.88,C.primary);g.lineStyle(Math.max(1,s*.025),toyMix(C.primary,C.ink,.22),.6).beginPath().arc(0,0,s*.31,-1.7,1.3).strokePath()}
 else if(kind==='apple'){
  oval(g,-s*.13,s*.07,s*.58,s*.66,C.danger);oval(g,s*.13,s*.07,s*.58,s*.66,C.danger);
  g.lineStyle(s*.055,C.accentDark).lineBetween(0,-s*.22,s*.025,-s*.42);oval(g,s*.15,-s*.35,s*.26,s*.12,C.accent);
 }else if(kind==='heart'){
  for(const [offset,color]of [[s*.055,toyMix(C.danger,C.ink,.22)],[0,C.danger]] as const){g.fillStyle(color).fillCircle(-s*.19,-s*.12+offset,s*.22).fillCircle(s*.19,-s*.12+offset,s*.22).fillTriangle(-s*.39,-s*.02+offset,s*.39,-s*.02+offset,0,s*.45+offset)}
  g.fillStyle(C.surface,.28).fillEllipse(-s*.20,-s*.18,s*.17,s*.09);
 }else if(kind==='flower'){
  for(let i=0;i<6;i++){const a=i*Math.PI/3;oval(g,Math.cos(a)*s*.25,Math.sin(a)*s*.25,s*.36,s*.36,C.primary)}paintToyShape(g,'circle',s*.36,C.gold);
 }else if(kind==='leaf'){
  oval(g,0,0,s*.52,s*.90,C.accent);g.lineStyle(Math.max(1.3,s*.035),C.accentDark,.8).lineBetween(0,-s*.35,0,s*.45);for(const y of [-.18,0,.18])g.lineBetween(0,y*s,-s*.14,(y-.1)*s).lineBetween(0,(y+.06)*s,s*.14,(y-.04)*s);
 }else if(kind==='balloon'){
  oval(g,0,-s*.10,s*.65,s*.73,C.primary);g.fillStyle(C.primary).fillTriangle(-s*.07,s*.23,s*.07,s*.23,0,s*.33);g.lineStyle(Math.max(1,s*.025),C.accentDark).lineBetween(0,s*.30,s*.05,s*.49);
 }else if(kind==='drop'){
  for(const [offset,color]of [[s*.045,toyMix(C.accent,C.ink,.22)],[0,C.accent]] as const){g.fillStyle(color).fillCircle(0,s*.15+offset,s*.29).fillTriangle(-s*.25,offset,0,-s*.48+offset,s*.25,offset)}g.fillStyle(C.surface,.32).fillEllipse(-s*.10,s*.07,s*.10,s*.24);
 }else if(kind==='ring'){
  const width=Math.max(3,s*.17);g.lineStyle(width,toyMix(C.gold,C.ink,.24)).strokeCircle(0,s*.045,s*.31);g.lineStyle(width,C.gold).strokeCircle(0,0,s*.31);g.lineStyle(width*.32,C.goldSoft).beginPath().arc(0,0,s*.31,Math.PI*1.03,Math.PI*1.65).strokePath();
 }else if(kind==='fish'){
  g.fillStyle(C.accentDark).fillTriangle(-s*.20,0,-s*.48,-s*.24,-s*.48,s*.24);oval(g,s*.04,0,s*.68,s*.48,C.accent);g.fillStyle(C.surface).fillCircle(s*.22,-s*.06,s*.065);g.fillStyle(C.ink).fillCircle(s*.23,-s*.06,s*.027);
 }
 return root;
}
