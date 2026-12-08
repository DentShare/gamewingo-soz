import type {GameObjects} from 'phaser';
import {C,line,polygon,mix} from '@gamewingo/game-pilot/art';
import type {World} from './world';

export function draw(g:GameObjects.Graphics,s:World){
 const tier=Math.floor((s.level-1)/5),sky=mix(tier===0?C.accent:tier===1?C.gold:C.accentDark,C.surface,.9);
 g.fillStyle(sky,1).fillRoundedRect(0,0,360,472,18);
 g.fillStyle(C.gold,.22).fillCircle(290,125,24);
 for(let layer=0;layer<2;layer++)for(let i=0;i<6;i++){
  const x=((i*125-s.cameraX*(.13+layer*.1))%750+750)%750-100,y=165+layer*105+(i%3)*28-s.cameraY*.1;
  g.fillStyle(C.surface,layer?.5:.8).fillEllipse(x,y,80,18);g.fillEllipse(x-15,y-6,30,18);
 }
 const X=(x:number)=>x-s.cameraX,Y=(y:number)=>y-s.cameraY;
 for(const p of s.platforms){
  const x=X(p.x),y=Y(p.y);if(x+p.w<0||x>360||y<80||y>390)continue;
  if(p.gone>0){g.lineStyle(1,C.primary,.18).strokeRoundedRect(x,y,p.w,20,6);continue;}
  const color=p.kind==='fragile'?C.primary:C.accent,shake=p.trigger>=0?Math.sin(s.clockMs/25)*Math.min(2,p.trigger*2):0;
  g.fillStyle(C.ink,.09).fillRoundedRect(x+3,y+6,p.w,23,8);
  g.fillStyle(mix(color,C.ink,.3),1).fillRoundedRect(x+shake,y,p.w,22,7);
  g.fillStyle(color,1).fillRoundedRect(x+shake,y,p.w,9,5);
  line(g,x+9,y+2,x+p.w-9,y+2,C.surface,2,.55);
  if(p.index===s.landed+1)g.lineStyle(2,C.gold,.6).strokeRoundedRect(x-3,y-4,p.w+6,28,9);
  if(p.kind==='moving'){line(g,x+p.w/2-10,y+15,x+p.w/2+10,y+15,C.surface,2,.7);polygon(g,[{x:x+p.w/2-12,y:y+15},{x:x+p.w/2-7,y:y+11},{x:x+p.w/2-7,y:y+19}],C.surface);polygon(g,[{x:x+p.w/2+12,y:y+15},{x:x+p.w/2+7,y:y+11},{x:x+p.w/2+7,y:y+19}],C.surface);}
  if(p.kind==='fragile'){line(g,x+p.w*.55,y+2,x+p.w*.45,y+10,C.ink,2,.5);line(g,x+p.w*.45,y+10,x+p.w*.55,y+20,C.ink,2,.5);if(p.trigger>=0)g.fillStyle(C.gold,1).fillRect(x+4,y+24,(p.w-8)*Math.max(0,1-p.trigger/1.25),3);}
  if(p.index===s.checkpoint&&p.index>0){line(g,x+12,y,x+12,y-28,C.accentDark,2);polygon(g,[{x:x+12,y:y-28},{x:x+28,y:y-22},{x:x+12,y:y-17}],C.gold);}
 }
 for(const p of s.shells){const x=X(p.x),y=Y(p.y),alpha=Math.min(1,(7-p.age)/1.2);g.fillStyle(C.primary,.14*alpha).fillEllipse(x+15,y+9,32,17);g.lineStyle(3,C.primary,.8*alpha).strokeRoundedRect(x,y,30,17,6);line(g,x+2,y,x+8,y-3,C.primary,2,alpha);line(g,x+8,y-3,x+16,y+1,C.primary,2,alpha);line(g,x+16,y+1,x+25,y-3,C.primary,2,alpha);}
 for(const e of s.effects){const t=e.age/.45,x=X(e.x),y=Y(e.y);for(let n=0;n<7;n++){const a=n*Math.PI*2/7;g.fillStyle(e.kind==='jump'?C.gold:C.surface,1-t).fillCircle(x+Math.cos(a)*(7+t*23),y+Math.sin(a)*(4+t*11),2*(1-t));}}
 const x=X(s.x),y=Y(s.y),small=s.jumps===2,stretch=s.onGround?0:Math.min(.16,Math.abs(s.vy)/2300),w=(small?10:15)*(1+s.squash*.18-stretch),h=(small?12:17)*(1-s.squash*.2+stretch);
 g.fillStyle(C.ink,.09).fillEllipse(x,y+16,w*2,6);
 g.fillStyle(small?C.primary:C.accent,1).fillEllipse(x,y,w*2,h*2);
 if(!small){g.fillStyle(C.surface,.18).fillEllipse(x-4,y-6,w*.8,h);line(g,x-10,y+5,x-4,y+2,C.surface,2,.6);line(g,x-4,y+2,x+2,y+6,C.surface,2,.6);line(g,x+2,y+6,x+10,y+2,C.surface,2,.6);}
 for(const dx of [-5,5]){g.fillStyle(C.surface,1).fillEllipse(x+dx,y-4,7,9);g.fillStyle(C.ink,1).fillCircle(x+dx+s.facing*1.3,y-3,1.8);}
 line(g,x-2,y+3,x+2,y+3,C.ink,1.3,.7);
 for(const dx of [-7,7])g.fillStyle(C.primary,1).fillEllipse(x+dx,y+h-1,7,4);
 const final=s.platforms[s.platforms.length-1],fx=X(s.finishX),fy=Y(final.y);
 if(fx>-30&&fx<390&&fy>75&&fy<410){g.fillStyle(C.gold,.15).fillEllipse(fx,fy-25,46,58);g.fillStyle(C.accentDark,1).fillRoundedRect(fx-15,fy-49,30,49,14);g.lineStyle(3,C.gold,1).strokeRoundedRect(fx-15,fy-49,30,49,14);g.fillStyle(C.gold,1).fillCircle(fx+7,fy-21,3);}
 g.fillStyle(C.surface,.85).fillRoundedRect(10,8,340,34,12);
 g.fillStyle(C.bg,1).fillRect(0,390,360,82);
 for(const [cx,w] of [[45,70],[132,70],[291,104]]){g.fillStyle(C.ink,.12).fillRoundedRect(cx-w/2,404,w,62,12);g.fillStyle(cx===291?C.primary:C.accent,1).fillRoundedRect(cx-w/2,399,w,62,12);}
 for(let i=0;i<2;i++)g.fillStyle(i>=s.jumps?C.gold:C.ink,i>=s.jumps?1:.15).fillCircle(204+i*14,429,4);
 if(s.recovery>0)g.fillStyle(C.surface,.25).fillRect(0,85,360,305);
}
