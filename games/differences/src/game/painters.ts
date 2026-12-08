import type {Scene,GameObjects} from 'phaser';
import {C,FONT,DPR,S} from '@gamewingo/game-ui';
import {WIDTH,HEIGHT,type Round} from '../core/round';
export const X=24,TOP=112,BOTTOM=352;
function rounded(ctx:CanvasRenderingContext2D,w:number,h:number,r:number){
  ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(w-r,0);ctx.quadraticCurveTo(w,0,w,r);ctx.lineTo(w,h-r);ctx.quadraticCurveTo(w,h,w-r,h);
  ctx.lineTo(r,h);ctx.quadraticCurveTo(0,h,0,h-r);ctx.lineTo(0,r);ctx.quadraticCurveTo(0,0,r,0);ctx.closePath();ctx.clip();
}
/** Shared base on both sides; only declared local alternate fragments are composited. */
export function pictures(scene:Scene,s:Round){
  const key=`pair-${s.level}-${s.training?'training':'real'}`,base=scene.textures.get(`${s.story}-base`).getSourceImage() as HTMLImageElement,
    alt=scene.textures.get(`${s.story}-alt`).getSourceImage() as HTMLImageElement;
  if(!scene.textures.exists(key+'-base')){
    for(const changed of [false,true]){
      const texture=scene.textures.createCanvas(key+(changed?'-alt':'-base'),704,448)!;const ctx=texture.getContext();
      ctx.save();rounded(ctx,704,448,24);ctx.drawImage(base,0,0,704,448);
      if(changed)for(const d of s.details){
        const x=Math.floor(d.x*704),y=Math.floor(d.y*448),w=Math.ceil(d.w*704),h=Math.ceil(d.h*448);
        ctx.drawImage(alt,x,y,w,h,x,y,w,h);
      }
      ctx.restore();texture.refresh();
    }
  }
  const images=[scene.add.image(X,TOP,key+'-base').setOrigin(0).setDisplaySize(WIDTH,HEIGHT),
    scene.add.image(X,BOTTOM,key+'-alt').setOrigin(0).setDisplaySize(WIDTH,HEIGHT)];
  scene.events.once('shutdown',()=>{images.forEach(i=>i.destroy());scene.textures.remove(key+'-base');scene.textures.remove(key+'-alt');});
  return images;
}
export function markers(g:GameObjects.Graphics,s:Round){
  g.clear();
  for(const d of s.details){
    const found=s.found.includes(d.id),hint=s.hintId===d.id;
    if(!found&&!hint)continue;
    for(const top of [TOP,BOTTOM]){
      const x=X+(d.x+d.w/2)*WIDTH,y=top+(d.y+d.h/2)*HEIGHT,w=Math.max(36,d.w*WIDTH+6),h=Math.max(32,d.h*HEIGHT+6);
      g.lineStyle(found?3:4,found?C.success:C.primary).strokeEllipse(x,y,w,h);
    }
  }
  for(let i=0;i<s.details.length;i++){
    const x=200+(i-(s.details.length-1)/2)*48,found=i<s.found.length;
    g.fillStyle(found?C.successBg:C.surface).fillCircle(x,611,16).lineStyle(2,found?C.success:C.divider).strokeCircle(x,611,16);
    if(found)g.lineStyle(2.5,C.success).beginPath().moveTo(x-7,611).lineTo(x-1,617).lineTo(x+8,603).strokePath();
  }
  if(s.miss)for(const top of [TOP,BOTTOM])g.lineStyle(2,C.primarySoft,s.missMs/550).strokeCircle(X+s.miss.x,top+s.miss.y,11);
}
export function stageDots(scene:Scene,n:number){
  const g=scene.add.graphics(),current=(n-1)%5;
  for(let i=0;i<5;i++){const x=200+(i-2)*25;g.fillStyle(i<current?C.success:i===current?C.primary:C.surface).fillCircle(x,82,6);
    if(i>current)g.lineStyle(2,C.divider).strokeCircle(x,82,6);}
}
export function bulb(scene:Scene,onTap:()=>void){
  const root=scene.add.container(200,670),g=scene.add.graphics();
  g.fillStyle(C.surface).fillCircle(0,0,25).lineStyle(1,C.divider).strokeCircle(0,0,25);
  g.lineStyle(2.5,C.primary).strokeCircle(-3,-6,8).lineBetween(-7,2,-7,7).lineBetween(1,2,1,7).lineBetween(-7,7,1,7).lineBetween(-5,11,-1,11);
  const label=scene.add.text(13,8,'',{fontFamily:FONT,fontSize:12,color:S.muted}).setOrigin(.5).setResolution(DPR);
  const hit=scene.add.circle(0,0,29,C.white,0).setInteractive({useHandCursor:true});hit.on('pointerup',onTap);root.add([g,label,hit]);
  return{root,update(n:number,enabled:boolean){label.setText(String(n));root.setAlpha(enabled?1:.4);}};
}
