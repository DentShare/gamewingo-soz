import type {GameObjects} from 'phaser';
import {motionAllowed} from '@gamewingo/game-ui';
import {C,circle,line,mix,polygon} from '@gamewingo/game-pilot/art';
import {LEVELS,TYPES,type World,type Sheep} from './world';
import {sheepPose} from './visual';

function sheep(g:GameObjects.Graphics,q:Sheep,y:number,clockMs:number,scale=1,animated=true,near=0){
 const dir=q.team===0?1:-1,ram=q.weight===3,scout=q.weight===2;
 const w=ram?19:scout?15:16,x=q.x-dir*(ram?10:8)*near,p=sheepPose(q,clockMs,animated);
 const yy=y+p.lift,coat=q.team===0?C.surface:mix(C.surface,C.gold,.13);
 const shade=mix(coat,C.accentDark,.19),face=q.team===0?C.accent:C.primary;
 const dark=mix(face,C.ink,.28),scarf=q.team===0?C.primary:C.accent;
 g.save();g.translateCanvas(x,y);g.scaleCanvas(scale*p.sx,scale*p.sy);g.translateCanvas(-x,-y);
 // Soft grounded shadow remains at the feet, not attached to the bouncing wool.
 g.fillStyle(C.accentDark,.05).fillEllipse(x,y+18,w*2+19,11);
 g.fillStyle(C.accentDark,.13).fillEllipse(x,y+18,w*1.9,6);
 const feet=[-10,8];
 for(let layer=0;layer<2;layer++){
  for(const dx of feet){
   const step=p.stride*(dx<0?1:-1)*(layer===0?-1:1),fx=x+dx+step-(q.contact?dir*4:0);
   const fy=y+17-Math.max(0,step)*.45;
   line(g,x+dx,yy+5,fx,fy,layer?dark:mix(dark,coat,.45),layer?3:2.5);
   g.fillStyle(layer?C.accentDark:mix(C.accentDark,coat,.4),1).fillRoundedRect(fx-3,fy-1,6,3,1.2);
  }
  if(layer===0){
   // Separate near/far legs with the body between them.
   g.fillStyle(shade,1).fillEllipse(x,yy+1,w*2+3,28);
   g.fillStyle(coat,1).fillEllipse(x-1,yy-3,w*2+1,28);
  }
 }
 const tailY=yy+(animated?Math.sin(clockMs/190+q.id)*1.4:0);
 g.fillStyle(shade).fillCircle(x-dir*(w+1),tailY,5.5);
 g.fillStyle(coat).fillCircle(x-dir*(w+2),tailY-1.5,5);
 // Tufts overlap like a sculpted toy, with shared light from the upper left.
 for(let n=0;n<8;n++){
  const a=n*Math.PI/4,cx=x+Math.cos(a)*w*.77,cy=yy-3+Math.sin(a)*9;
  const r=ram?7.8:7;
  g.fillStyle(shade).fillCircle(cx,cy+1.5,r);
  g.fillStyle(coat).fillCircle(cx-.5,cy-1,r-.25);
  g.fillStyle(C.surface,.62).fillEllipse(cx-1.5,cy-3,r*.9,3.4);
 }
 g.fillStyle(mix(coat,C.surface,.65),.75).fillEllipse(x-3,yy-8,w*1.5,11);
 // Ears behind the head; the face is rounder for the basic sheep.
 const hx=x+dir*(w-1),hy=yy+(q.contact?2:0);
 g.fillStyle(dark).fillEllipse(hx-dir*3,hy-9+p.ear,11,6);
 g.fillStyle(mix(face,C.surface,.35)).fillEllipse(hx-dir*4,hy-10+p.ear,7,3);
 g.fillStyle(dark).fillEllipse(hx+dir*2,hy+1,ram?21:18,ram?23:22);
 g.fillStyle(face).fillEllipse(hx+dir*2,hy-1,ram?20:17,ram?23:22);
 g.fillStyle(C.surface,.21).fillEllipse(hx,hy-7,9,5);
 // Rounded muzzle, nostril and an expressive eye; no facial animation RNG.
 g.fillStyle(mix(face,C.surface,.35)).fillEllipse(hx+dir*7,hy+6,10,8);
 g.fillStyle(dark).fillCircle(hx+dir*10,hy+5,1.1);
 const ex=hx+dir*5,ey=hy-3;
 if(p.blink)line(g,ex-2,ey,ex+2,ey,dark,1.5);
 else{
  g.fillStyle(C.surface).fillEllipse(ex,ey,5.4,6.4);
  g.fillStyle(C.ink).fillCircle(ex+dir*.7,ey+.1,1.6);
  g.fillStyle(C.surface).fillCircle(ex+dir*.9-.4,ey-.7,.65);
 }
 line(g,hx+dir*4,hy+10,hx+dir*7,hy+9,dark,1,.65);
 if(ram){
  const hornX=hx-dir*4,hornY=hy-10;
  g.lineStyle(5,mix(C.gold,C.ink,.3)).strokeCircle(hornX,hornY+1,8);
  g.lineStyle(4,C.gold).strokeCircle(hornX-1,hornY-1,7.3);
  g.lineStyle(1.5,mix(C.gold,C.surface,.6)).strokeCircle(hornX-1.3,hornY-2,5.3);
  g.lineStyle(2,mix(C.gold,C.ink,.3)).beginPath().arc(hornX,hornY,3.1,0,Math.PI*1.5).strokePath();
  if(q.contact)line(g,ex-dir*3,ey-6,ex+dir*2,ey-4,dark,1.7);
 }else if(scout){
  const neck=x+dir*(w-7),fy=yy+5;
  polygon(g,[{x:neck,y:fy-1},{x:x-dir*9,y:fy+p.scarf},{x:x-dir*15,y:fy+5+p.scarf},{x:x-dir*10,y:fy+9+p.scarf},{x:neck,y:fy+4}],scarf);
  line(g,neck,yy-2,neck,yy+9,mix(scarf,C.surface,.15),3.5);
  g.fillStyle(mix(scarf,C.surface,.5)).fillCircle(neck-dir*2,fy,2);
 }else{
  // Small forelock makes the basic sheep distinct from the scout silhouette.
  for(let n=0;n<3;n++)g.fillStyle(coat).fillCircle(hx-dir*(4-n*3),hy-11,3.5);
 }
 if(animated&&scale>.7){
  const moving=Math.min(1,Math.abs(q.vx)/45);
  const count=q.contact?(ram?4:2):moving>0?2:0;
  for(let n=0;n<count;n++){
   const t=(clockMs/1000*(q.contact?1.7:1.2)+q.id*.13+n/count)%1;
   g.fillStyle(mix(C.gold,C.surface,.5),(1-t)**2*(q.contact?.3:.14)).fillCircle(x-dir*(w+5+t*18),y+17-t*8,1.5+t*(ram?3:2));
  }
 }
 g.restore();
}

export function draw(g:GameObjects.Graphics,s:World){
 const cfg=LEVELS[s.level-1],chapter=Math.floor((s.level-1)/5),animated=motionAllowed();
 const meadow=mix(C.success,C.surface,chapter===1?.83:.9);
 g.fillStyle(meadow).fillRoundedRect(0,0,360,472,18);
 // Low-contrast scenery stays behind HUD and never obscures playable lanes.
 g.fillStyle(C.surface,.25).fillEllipse(40,96,160,36).fillEllipse(290,93,190,36);
 g.fillStyle(C.accentDark,.07).fillRoundedRect(10,11,340,77,14);
 g.fillStyle(C.surface,.96).fillRoundedRect(10,8,340,77,14);
 circle(g,27,63,9,C.gold);g.lineStyle(1,C.primaryPressed,.5).strokeCircle(27,63,6);
 for(let lane=0;lane<3;lane++){
  const y=100+lane*95;
  const open=s.cooldown<=0&&s.coins>=TYPES[s.selection].cost&&(s.selection!==0||s.freeCooldown<=0)&&!s.sheep.some(q=>q.lane===lane&&Math.abs(q.x-24)<36);
  g.fillStyle(C.accentDark,.10).fillRoundedRect(10,y+5,340,80,16);
  g.fillStyle(mix(meadow,C.surface,.47)).fillRoundedRect(10,y,340,80,16);
  g.fillStyle(C.surface,.45).fillRoundedRect(13,y+3,334,5,3);
  g.fillStyle(C.accent,open?.14:.04).fillRoundedRect(10,y,48,80,16);
  // Entrance ring is static unless the player actually sends a sheep.
  if(open){g.lineStyle(1.5,C.accent,.4).strokeCircle(35,y+40,14);line(g,31,y+34,38,y+40,C.accent,2,.8);line(g,38,y+40,31,y+46,C.accent,2,.8);}
  if(s.laneFlash===lane&&s.laneFlashTime>0)g.lineStyle(3,C.accent,s.laneFlashTime/.45).strokeRoundedRect(11,y+1,338,78,15);
  for(let n=0;n<10;n++){
   const x=35+n*31,gy=y+65+(n%3)*3;
   g.fillStyle(C.accentDark,.045).fillEllipse(x,gy+1,12,3);
   line(g,x-3,gy,x-1,gy-4,C.success,1,.24);line(g,x+1,gy,x+3,gy-3,C.success,1,.24);
   if((n+lane)%4===0){g.fillStyle(C.surface,.65).fillCircle(x+5,gy-3,2);g.fillStyle(C.gold,.6).fillCircle(x+5,gy-3,.8);}
  }
  if(cfg.mud===lane){
   g.fillStyle(mix(C.gold,C.ink,.4),.23).fillRoundedRect(135,y+8,90,63,19);
   for(let n=0;n<4;n++){g.fillStyle(C.surface,.13).fillEllipse(148+n*18,y+22+n%2*26,18,5);g.fillStyle(C.ink,.07).fillEllipse(150+n*18,y+27+n%2*26,13,4);}
  }
  for(const x of [19,341]){
   const color=x===19?C.accent:C.primary;
   for(const fy of [y+10,y+62]){
    g.fillStyle(C.accentDark,.13).fillEllipse(x+2,fy+14,13,4);
    g.fillStyle(mix(color,C.ink,.15)).fillRoundedRect(x-3,fy,7,14,2);
    g.fillStyle(mix(color,C.surface,.3)).fillRoundedRect(x-3,fy,4,11,2);
   }
  }
  if(s.nextLane===lane){
   const urgent=s.enemyTimer<1,alpha=urgent?.85:.45;
   g.fillStyle(C.primary,alpha*.12).fillRoundedRect(307,y+3,40,74,10);
   g.lineStyle(2,C.primary,alpha).strokeCircle(327,y+14,9);
   for(let k=0;k<s.nextWeight;k++)g.fillStyle(C.primary,alpha).fillCircle(322+k*5,y+14,1.6);
   line(g,334,y+36,322,y+41,C.primary,2,alpha);line(g,322,y+41,334,y+46,C.primary,2,alpha);
  }
 }
 // Stable lane ordering; no sort/mutation of world.sheep during rendering.
 for(let lane=0;lane<3;lane++)for(const q of s.sheep)if(q.lane===lane){
  const pose=sheepPose(q,s.clockMs,animated),dir=q.team===0?1:-1;
  let gap=Infinity;
  for(const other of s.sheep)if(other.lane===lane&&other.team!==q.team&&(other.x-q.x)*dir>=0)gap=Math.min(gap,Math.abs(other.x-q.x));
  const near=q.contact?1:Math.max(0,1-(gap-36)/28),t=Math.min(1,near);
  // Ease the visible heads into contact before collision; physical x is untouched.
  sheep(g,q,140+lane*95,s.clockMs,pose.spawn,animated,t*t*(3-2*t));
 }
 if(animated)for(const e of s.effects){
  const t=e.age/.7,color=e.team===0?C.gold:C.primary;
  g.lineStyle(2.5,color,(1-t)**2).strokeEllipse(e.x,140+e.lane*95,12+t*35,16+t*28);
  for(let k=0;k<8;k++){const a=k*Math.PI/4;g.fillStyle(color,(1-t)**2).fillCircle(e.x+Math.cos(a)*t*25,140+e.lane*95+Math.sin(a)*t*21,3*(1-t));}
 }
 if(animated)for(const e of s.coinFx){const t=Math.min(1,e.age),u=1-(1-t)**3,x=e.x+(27-e.x)*u,y=e.y+(63-e.y)*u-Math.sin(t*Math.PI)*45;circle(g,x,y,5,C.gold);g.lineStyle(1,C.primaryPressed,.6).strokeCircle(x,y,3);}
 if(s.damageTime>0)g.lineStyle(4,C.primary,s.damageTime/.65*.7).strokeRoundedRect(3,3,354,384,16);
 for(let i=0;i<3;i++){
  const x=60+i*120,selected=s.selection===i,available=s.coins>=TYPES[i].cost&&(i!==0||s.freeCooldown<=0);
  g.fillStyle(C.accentDark,.09).fillRoundedRect(x-55,401,110,69,12);
  g.fillStyle(selected?C.accent:C.surface,available?1:.75).fillRoundedRect(x-55,398,110,70,12);
  g.lineStyle(selected?2:1,selected?C.accentDark:C.surface,selected?.45:.7).strokeRoundedRect(x-54,399,108,68,11);
  sheep(g,{id:i,x,lane:0,team:0,weight:i+1,vx:0,age:1,contact:false},425,0,.4,false);
  if(i>0)circle(g,x-15,457,3,C.gold);
  if(i===0&&s.freeCooldown>0){g.fillStyle(C.surface,.3).fillRoundedRect(x-45,463,90,3,1);g.fillStyle(C.gold).fillRoundedRect(x-45,463,90*(1-s.freeCooldown/1.5),3,1);}
 }
}
