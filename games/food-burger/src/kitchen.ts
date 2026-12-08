import * as P from 'phaser';
import {C,S,FONT,playSound,isMuted,setMuted} from '@gamewingo/game-ui';
import {loadProgress,nextLevel,recordLevel,starsFor,type Stars} from '@gamewingo/game-progress';
import {RECIPES,getRecipe,requirements} from '@gamewingo/food-truck/catalog';
import {visibleLayers} from '@gamewingo/food-truck/core';
import meta from '../../../output/food-truck-2026-11-30/sprites/manifest.json';
import {Shift,type Ticket} from './shift';
import {SLUG,TOTAL,levelDef} from './levels';
import {runtime} from './runtime';
import {strings,stationNames,assemblyHints,ladderStrings} from './i18n';

const foodFiles=import.meta.glob('../../../packages/food-truck/assets/food/{bun_bottom,bun_top,beef_patty,cheese_slice,lettuce,tomato,cucumber,tomato_sauce,mayo,fries_ready,cola_ready}.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const artFiles=import.meta.glob('../../../packages/food-truck/assets/burger/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const ids=['bun_bottom','tomato_sauce','beef_patty','cheese_slice','lettuce','tomato','bun_top','mayo','cucumber'];
const shortIndex=[0,1,2,3,4,5,6,7,8];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
type Button={box:P.GameObjects.Container;frame:P.GameObjects.Graphics;text:P.GameObjects.Text;enabled:boolean;hit:P.GameObjects.Zone};
type Card={box:P.GameObjects.Container;frame:P.GameObjects.Graphics;face:P.GameObjects.Image;title:P.GameObjects.Text;icons:P.GameObjects.Image[];marks:P.GameObjects.Text[]};
type Layer={image:P.GameObjects.Image;id:string;slot:number};
export class Kitchen extends P.Scene{
 shift!:Shift;ui!:P.GameObjects.Container;cards:Card[]=[];layers:Layer[][]=[[],[]];buttons:Button[]=[];stations:Button[]=[];
 background!:P.GameObjects.Image;windowArt!:P.GameObjects.Image;chef!:P.GameObjects.Image;title!:P.GameObjects.Text;counter!:P.GameObjects.Text;hint!:P.GameObjects.Text;dishTitle!:P.GameObjects.Text;trayTitle!:P.GameObjects.Text;
 recipeIcons:P.GameObjects.Image[]=[];recipeMarks:P.GameObjects.Text[]=[];trayIcons:P.GameObjects.Image[]=[];trayFrames:P.GameObjects.Graphics[]=[];
 panel!:P.GameObjects.Graphics;trayPanel!:P.GameObjects.Graphics;undoButton!:Button;putButton!:Button;serveButton!:Button;sideButtons:Button[]=[];
 overlay!:P.GameObjects.Container;overlayTitle!:P.GameObjects.Text;overlayButton!:Button;paused=false;started=false;ended=false;elapsed=0;h=900;phaseLog:string[]=[];
 pendingSides=new Map<Ticket,string>();
 pauseButton!:Button;introLabel!:P.GameObjects.Text;againButton!:Button;soundButton!:Button;level=1;stars:Stars=1;
 constructor(){super('Kitchen')}
 get t(){return {...strings[runtime.locale],...assemblyHints[runtime.locale],...ladderStrings[runtime.locale]}}
 get def(){return levelDef(this.level)}
 /** Один клиент стоит по центру, два — по бокам. */
 cardX(slot:number){return this.shift?.active===1?200:102+slot*196}
 get current(){return this.shift?.current}
 get busy(){return this.current?.busy??false}
 preload(){for(const [path,url] of Object.entries({...foodFiles,...artFiles}))this.load.image(path.split('/').pop()!.replace('.webp',''),url)}
 text(parent:P.GameObjects.Container,x:number,y:number,value:string,size=16,color:string=S.ink){const t=this.add.text(x,y,value,{fontFamily:FONT,fontSize:size,color,align:'center',wordWrap:{width:370}}).setOrigin(.5);parent.add(t);return t}
 paint(g:P.GameObjects.Graphics,w:number,h:number,color:number,stroke?:number){g.clear().fillStyle(color).fillRoundedRect(-w/2,-h/2,w,h,16);if(stroke!==undefined)g.lineStyle(2,stroke).strokeRoundedRect(-w/2,-h/2,w,h,16)}
 button(parent:P.GameObjects.Container,x:number,y:number,w:number,text:string,action:()=>void,always=false){
  const box=this.add.container(x,y);parent.add(box);const frame=this.add.graphics();box.add(frame);const label=this.text(box,0,0,text,14,S.white),hit=this.add.zone(0,0,w,60).setInteractive({useHandCursor:true});box.add(hit);
  const b:Button={box,frame,text:label,hit,enabled:true};this.paint(frame,w,60,C.primary);hit.on('pointerup',()=>{if(b.enabled&&(!this.paused||always))action()});this.buttons.push(b);return b;
 }
 enable(b:Button,value:boolean){b.enabled=value;b.box.setAlpha(value?1:.5)}
 sprite(parent:P.GameObjects.Container,id:string,x:number,y:number,width:number){const im=this.add.image(x,y,id);parent.add(im);this.sizeFood(im,id,width);return im}
 sizeFood(im:P.GameObjects.Image,id:string,width:number){const m=meta.sprites.find(s=>s.id===id)!;const {width:bw,height:bh}=m.bounds,scale=464/Math.max(bw,bh);im.setTexture(id).setCrop((512-bw*scale)/2,(512-bh*scale)/2,bw*scale,bh*scale).setScale(width/(bw*scale));}
 makePreviews(){
  for(const id of RECIPES.filter(r=>r.theme==='burger').map(r=>r.id)){
   const recipe=getRecipe(id),canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d')!;
   recipe.layers.forEach((ingredient,i)=>{const m=meta.sprites.find(s=>s.id===ingredient)!,bw=m.bounds.width,bh=m.bounds.height,sc=464/Math.max(bw,bh),w=recipe.assembly==='ready'?155:150*(ingredient==='tomato'?.85:1),bottom=235-(recipe.assembly==='ready'?0:i*10.6);c.drawImage(this.textures.get(ingredient).getSourceImage() as HTMLImageElement,(512-bw*sc)/2,(512-bh*sc)/2,bw*sc,bh*sc,128-w/2,bottom-w*bh/bw,w,w*bh/bw)});
   this.textures.addCanvas('dish-'+id,canvas);
  }
 }
 create(){
  this.makePreviews();this.ui=this.add.container();this.background=this.add.image(200,450,'worktop');this.ui.add(this.background);this.background.setDepth(-2);
  this.windowArt=this.add.image(200,128,'window').setDisplaySize(394,120);this.ui.add(this.windowArt);
  this.chef=this.add.image(29,31,'chef_wait').setDisplaySize(49,49);this.ui.add(this.chef);this.title=this.text(this.ui,150,24,this.t.title,23);this.counter=this.text(this.ui,170,51,this.t.calm,12,S.muted);
  this.pauseButton=this.button(this.ui,352,33,80,this.t.pause,()=>this.pause(true));
  for(let slot=0;slot<2;slot++){
   const box=this.add.container(102+slot*196,128);this.ui.add(box);const frame=this.add.graphics();box.add(frame);this.paint(frame,188,110,C.surface);
   const face=this.add.image(-65,2,slot?'max_wait':'anna_wait').setDisplaySize(52,72);box.add(face);
   const title=this.text(box,20,-36,'',13),icons:P.GameObjects.Image[]=[],marks:P.GameObjects.Text[]=[];
   for(let i=0;i<3;i++){const im=this.add.image(-13+i*46,9,'dish-burger_classic').setDisplaySize(49,49);box.add(im);icons.push(im);marks.push(this.text(box,-13+i*46,40,'',12,S.success))}
   const hit=this.add.zone(0,0,188,110).setInteractive();box.add(hit);hit.on('pointerup',()=>{if(this.paused||!this.started||this.ended)return;if(this.shift.select(slot)){this.sync();this.prompt()}});
   this.cards.push({box,frame,face,title,icons,marks});
   for(let i=0;i<8;i++){const im=this.sprite(this.ui,'bun_bottom',200,350,132);im.setVisible(false);this.layers[slot].push({image:im,id:'',slot:i})}
  }
  this.panel=this.add.graphics();this.ui.addAt(this.panel,2);this.trayPanel=this.add.graphics();this.ui.add(this.trayPanel);
  this.dishTitle=this.text(this.ui,200,207,'',17);this.hint=this.text(this.ui,200,450,this.t.add,13,S.accent);this.trayTitle=this.text(this.ui,200,540,'',12);
  for(let i=0;i<8;i++){const im=this.sprite(this.ui,'bun_bottom',0,0,27);this.recipeIcons.push(im);this.recipeMarks.push(this.text(this.ui,0,0,'',11,S.accent))}
  this.undoButton=this.button(this.ui,102,0,188,this.t.undo,()=>this.undo());this.putButton=this.button(this.ui,298,0,188,this.t.put,()=>this.put());
  const dishHit=this.add.zone(200,350,230,150).setInteractive();this.ui.add(dishHit);dishHit.on('pointerup',()=>{if(!this.paused)this.put()});dishHit.setData('board',true);
  for(let i=0;i<3;i++){const frame=this.add.graphics();this.ui.add(frame);this.trayFrames.push(frame);const im=this.add.image(85+i*115,0,'dish-burger_classic').setDisplaySize(68,68);this.ui.add(im);this.trayIcons.push(im)}
  const trayHit=this.add.zone(200,0,380,84).setInteractive();this.ui.add(trayHit);trayHit.setData('tray',true);trayHit.on('pointerup',()=>{if(!this.paused)this.serve()});
  this.serveButton=this.button(this.ui,200,0,384,this.t.serve,()=>this.serve());
  for(let i=0;i<2;i++){const id=i?'cola_ready':'fries_ready',b=this.button(this.ui,102+i*196,0,188,stationNames[runtime.locale][9+i],()=>this.take(id,102+i*196,this.h-163));this.paint(b.frame,188,60,C.accent);b.text.setX(22);this.sprite(b.box,id,-45,0,39);this.sideButtons.push(b)}
  ids.forEach((id,i)=>{const x=40+i%5*80,b=this.button(this.ui,x,0,72,'',()=>this.take(id,x,i<5?this.h-99:this.h-35));this.paint(b.frame,72,60,C.surface);this.sprite(b.box,id,0,-7,40);b.text.setText(stationNames[runtime.locale][shortIndex[i]]).setY(20).setFontSize(11).setColor(S.ink);this.stations.push(b)});
  this.overlay=this.add.container().setDepth(100);const shade=this.add.rectangle(200,500,400,2000,C.bg,.98).setInteractive();this.overlay.add(shade);this.overlayTitle=this.text(this.overlay,200,280,this.t.title,30);this.introLabel=this.text(this.overlay,200,355,this.t.intro,16);this.overlayButton=this.button(this.overlay,200,460,320,this.t.start,()=>{playSound('tap');if(this.paused)this.pause(false);else this.start(this.ended&&this.level<TOTAL?this.level+1:this.level)},true);
 this.againButton=this.button(this.overlay,200,540,320,this.t.again,()=>{playSound('tap');this.start(this.level)},true);this.paint(this.againButton.frame,320,60,C.surface,C.primary);this.againButton.text.setColor(S.ink);
 this.soundButton=this.button(this.overlay,200,540,320,'',()=>{setMuted(!isMuted());this.soundButton.text.setText(this.soundLabel());if(!isMuted())playSound('tap')},true);this.paint(this.soundButton.frame,320,60,C.surface,C.divider);this.soundButton.text.setColor(S.ink);
 this.level=nextLevel(loadProgress(SLUG),TOTAL);this.showMenu();
  this.resize();runtime.bridge.ready();
 }
 resize(){
  const next=Math.max(780,Math.min(1200,Math.round(innerHeight/innerWidth*400)));if(this.scale.height!==next)this.scale.setGameSize(400,next);this.h=next;
  this.background.setPosition(200,next/2).setDisplaySize(400,next);this.panel.setPosition(200,(200+next-416)/2);this.paint(this.panel,388,next-616,C.surface);
  this.hint.setY(next-432);this.undoButton.box.setY(next-381);this.putButton.box.setY(next-381);
  this.trayPanel.setPosition(200,next-304);this.paint(this.trayPanel,388,84,C.chipBg);this.trayTitle.setY(next-343);
  this.trayIcons.forEach((im,i)=>{im.setY(next-303);this.trayFrames[i].setPosition(im.x,next-304);this.paint(this.trayFrames[i],100,68,C.tint)});
  this.serveButton.box.setY(next-228);this.sideButtons.forEach(b=>b.box.setY(next-163));this.stations.forEach((b,i)=>b.box.setY(i<5?next-99:next-35));
  this.ui.list.forEach(o=>{if(o.getData('tray'))(o as P.GameObjects.Zone).setY(next-304);if(o.getData('board'))(o as P.GameObjects.Zone).setY((280+next-450)/2)});
  if(this.started){this.shift.tickets.forEach(t=>{if(t)this.drawLayers(t)});this.sync()}
 }
 soundLabel(){return isMuted()?this.t.soundOff:this.t.soundOn}
 /** Экран перед сменой: номер уровня и что в нём нового. */
 showMenu(){this.overlayTitle.setText(this.t.title);this.introLabel.setText(this.t.level+' '+this.level+' / '+TOTAL+'\n\n'+this.t.intro);this.overlayButton.text.setText(this.t.start);this.againButton.box.setVisible(false);this.soundButton.box.setVisible(false);this.overlay.setVisible(true)}
 start(level=this.level){this.level=Math.min(Math.max(level,1),TOTAL);const def=this.def;this.shift=new Shift(def.params.orders,def.params.active);this.againButton.box.setVisible(false);this.soundButton.box.setVisible(false);this.pendingSides.clear();this.phaseLog=[];this.started=true;this.ended=false;this.elapsed=0;this.overlay.setVisible(false);runtime.bridge.start(runtime.sessionId);this.sync();this.shift.tickets.forEach(t=>{if(t)this.arrive(t)})}
 tween(targets:object,props:Record<string,unknown>,duration:number,done?:()=>void){this.tweens.add({targets,...props,duration:reduced?1:duration,ease:'Sine.InOut',onComplete:done})}
 arrive(t:Ticket){
  const card=this.cards[t.slot];card.box.setVisible(true).setAlpha(0).setX(t.slot?350:50);card.icons.forEach(im=>im.setAlpha(0));this.phaseLog.push('arriving');
  this.tween(card.box,{x:this.cardX(t.slot),alpha:1},450,()=>{
   t.phase='ordering';this.phaseLog.push('ordering');
   t.order.products.forEach((_,i)=>{const im=card.icons[i];im.y=13;this.tweens.add({targets:im,alpha:1,y:9,duration:reduced?1:180,delay:reduced?0:i*60,ease:'Sine.Out',onComplete:()=>{if(i===t.order.products.length-1){this.shift.settle(t);this.sync();if(this.current===t)this.prompt()}}})});
  });
 }
 localize(){
  this.title.setText(this.t.title);this.pauseButton.text.setText(this.t.pause);this.undoButton.text.setText(this.t.undo);this.putButton.text.setText(this.t.put);this.serveButton.text.setText(this.t.serve);this.introLabel.setText(this.t.intro);
  this.sideButtons.forEach((b,i)=>b.text.setText(stationNames[runtime.locale][9+i]));this.stations.forEach((b,i)=>b.text.setText(stationNames[runtime.locale][i]));
  if(this.paused){this.overlayTitle.setText(this.t.pause);this.overlayButton.text.setText(this.t.resume);this.soundButton.text.setText(this.soundLabel());this.introLabel.setText(this.t.level+' '+this.level+' / '+TOTAL)}else if(this.ended)this.showResult();else if(!this.started)this.showMenu();
  if(this.started)this.sync();else this.counter.setText(this.t.calm);
 }
 /** Подсказка под доской: на первых уровнях называет следующий шаг, дальше — общая. */
 prompt(){
 const t=this.current;if(!t)return;if(t.dish.status==='ready')return this.say(this.t.ready);
 if(this.def.params.hint!=='steps')return this.say(this.t.add);
 const step=this.shift.nextStep(t),names=stationNames[runtime.locale];
 const label=!step?null:step==='put'?this.t.put:step==='serve'?this.t.serve:step==='fries_ready'?names[9]:step==='cola_ready'?names[10]:names[ids.indexOf(step)];
 this.say(label?this.t.now+' '+label:this.t.add);
 }
 say(value:string,error=false){this.hint.setText(value).setColor(error?S.danger:S.accent)}
 sync(){
  if(!this.shift)return;const t=this.current;
  this.counter.setText(this.t.level+' '+this.level+' · '+this.t.finish+': '+this.shift.completed+' / '+this.shift.orders.length);
  this.cards.forEach((card,i)=>{const ticket=this.shift.tickets[i];card.box.setVisible(!!ticket);if(!ticket)return;this.paint(card.frame,188,110,this.shift.selected===i?C.tint:C.surface,this.shift.selected===i?C.primary:C.divider);card.title.setText(this.t.order+' '+(ticket.index+1));card.face.setTexture((i?'max_':'anna_')+(ticket.phase==='thanking'?'happy':ticket.dish.added.length?'attentive':'wait'));card.icons.forEach((im,j)=>{const p=ticket.order.products[j];im.setVisible(!!p);card.marks[j].setVisible(!!p);if(p){im.setTexture('dish-'+p.recipeId);const done=ticket.tray.items.includes(p.recipeId)&&this.pendingSides.get(ticket)!==p.recipeId&&!(p.recipeId===ticket.dish.recipeId&&ticket.phase==='transferring');if(ticket.phase==='arriving')im.setAlpha(0);else if(ticket.phase!=='ordering')im.setAlpha(done?.4:1);card.marks[j].setText(done?'✓':'')}})});
  this.layers.forEach((pool,i)=>pool.forEach(layer=>layer.image.setVisible(i===this.shift.selected&&!!t&&t.dish.status!=='served'&&!!layer.id)));
  this.ui.list.forEach(o=>{const owner=o.getData('ticketIndex');if(owner!==undefined)(o as P.GameObjects.Image).setVisible(owner===t?.index)});
  if(!t){this.trayIcons.forEach(im=>im.setVisible(false));return}
  this.dishTitle.setText(t.dish.status==='served'?this.t.prepared:getRecipe(t.dish.recipeId).name[runtime.locale]);this.chef.setTexture(t.phase==='thanking'?'chef_happy':t.dish.added.length?'chef_attentive':'chef_wait');
  const need=requirements(getRecipe(t.dish.recipeId)),ingredients=Object.keys(need);
  this.recipeIcons.forEach((im,i)=>{const id=ingredients[i];im.setVisible(!!id);this.recipeMarks[i].setVisible(!!id);if(id){const x=200+(i-(ingredients.length-1)/2)*40;this.sizeFood(im,id,27);im.setPosition(x,245);this.recipeMarks[i].setPosition(x,268).setText(t.dish.added.filter(v=>v===id).length+'/'+need[id])}});
  this.trayTitle.setText(this.t.tray+' · '+this.t.order+' '+(t.index+1));
  this.trayIcons.forEach((im,i)=>{const p=t.order.products[i];im.setVisible(!!p&&t.phase!=='delivering'&&!t.order.delivered);this.trayFrames[i].setVisible(!!p);if(p)im.setTexture('dish-'+p.recipeId).setAlpha(t.tray.items.includes(p.recipeId)&&this.pendingSides.get(t)!==p.recipeId&&!(p.recipeId===t.dish.recipeId&&t.phase==='transferring')?1:.18)});
  const free=!t.busy&&!t.order.delivered;
  this.enable(this.undoButton,free&&t.dish.added.length>0&&t.dish.status!=='served');this.enable(this.putButton,free&&t.dish.status==='ready');this.enable(this.serveButton,free&&t.order.products.every(p=>t.tray.items.includes(p.recipeId)));
  const hint=this.def.params.hint,step=hint==='steps'?this.shift.nextStep(t):null,lit=(id:string)=>hint==='steps'?step===id:hint==='needed'&&!!need[id]&&t.dish.added.filter(v=>v===id).length<need[id];
 this.stations.forEach((b,i)=>{this.enable(b,free&&t.dish.status!=='served');this.paint(b.frame,72,60,C.surface,lit(ids[i])?C.primary:C.divider)});
 this.paint(this.putButton.frame,188,60,step==='put'?C.accent:C.primary);this.paint(this.serveButton.frame,384,60,step==='serve'?C.accent:C.primary);
  this.sideButtons.forEach((b,i)=>{const side=i?'burger_cola':'burger_fries';this.enable(b,free&&t.order.products.some(p=>p.recipeId===side)&&!t.tray.items.includes(side));this.paint(b.frame,188,60,C.accent,step===(i?'cola_ready':'fries_ready')?C.primary:undefined)});
 }
 placements(t:Ticket){return visibleLayers(t.dish).map((layer,i)=>{const m=meta.sprites.find(s=>s.id===layer.ingredientId)!,w=118*(layer.ingredientId==='tomato'?.85:layer.ingredientId==='cucumber'?.7:layer.ingredientId==='lettuce'?1.04:1);return{id:layer.ingredientId,x:200,y:this.h-445-i*8-w*m.bounds.height/m.bounds.width/2,width:w}})}
 drawLayers(t:Ticket,animate=false){const poses=this.placements(t);this.layers[t.slot].forEach((layer,i)=>{const p=poses[i];if(!p||t.dish.status==='served'){layer.id='';layer.image.setVisible(false);return}const changed=layer.id!==p.id;layer.id=p.id;this.sizeFood(layer.image,p.id,p.width);layer.image.setVisible(t.slot===this.shift.selected);if(animate&&!changed)this.tween(layer.image,{x:p.x,y:p.y},120);else layer.image.setPosition(p.x,p.y)})}
 fail(reason:string){playSound('wrong');this.say(reason==='base-first'?this.t.baseFirst:reason==='filling-first'?this.t.fillingFirst:reason==='enough'?this.t.limit:this.t.wrong,true)}
 take(id:string,x:number,y:number){
  const t=this.current;if(!t||this.paused)return;const r=this.shift.add(t,id);if(!r.ok){if(r.reason!=='busy')this.fail(r.reason);return}
  if(r.kind==='side')this.pendingSides.set(t,id==='fries_ready'?'burger_fries':'burger_cola');
  this.sync();const target=r.kind==='side'?{x:this.trayIcons[t.order.products.findIndex(p=>p.recipeId===(id==='fries_ready'?'burger_fries':'burger_cola'))].x,y:this.h-303,width:50}:this.placements(t).filter(p=>p.id===id).at(-1)!;
  const fly=this.sprite(this.ui,id,x,y,45);fly.setDepth(30).setName('flight').setData('ticketIndex',t.index);const finalScale=target.width/45*fly.scaleX;
  this.phaseLog.push('adding');this.tween(fly,{x:target.x,y:target.y,scaleX:finalScale,scaleY:finalScale},260,()=>{
   fly.destroy();this.pendingSides.delete(t);
   const finish=()=>{this.shift.settle(t);this.sync();if(this.current===t)this.prompt()};
   if(r.kind==='layer'){
    this.drawLayers(t,true);const index=this.placements(t).map(p=>p.id).lastIndexOf(id),contact=this.layers[t.slot][index].image,y=target.y;
    this.tweens.killTweensOf(contact);playSound('tap');contact.y=y-3;this.tween(contact,{y:y+1.5},55,()=>this.tween(contact,{y},55,finish));
   }else{playSound('tap');this.tweens.addCounter({from:0,to:1,duration:reduced?1:90,onComplete:finish})}
  });
 }
 undo(){const t=this.current;if(!t||this.paused||t.busy||!t.dish.added.length)return;const id=t.dish.added.at(-1)!,before=this.placements(t).at(-1)!;if(!this.shift.undo(t))return;this.drawLayers(t,true);this.sync();const i=ids.indexOf(id),fly=this.sprite(this.ui,id,before.x,before.y,before.width);this.tween(fly,{x:40+i%5*80,y:i<5?this.h-99:this.h-35,scaleX:fly.scaleX*.35,scaleY:fly.scaleY*.35},220,()=>{fly.destroy();this.shift.settle(t);this.sync()})}
 put(){const t=this.current;if(!t||this.paused||!this.shift.put(t))return;this.phaseLog.push('transferring');playSound('swipe');const fly=this.add.image(200,this.h-525,'dish-'+t.dish.recipeId).setDisplaySize(200,200);this.ui.add(fly);this.drawLayers(t);this.sync();const index=t.order.products.findIndex(p=>p.recipeId===t.dish.recipeId);this.tween(fly,{x:this.trayIcons[index].x,y:this.h-303,displayWidth:68,displayHeight:68},340,()=>{fly.destroy();this.shift.settle(t);this.sync();if(this.current===t){if(this.def.params.hint==='steps')this.prompt();else this.say(this.t.incomplete)}})}
 serve(){
  const t=this.current;if(!t||this.paused)return;if(!this.shift.serve(t)){this.say(this.t.incomplete,true);return}this.phaseLog.push('delivering');playSound('swipe');this.sync();
  const group=this.add.container(0,0);this.ui.add(group);const plate=this.add.graphics();group.add(plate);plate.setPosition(200,this.h-304);this.paint(plate,365,78,C.chipBg);
  t.order.products.forEach((p,i)=>{const im=this.add.image(85+i*115,this.h-303,'dish-'+p.recipeId).setDisplaySize(68,68);group.add(im)});
  const scale=.4,x=this.cardX(t.slot)-200*scale,y=128-(this.h-304)*scale;
  this.tween(group,{x,y,scale,alpha:.3},480,()=>{group.destroy();t.phase='thanking';this.phaseLog.push('thanking');playSound('ok');this.sync();if(this.current===t)this.say(this.t.thanks);const card=this.cards[t.slot];this.tween(card.face,{y:6},130,()=>this.tween(card.face,{y:2},130,()=>{t.phase='leaving';this.phaseLog.push('leaving');this.tween(card.box,{x:t.slot?440:-40,alpha:0},420,()=>{if(!this.shift.finish(t))return;this.layers[t.slot].forEach(l=>{l.id='';l.image.setVisible(false)});this.sync();const replacement=this.shift.tickets[t.slot];if(replacement)this.arrive(replacement);if(this.shift.done)this.finish()})}))});
 }
 finish(){
 if(this.ended)return;this.ended=true;runtime.bridge.gameOver(this.shift.completed,runtime.sessionId,Math.round(this.elapsed));
 // Только локальная лестница: прототип не начисляет баллы и не пишет задания дня каталога.
 this.stars=starsFor(this.def.goals,this.shift.mistakes);recordLevel(SLUG,this.level,this.stars,this.shift.completed);
 playSound('win');for(let i=0;i<this.stars;i++)this.time.delayedCall(reduced?0:250+i*180,()=>playSound('star'));
 this.showResult();
 }
 showResult(){
 const last=this.level>=TOTAL;this.overlayTitle.setText(last?this.t.ladderDone:this.t.done);
 this.introLabel.setText(this.t.level+' '+this.level+' / '+TOTAL+'\n'+'★'.repeat(this.stars)+'☆'.repeat(3-this.stars)+'\n'+this.t.mistakes+': '+this.shift.mistakes);
 this.overlayButton.text.setText(last?this.t.again:this.t.nextLevel);this.againButton.box.setVisible(!last);this.againButton.text.setText(this.t.again);this.soundButton.box.setVisible(false);this.overlay.setVisible(true);
 }
 pause(value:boolean){if(!this.started||this.ended||this.paused===value)return;this.paused=value;if(value){this.tweens.pauseAll();this.time.paused=true;this.overlayTitle.setText(this.t.pause);this.introLabel.setText(this.t.level+' '+this.level+' / '+TOTAL);this.overlayButton.text.setText(this.t.resume);this.againButton.box.setVisible(false);this.soundButton.text.setText(this.soundLabel());this.soundButton.box.setVisible(true);this.overlay.setVisible(true)}else{this.overlay.setVisible(false);this.time.paused=false;this.tweens.resumeAll()}}
 update(_time:number,delta:number){if(this.started&&!this.ended&&!this.paused)this.elapsed+=delta}
}
