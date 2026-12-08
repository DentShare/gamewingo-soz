import type { GameObjects } from 'phaser';
import { C, circle, line, mix } from '@gamewingo/game-pilot/art';
import { aimPreview, type World } from './world';

export function draw(g:GameObjects.Graphics,s:World){
    const chapter=Math.floor((s.level-1)/5),turf=mix(C.success,chapter===0?C.accent:chapter===1?C.gold:C.ink,chapter===2?.28:.12);
    g.fillStyle(mix(C.accentDark,C.ink,.45),1).fillRoundedRect(0,0,360,472,18);
    g.fillStyle(C.surface,1).fillRoundedRect(4,2,352,30,12);
    g.fillStyle(turf,1).fillRoundedRect(12,42,336,386,6);
    for(let y=42;y<428;y+=48)g.fillStyle(C.surface,.055).fillRect(12,y,336,24);
    for(const y of [42,428]){
        const netY=y===42?31:428,depth=y===42?11:18,bend=s.phase==='goal'&&((s.goalTeam===0&&y===42)||(s.goalTeam===1&&y===428))?Math.sin(s.shotTime*24)*Math.exp(-s.shotTime*4)*3:0;
        g.fillStyle(C.ink,.3).fillRect(130,netY,100,depth);
        for(let x=130;x<=230;x+=10)line(g,x,netY,x+bend,netY+depth,C.surface,1,.25);
        for(let yy=netY;yy<=netY+depth;yy+=5)line(g,130,yy,230,yy+bend,C.surface,1,.25);
        line(g,130,y,230,y,C.surface,3);
    }
    g.lineStyle(2,C.surface,.65).strokeRect(14,43,332,384).strokeCircle(180,235,43).strokeRect(100,43,160,64).strokeRect(100,363,160,64);
    line(g,14,235,346,235,C.surface,2,.6);g.fillStyle(C.surface,.7).fillCircle(180,235,3);
    for(const e of s.trail)g.fillStyle(C.surface,(1-e.age/.23)*.25).fillCircle(e.x,e.y,6*(1-e.age/.23));
    const preview=aimPreview(s);
    if(preview&&s.aim){const b=s.bodies[s.aim.id],color=preview.power<.5?C.accent:preview.power<.85?C.gold:C.primary;
        const pull=preview.power*65;
        line(g,b.x,b.y,b.x-preview.nx*pull,b.y-preview.ny*pull,color,7,.3);
        g.lineStyle(2,color,.9).strokeCircle(b.x-preview.nx*pull,b.y-preview.ny*pull,6);
        for(let d=24;d<preview.length;d+=12)g.fillStyle(C.surface,.8).fillCircle(b.x+preview.nx*d,b.y+preview.ny*d,2.2);
        const arrow=Math.min(preview.length,42+preview.power*52),ax=b.x+preview.nx*arrow,ay=b.y+preview.ny*arrow;
        line(g,b.x+preview.nx*22,b.y+preview.ny*22,ax,ay,color,4,.95);
        line(g,ax,ay,ax-preview.nx*10-preview.ny*6,ay-preview.ny*10+preview.nx*6,color,3);
        line(g,ax,ay,ax-preview.nx*10+preview.ny*6,ay-preview.ny*10-preview.nx*6,color,3);
        g.lineStyle(2,C.surface,.85).strokeCircle(preview.x,preview.y,17);
        if(preview.hit===0){const ball=s.bodies[0],dx=ball.x-preview.x,dy=ball.y-preview.y,d=Math.hypot(dx,dy)||1;line(g,ball.x,ball.y,ball.x+dx/d*44,ball.y+dy/d*44,C.gold,3,.85);}
        g.fillStyle(C.ink,.2).fillRoundedRect(252,24,92,5,2);g.fillStyle(color,1).fillRoundedRect(252,24,92*preview.power,5,2);
        const meterY=Math.max(65,b.y-40),meterX=Math.max(52,Math.min(308,b.x+(b.x<180?72:-72)));g.fillStyle(C.ink,.75).fillRoundedRect(meterX-42,meterY-5,84,10,5);
        for(let i=0;i<10;i++)g.fillStyle(i<Math.ceil(preview.power*10)?color:C.surface,i<Math.ceil(preview.power*10)?1:.18).fillRoundedRect(meterX-38+i*7.7,meterY-2.5,5.5,5,1.5);
    }
    for(let i=0;i<s.bodies.length;i++){
        const b=s.bodies[i],color=b.team===0?C.accent:b.team===1?C.primary:C.surface;
        if(b.team===s.turn&&s.phase==='player')g.lineStyle(s.aim?.id===i?3:1.5,C.surface,s.aim?.id===i?.95:.35).strokeCircle(b.x,b.y,b.r+5);
        g.fillStyle(C.ink,.2).fillEllipse(b.x+2,b.y+7,b.r*2+3,b.r*1.6);
        circle(g,b.x,b.y+2,b.r,mix(color,C.ink,.35));circle(g,b.x,b.y-1,b.r,color);
        if(b.team===2){for(let n=0;n<3;n++){const a=b.spin+n*Math.PI*2/3;g.fillStyle(C.ink,.85).fillCircle(b.x+Math.cos(a)*4.8,b.y-1+Math.sin(a)*4.8,2.2);}g.fillStyle(C.ink,1).fillCircle(b.x,b.y-1,2.3);}
        else {g.lineStyle(1.5,C.surface,.8).strokeCircle(b.x,b.y-1,b.r-4);g.fillStyle(C.surface,.9).fillRoundedRect(b.x-5,b.y-8,10,12,3);g.fillStyle(color,1).fillCircle(b.x,b.y-3,2);}
    }
    for(const e of s.effects){const t=e.age/.45;g.lineStyle(2,C.gold,(1-t)*.8).strokeCircle(e.x,e.y,5+t*23*e.strength);for(let n=0;n<6;n++){const a=n*Math.PI/3;g.fillStyle(C.surface,1-t).fillCircle(e.x+Math.cos(a)*t*30,e.y+Math.sin(a)*t*30,2*(1-t));}}
    if(s.phase==='goal'){
        g.fillStyle(C.ink,.7).fillRoundedRect(55,202,250,57,16);
        for(let i=0;i<28;i++){const t=s.shotTime,x=25+(i*71)%310,y=110+t*(90+(i%5)*22)+(i%7)*16;g.fillStyle(i%2?C.gold:C.surface,Math.max(0,1-t*.65)).fillRect(x+Math.sin(t*5+i)*12,y,4,7);}
    }
}
