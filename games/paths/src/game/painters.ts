import type { GameObjects } from 'phaser';
import { C } from '@gamewingo/game-ui';
import { type Board, type Cell } from '../core/board';
import { roundedPath,trimPath,ribbon,type Point,type InkAnimation } from './ink';
export const FIELD_X=24,FIELD_Y=144,WIDTH=352;
export const COLORS=[C.primary,C.accent,C.primarySoft,C.accentDark,C.ink];
export function center(s:Board,c:Cell){const cell=WIDTH/s.size;return{x:(c.x+.5)*cell,y:(c.y+.5)*cell};}
function stroke(g:GameObjects.Graphics,points:Point[],color:number,alpha:number,width:number,offset=0){
 if(points.length<2||alpha<.005)return;
 const outline=ribbon(points,width);if(!outline.length)return;
 g.fillStyle(color,alpha).beginPath().moveTo(outline[0].x+offset,outline[0].y+offset);
 for(const p of outline.slice(1))g.lineTo(p.x+offset,p.y+offset);
 g.closePath().fillPath();
}
export function paint(g:GameObjects.Graphics,s:Board,ink:InkAnimation){
 const cell=WIDTH/s.size;g.clear();
 g.fillStyle(C.ink,.035).fillRoundedRect(0,4,WIDTH,WIDTH,22);
 g.fillStyle(C.surface).fillRoundedRect(0,0,WIDTH,WIDTH,22);g.lineStyle(1,C.divider,.40);
 for(let i=1;i<s.size;i++)g.lineBetween(i*cell,8,i*cell,WIDTH-8).lineBetween(8,i*cell,WIDTH-8,i*cell);
 if(s.training)stroke(g,roundedPath(s.pairs[0].solution.map(c=>center(s,c)),cell*.22),C.primary,.13,cell*.29);
 ink.lines.forEach((line,id)=>{
  const color=COLORS[id%COLORS.length],points=trimPath(line.points,line.length),active=s.gesture?.id===id,alpha=line.alpha*(line.connected||active?1:.72),width=cell*.25;
  stroke(g,points,C.ink,alpha*.045,width+3,1);stroke(g,points,color,alpha,width);
  stroke(g,points,C.surface,alpha*.16,width*.16,-width*.18);
  if(active&&points.length>1){const tip=points[points.length-1];g.fillStyle(color,.09).fillCircle(tip.x,tip.y,width*.96);}
 });
 s.pairs.forEach(p=>{
  const color=COLORS[p.id%COLORS.length],pulse=ink.lines[p.id]?.pulse??0;
  for(const c of [p.solution[0],p.solution[p.solution.length-1]]){
   const q=center(s,c);if(pulse>0)g.fillStyle(color,pulse*.16).fillCircle(q.x,q.y,cell*(.34+(1-pulse)*.13));
   g.fillStyle(C.surface).fillCircle(q.x,q.y,cell*.34);g.fillStyle(color).fillCircle(q.x,q.y,cell*.29);
   g.lineStyle(1,C.surface,.15).strokeCircle(q.x,q.y,cell*.29-1);
  }
 });
}
