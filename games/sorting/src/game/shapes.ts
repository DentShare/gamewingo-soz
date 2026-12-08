import type {Shape} from '../core/sorting';
import {COLORS} from './palette';
import {C} from './ui';
import {paintToyShape,toyMix} from '@gamewingo/kids-discovery/toys';

/** Exact matching shapes, rendered as raised toy pieces. */
export function drawFigure(g:Phaser.GameObjects.Graphics,shape:Shape,size:number,color:number,cx=0,cy=0,alpha=1){
  paintToyShape(g,shape,size,color,cx,cy,alpha);
}

/** Front-mounted label stays clear; the open rim and weave give the basket depth. */
export function drawBin(g:Phaser.GameObjects.Graphics,w:number,h:number,face:number,neutral=false){
  const body=neutral?toyMix(face,C.gold,.055):face,top=-h+16,bh=h-16;
  g.fillStyle(C.ink,.09).fillEllipse(0,4,w*.98,13);
  g.fillStyle(toyMix(body,C.ink,.20)).fillRoundedRect(-w/2,top+4,w,bh-3,15);
  g.fillStyle(body).fillRoundedRect(-w/2,top,w,bh-5,15);
  g.fillStyle(toyMix(body,C.surface,.16)).fillRoundedRect(-w/2+4,top+5,w*.30,bh-16,11);
  g.fillStyle(toyMix(body,C.ink,.10),.4).fillRoundedRect(w*.28,top+8,w*.17,bh-20,8);
  g.lineStyle(2,toyMix(body,C.ink,.22),.23);
  for(let y=top+30;y<-12;y+=14)g.lineBetween(-w/2+9,y,w/2-9,y);
  g.lineStyle(2,C.surface,.18);
  for(let x=-w/2+16;x<w/2-7;x+=16)g.lineBetween(x,top+24,x,-13);
  g.fillStyle(toyMix(body,C.ink,.22)).fillEllipse(0,-h+11,w+14,27);
  g.fillStyle(toyMix(body,C.surface,.22)).fillEllipse(0,-h+7,w+14,23);
  g.fillStyle(toyMix(body,C.ink,.48)).fillEllipse(0,-h+7,w-3,12);
  g.fillStyle(C.surface,.20).fillRoundedRect(-w/2+10,-13,w-20,5,2);
  if(neutral)g.lineStyle(1,COLORS.panelBorder,.65).strokeRoundedRect(-w/2,top,w,bh-5,15);
}
