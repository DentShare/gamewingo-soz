import type { GameObjects, Scene } from 'phaser';
import { C, motionAllowed } from '@gamewingo/game-ui';
import { WIDTH, HEIGHT, R, LAUNCH, DANGER_Y, center, type Board, type Point } from '../core/board';
export const FIELD_X=32, FIELD_Y=112;
const COLORS=[C.primary,C.accent,C.primarySoft,C.accentDark,C.ink];
export function bubble(g: GameObjects.Graphics,x:number,y:number,color:number,r=R,alpha=1) {
  g.fillStyle(COLORS[color],alpha).fillCircle(x,y,r-1);
  g.fillStyle(C.white,.3*alpha).fillCircle(x-r*.28,y-r*.3,r*.24);
  // Shapes remain distinguishable even when orange / peach or teal shades merge.
  g.lineStyle(1.6,C.white,.75*alpha);
  if(color===0)g.strokeCircle(x+3,y+3,3.4);
  if(color===1)g.strokeRect(x,y,6,6);
  if(color===2)g.strokeTriangle(x+3,y-1,x-1,y+6,x+7,y+6);
  if(color===3){g.lineBetween(x-1,y+3,x+7,y+3);g.lineBetween(x+3,y-1,x+3,y+7);}
  if(color===4){g.lineBetween(x,y,x+6,y+6);g.lineBetween(x+6,y,x,y+6);}
}
export function icon(scene:Scene,x:number,y:number) {
  const g=scene.add.graphics().setPosition(x,y);
  g.fillStyle(C.tint).fillRoundedRect(-52,-52,104,104,22);
  bubble(g,-21,-17,0,23);bubble(g,23,-17,1,23);bubble(g,0,22,2,23);
}
export function paint(g:GameObjects.Graphics,s:Board,aim:Point[],target:Point|null) {
  g.clear().fillStyle(C.surface).fillRoundedRect(-8,-4,WIDTH+16,HEIGHT,12);
  g.lineStyle(1,C.divider,.6);for(let x=12;x<WIDTH-12;x+=14)g.lineBetween(x,DANGER_Y,x+5,DANGER_Y);
  if(!s.flight&&s.settleMs<=0&&!s.ended) {
    g.fillStyle(C.muted,.65);aim.forEach((p,i)=>{if(i>0&&i%1===0)g.fillCircle(p.x,p.y,1.8);});
    if(target)g.lineStyle(2,COLORS[s.current],.4).strokeCircle(target.x,target.y,R-2);
  }
  s.cells.forEach(c=>{const p=center(c);bubble(g,p.x,p.y,c.color);});
  for(const e of s.effects) {
    const t=e.age/400,animated=motionAllowed(),y=e.y+(e.kind==='fall'&&animated?t*t*90:0);
    bubble(g,e.x,y,e.color,R*(e.kind==='pop'&&animated?1-t*.55:1),1-t);
  }
  if(s.flight)bubble(g,s.flight.x,s.flight.y,s.flight.color);
  else bubble(g,LAUNCH.x,LAUNCH.y,s.current,23);
  bubble(g,WIDTH-63,LAUNCH.y+3,s.next,17);
  g.lineStyle(2,C.divider).beginPath().arc(LAUNCH.x,LAUNCH.y-12,43,Math.PI*.32,Math.PI*.68).strokePath();
}
