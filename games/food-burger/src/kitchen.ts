import * as P from 'phaser';
import {C,S,FONT,playSound,isMuted,setMuted} from '@gamewingo/game-ui';
import {loadProgress,nextLevel,recordLevel,starsFor,type Stars} from '@gamewingo/game-progress';
import {RECIPES,getRecipe,requirements} from '@gamewingo/food-truck/catalog';
import {visibleLayers} from '@gamewingo/food-truck/core';
import meta from '../../../output/food-truck-2026-11-30/sprites/manifest.json';
import {Shift,moodOf,type Ticket} from './shift';
import {SLUG,TOTAL,PATIENCE_FROM,levelDef,patienceBudget} from './levels';
import {createAppliances,type Appliance,type Appliances} from './appliances';
import {runtime} from './runtime';
import {strings,stationNames,assemblyHints,ladderStrings,kitchenStrings} from './i18n';

const foodFiles=import.meta.glob('../../../packages/food-truck/assets/food/{bun_bottom,bun_top,beef_patty,cheese_slice,lettuce,tomato,cucumber,tomato_sauce,mayo,fries_ready,cola_ready}.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const artFiles=import.meta.glob('../../../packages/food-truck/assets/burger/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const ids=['bun_bottom','tomato_sauce','beef_patty','cheese_slice','lettuce','tomato','bun_top','mayo','cucumber'];
const shortIndex=[0,1,2,3,4,5,6,7,8];
/** Клиенты по очереди у стойки; у новых ролей лиц нетерпения/недовольства пока нет — для них тинт. */
const GUESTS=['anna','max','kid','granny','courier'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
type Button={box:P.GameObjects.Container;frame:P.GameObjects.Graphics;text:P.GameObjects.Text;enabled:boolean;hit:P.GameObjects.Zone};
type Card={box:P.GameObjects.Container;frame:P.GameObjects.Graphics;face:P.GameObjects.Image;title:P.GameObjects.Text;icons:P.GameObjects.Image[];marks:P.GameObjects.Text[];bar:P.GameObjects.Graphics;bubble:P.GameObjects.Text;faceScale:number};
type GearKey='grill'|'fryer'|'cola';
/** Оборудование на экране: основа, эффекты (кольца, решётка, масло) и по картинке на слот. */
type Gear={key:GearKey;box:P.GameObjects.Container;base:P.GameObjects.Graphics;fx:P.GameObjects.Graphics;items:P.GameObjects.Image[];ghosts:P.GameObjects.Image[];label:P.GameObjects.Text;slotX:number[];w:number;lit:boolean;puff:number};
const GEARS:Array<{key:GearKey;x:number;w:number;slotX:number[];id:string}>=[{key:'fryer',x:62,w:116,slotX:[0],id:'fries_ready'},{key:'grill',x:200,w:152,slotX:[-36,36],id:'beef_patty'},{key:'cola',x:338,w:116,slotX:[0],id:'cola_ready'}];
type Layer={image:P.GameObjects.Image;id:string;slot:number};
export class Kitchen extends P.Scene{
 shift!:Shift;ui!:P.GameObjects.Container;cards:Card[]=[];layers:Layer[][]=[[],[]];buttons:Button[]=[];stations:Button[]=[];
 background!:P.GameObjects.Image;windowArt!:P.GameObjects.Image;chef!:P.GameObjects.Image;title!:P.GameObjects.Text;counter!:P.GameObjects.Text;hint!:P.GameObjects.Text;dishTitle!:P.GameObjects.Text;trayTitle!:P.GameObjects.Text;
 recipeIcons:P.GameObjects.Image[]=[];recipeMarks:P.GameObjects.Text[]=[];trayIcons:P.GameObjects.Image[]=[];trayFrames:P.GameObjects.Graphics[]=[];
 panel!:P.GameObjects.Graphics;trayPanel!:P.GameObjects.Graphics;undoButton!:Button;putButton!:Button;serveButton!:Button;gears:Gear[]=[];kit!:Appliances;landing=new Set<string>();chefMood:'happy'|'oops'|'sad'|null=null;chefUntil=0;chefScale=1;pattyLit=false;
 overlay!:P.GameObjects.Container;overlayTitle!:P.GameObjects.Text;overlayButton!:Button;paused=false;started=false;ended=false;elapsed=0;h=900;phaseLog:string[]=[];
 pendingSides=new Map<Ticket,string>();
 pauseButton!:Button;introLabel!:P.GameObjects.Text;againButton!:Button;soundButton!:Button;level=1;stars:Stars=1;
 constructor(){super('Kitchen')}
 get t(){return {...strings[runtime.locale],...assemblyHints[runtime.locale],...ladderStrings[runtime.locale],...kitchenStrings[runtime.locale]}}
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
  this.chef=this.add.image(29,31,'chef_wait').setDisplaySize(49,49);this.chefScale=this.chef.scaleY;this.ui.add(this.chef);this.title=this.text(this.ui,150,24,this.t.title,23);this.counter=this.text(this.ui,170,51,this.t.calm,12,S.muted);
  this.pauseButton=this.button(this.ui,352,33,80,this.t.pause,()=>this.pause(true));
  for(let slot=0;slot<2;slot++){
   const box=this.add.container(102+slot*196,128);this.ui.add(box);const frame=this.add.graphics();box.add(frame);this.paint(frame,188,110,C.surface);
   const face=this.add.image(-65,2,slot?'max_wait':'anna_wait').setDisplaySize(52,72);box.add(face);
   const title=this.text(box,20,-36,'',13),icons:P.GameObjects.Image[]=[],marks:P.GameObjects.Text[]=[];
   for(let i=0;i<3;i++){const im=this.add.image(-13+i*46,9,'dish-burger_classic').setDisplaySize(49,49);box.add(im);icons.push(im);marks.push(this.text(box,-13+i*46,40,'',12,S.success))}
   const bar=this.add.graphics();box.add(bar);const bubble=this.text(box,-38,-38,'',18);
   const hit=this.add.zone(0,0,188,110).setInteractive();box.add(hit);hit.on('pointerup',()=>{if(this.paused||!this.started||this.ended)return;if(this.shift.select(slot)){this.sync();this.prompt()}});
   this.cards.push({box,frame,face,title,icons,marks,bar,bubble,faceScale:face.scaleY});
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
  this.makeGears();
  ids.forEach((id,i)=>{const x=40+i%5*80,b=this.button(this.ui,x,0,72,'',()=>id==='beef_patty'?this.toGrill(x,i<5?this.h-99:this.h-35):this.take(id,x,i<5?this.h-99:this.h-35));this.paint(b.frame,72,60,C.surface);const raw=this.sprite(b.box,id,0,-7,40);if(id==='beef_patty')raw.setTint(C.dangerBg);b.text.setText(stationNames[runtime.locale][shortIndex[i]]).setY(20).setFontSize(11).setColor(S.ink);this.stations.push(b)});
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
  this.serveButton.box.setY(next-228);this.gears.forEach(g=>g.box.setY(next-163));this.stations.forEach((b,i)=>b.box.setY(i<5?next-99:next-35));
  this.ui.list.forEach(o=>{if(o.getData('tray'))(o as P.GameObjects.Zone).setY(next-304);if(o.getData('board'))(o as P.GameObjects.Zone).setY((280+next-450)/2)});
  if(this.started){this.shift.tickets.forEach(t=>{if(t)this.drawLayers(t)});this.sync()}
 }
 soundLabel(){return isMuted()?this.t.soundOff:this.t.soundOn}
 /** Экран перед сменой: номер уровня и что в нём нового. */
 showMenu(){this.overlayTitle.setText(this.t.title);this.introLabel.setText(this.t.level+' '+this.level+' / '+TOTAL+'\n\n'+this.introText());this.overlayButton.text.setText(this.t.start);this.againButton.box.setVisible(false);this.soundButton.box.setVisible(false);this.overlay.setVisible(true)}
 start(level=this.level){this.level=Math.min(Math.max(level,1),TOTAL);const def=this.def,p=def.params;this.shift=new Shift(p.orders,p.active,p.patience?products=>patienceBudget(products,p):null);this.kit=createAppliances(p.timing);this.landing.clear();this.ui.list.filter(o=>o.name==='puff').forEach(o=>o.destroy());this.cards.forEach(c=>{c.face.clearTint();c.bubble.setText('')});this.againButton.box.setVisible(false);this.soundButton.box.setVisible(false);this.pendingSides.clear();this.phaseLog=[];this.started=true;this.ended=false;this.elapsed=0;this.overlay.setVisible(false);runtime.bridge.start(runtime.sessionId);this.sync();this.shift.tickets.forEach(t=>{if(t)this.arrive(t)})}
 tween(targets:object,props:Record<string,unknown>,duration:number,done?:()=>void){this.tweens.add({targets,...props,duration:reduced?1:duration,ease:'Sine.InOut',onComplete:done})}
 arrive(t:Ticket){
  const card=this.cards[t.slot];card.box.setVisible(true).setAlpha(0).setX(t.slot?350:50);card.icons.forEach(im=>im.setAlpha(0));this.phaseLog.push('arriving');
  this.tween(card.box,{x:this.cardX(t.slot),alpha:1},450,()=>{
   t.phase='ordering';this.phaseLog.push('ordering');
   t.order.products.forEach((_,i)=>{const im=card.icons[i];im.y=13;this.tweens.add({targets:im,alpha:1,y:9,duration:reduced?1:180,delay:reduced?0:i*60,ease:'Sine.Out',onComplete:()=>{if(i===t.order.products.length-1){this.shift.settle(t);this.sync();if(this.current===t)this.prompt()}}})});
  });
 }
 localize(){
  this.title.setText(this.t.title);this.pauseButton.text.setText(this.t.pause);this.undoButton.text.setText(this.t.undo);this.putButton.text.setText(this.t.put);this.serveButton.text.setText(this.t.serve);this.introLabel.setText(this.introText());
  this.gears.forEach(g=>g.label.setText(this.gearName(g.key)));this.stations.forEach((b,i)=>b.text.setText(stationNames[runtime.locale][i]));
  if(this.paused){this.overlayTitle.setText(this.t.pause);this.overlayButton.text.setText(this.t.resume);this.soundButton.text.setText(this.soundLabel());this.introLabel.setText(this.t.level+' '+this.level+' / '+TOTAL)}else if(this.ended)this.showResult();else if(!this.started)this.showMenu();
  if(this.started)this.sync();else this.counter.setText(this.t.calm);
 }
 /** Подсказка под доской: на первых уровнях называет следующий шаг, дальше — общая. */
 prompt(){
 const t=this.current;if(!t)return;if(t.dish.status==='ready')return this.say(this.t.ready);
 if(this.def.params.hint!=='steps')return this.say(this.t.add);
 const step=this.shift.nextStep(t),names=stationNames[runtime.locale];
 const gear=step==='beef_patty'?this.kit.grill:step==='fries_ready'?this.kit.fryer:step==='cola_ready'?this.kit.cola:null;
 if(gear){
  const slot=gear.slots.find(x=>x.state==='ready'),burnt=gear.slots.some(x=>x.state==='burnt');
  if(slot)return this.say(this.t.now+' '+(step==='beef_patty'?this.t.fromGrill:step==='fries_ready'?this.t.takeFries:this.t.takeCola));
  if(gear.busy)return this.say(step==='cola_ready'?this.t.pouring:this.t.cooking);
  if(burnt&&gear.full)return this.say(this.t.burnt,true);
  return this.say(this.t.now+' '+(step==='beef_patty'?this.t.toGrill:step==='fries_ready'?this.t.startFryer:this.t.startCola));
 }
 const label=!step?null:step==='put'?this.t.put:step==='serve'?this.t.serve:names[ids.indexOf(step)];
 this.say(label?this.t.now+' '+label:this.t.add);
 }
 say(value:string,error=false){this.hint.setText(value).setColor(error?S.danger:S.accent)}
 sync(){
  if(!this.shift)return;const t=this.current;
  this.counter.setText(this.t.level+' '+this.level+' · '+this.t.finish+': '+this.shift.completed+' / '+this.shift.orders.length);
  this.cards.forEach((card,i)=>{const ticket=this.shift.tickets[i];card.box.setVisible(!!ticket);if(!ticket)return;this.paint(card.frame,188,110,this.shift.selected===i?C.tint:C.surface,this.shift.selected===i?C.primary:C.divider);card.title.setText(this.t.order+' '+(ticket.index+1));this.drawMood(card,ticket);card.icons.forEach((im,j)=>{const p=ticket.order.products[j];im.setVisible(!!p);card.marks[j].setVisible(!!p);if(p){im.setTexture('dish-'+p.recipeId);const done=ticket.tray.items.includes(p.recipeId)&&this.pendingSides.get(ticket)!==p.recipeId&&!(p.recipeId===ticket.dish.recipeId&&ticket.phase==='transferring');if(ticket.phase==='arriving')im.setAlpha(0);else if(ticket.phase!=='ordering')im.setAlpha(done?.4:1);card.marks[j].setText(done?'✓':'')}})});
  this.layers.forEach((pool,i)=>pool.forEach(layer=>layer.image.setVisible(i===this.shift.selected&&!!t&&t.dish.status!=='served'&&!!layer.id)));
  this.ui.list.forEach(o=>{const owner=o.getData('ticketIndex');if(owner!==undefined)(o as P.GameObjects.Image).setVisible(owner===t?.index)});
  if(!t){this.trayIcons.forEach(im=>im.setVisible(false));return}
  this.dishTitle.setText(t.dish.status==='served'?this.t.prepared:getRecipe(t.dish.recipeId).name[runtime.locale]);if(!this.chefMood)this.chef.setTexture(t.phase==='thanking'?'chef_happy':t.dish.added.length?'chef_attentive':'chef_wait');
  const need=requirements(getRecipe(t.dish.recipeId)),ingredients=Object.keys(need);
  this.recipeIcons.forEach((im,i)=>{const id=ingredients[i];im.setVisible(!!id);this.recipeMarks[i].setVisible(!!id);if(id){const x=200+(i-(ingredients.length-1)/2)*40;this.sizeFood(im,id,27);im.setPosition(x,245);this.recipeMarks[i].setPosition(x,268).setText(t.dish.added.filter(v=>v===id).length+'/'+need[id])}});
  this.trayTitle.setText(this.t.tray+' · '+this.t.order+' '+(t.index+1));
  this.trayIcons.forEach((im,i)=>{const p=t.order.products[i];im.setVisible(!!p&&t.phase!=='delivering'&&!t.order.delivered);this.trayFrames[i].setVisible(!!p);if(p)im.setTexture('dish-'+p.recipeId).setAlpha(t.tray.items.includes(p.recipeId)&&this.pendingSides.get(t)!==p.recipeId&&!(p.recipeId===t.dish.recipeId&&t.phase==='transferring')?1:.18)});
  const free=!t.busy&&!t.order.delivered;
  this.enable(this.undoButton,free&&t.dish.added.length>0&&t.dish.status!=='served');this.enable(this.putButton,free&&t.dish.status==='ready');this.enable(this.serveButton,free&&t.order.products.every(p=>t.tray.items.includes(p.recipeId)));
  const hint=this.def.params.hint,step=hint==='steps'?this.shift.nextStep(t):null,lit=(id:string)=>hint==='steps'?step===id:hint==='needed'&&!!need[id]&&t.dish.added.filter(v=>v===id).length<need[id];
 this.stations.forEach((b,i)=>{this.enable(b,free&&t.dish.status!=='served');this.paint(b.frame,72,60,C.surface,lit(ids[i])?C.primary:C.divider)});
 this.paint(this.putButton.frame,188,60,step==='put'?C.accent:C.primary);this.paint(this.serveButton.frame,384,60,step==='serve'?C.accent:C.primary);
  // Оборудование доступно всегда: в аналогах котлеты и картошку готовят заранее, «впрок».
  const wants=(side:string)=>t.order.products.some(p=>p.recipeId===side)&&!t.tray.items.includes(side);
  const needPatty=t.dish.status!=='served'&&(need.beef_patty??0)>t.dish.added.filter(v=>v==='beef_patty').length,grillReady=this.kit.grill.readySlot()>=0;
  const want={grill:hint==='steps'?step==='beef_patty'&&grillReady:hint==='needed'&&needPatty&&grillReady,fryer:hint==='steps'?step==='fries_ready':hint==='needed'&&wants('burger_fries'),cola:hint==='steps'?step==='cola_ready':hint==='needed'&&wants('burger_cola')};
  this.gears.forEach(g=>g.lit=want[g.key]);
  this.pattyLit=(hint==='steps'?step==='beef_patty':hint==='needed'&&needPatty)&&!grillReady&&!this.kit.grill.busy;
  const patty=this.stations[ids.indexOf('beef_patty')];this.enable(patty,!this.kit.grill.full);this.paint(patty.frame,72,60,C.surface,this.pattyLit?C.primary:C.divider);
  this.renderGears();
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
  this.tween(group,{x,y,scale,alpha:.3},480,()=>{group.destroy();t.phase='thanking';this.phaseLog.push('thanking');playSound('ok');this.react('happy');this.sync();if(this.current===t)this.say(this.t.thanks);const card=this.cards[t.slot];this.floatHearts(t);
   // Радостный подскок: два прыжка, а не один кивок.
   this.tween(card.face,{y:-8},140,()=>this.tween(card.face,{y:2},140,()=>this.tween(card.face,{y:-4},110,()=>this.tween(card.face,{y:2},110,()=>{t.phase='leaving';this.phaseLog.push('leaving');this.depart(t,420)}))))});
 }
 finish(){
 if(this.ended)return;this.ended=true;runtime.bridge.gameOver(this.shift.completed,runtime.sessionId,Math.round(this.elapsed));
 // Только локальная лестница: прототип не начисляет баллы и не пишет задания дня каталога.
 const score=this.shift.score(this.burnt);this.stars=starsFor(this.def.goals,score);recordLevel(SLUG,this.level,this.stars,score);
 playSound('win');for(let i=0;i<this.stars;i++)this.time.delayedCall(reduced?0:250+i*180,()=>playSound('star'));
 this.showResult();
 }
 showResult(){
 const last=this.level>=TOTAL;this.overlayTitle.setText(last?this.t.ladderDone:this.t.done);
 const s=this.shift,lines=[this.t.level+' '+this.level+' / '+TOTAL,'★'.repeat(this.stars)+'☆'.repeat(3-this.stars),this.t.hearts+': '+s.hearts+' / '+3*s.orders.length,this.t.mistakes+': '+s.mistakes];
 if(this.burnt)lines.push(this.t.burntCount+': '+this.burnt);if(s.lost)lines.push(this.t.lostCount+': '+s.lost);
 this.introLabel.setText(lines.join('\n'));
 this.overlayButton.text.setText(last?this.t.again:this.t.nextLevel);this.againButton.box.setVisible(!last);this.againButton.text.setText(this.t.again);this.soundButton.box.setVisible(false);this.overlay.setVisible(true);
 }
 pause(value:boolean){if(!this.started||this.ended||this.paused===value)return;this.paused=value;if(value){this.tweens.pauseAll();this.time.paused=true;this.overlayTitle.setText(this.t.pause);this.introLabel.setText(this.t.level+' '+this.level+' / '+TOTAL);this.overlayButton.text.setText(this.t.resume);this.againButton.box.setVisible(false);this.soundButton.text.setText(this.soundLabel());this.soundButton.box.setVisible(true);this.overlay.setVisible(true)}else{this.overlay.setVisible(false);this.time.paused=false;this.tweens.resumeAll()}}
 update(time:number,delta:number){
 if(!this.started||this.ended||this.paused)return;this.elapsed+=delta;
 const dt=Math.min(delta,100);// вкладка в фоне не должна мгновенно сжечь всё на гриле
 for(const g of this.gears)for(const e of this.kit[g.key].tick(dt))this.gearEvent(g,e.to);
 for(const t of this.shift.tick(dt))this.lose(t);
 this.animate(time);this.renderGears(time);
 this.cards.forEach((card,i)=>{const t=this.shift.tickets[i];if(t&&Number.isFinite(t.patienceMax))this.drawMood(card,t)});
 }
 get burnt(){return this.kit?this.kit.grill.burnt+this.kit.fryer.burnt:0}
 introText(){return this.level<PATIENCE_FROM?this.t.introGrill:this.t.introPatience}
 gearName(key:GearKey){return key==='grill'?this.t.grill:key==='fryer'?this.t.fryer:this.t.colaMachine}
 makeGears(){
  for(const spec of GEARS){
   const box=this.add.container(spec.x,0);this.ui.add(box);const base=this.add.graphics(),fx=this.add.graphics();box.add([base,fx]);
   const items:P.GameObjects.Image[]=[],ghosts:P.GameObjects.Image[]=[];
   spec.slotX.forEach((sx,i)=>{
    const ghost=this.sprite(box,spec.id,sx,-6,spec.key==='grill'?40:34);ghost.setAlpha(.22).setVisible(spec.key!=='grill');ghosts.push(ghost);
    const im=this.sprite(box,spec.id,sx,-6,spec.key==='grill'?40:34);im.setVisible(false).setData('base',im.scaleX);items.push(im);
    const hit=this.add.zone(sx,0,spec.w/spec.slotX.length,60).setInteractive({useHandCursor:true});box.add(hit);hit.on('pointerup',()=>this.gearTap(spec.key,i));
   });
   const label=this.text(box,0,21,this.gearName(spec.key),10,spec.key==='grill'?S.white:S.ink);
   this.gears.push({key:spec.key,box,base,fx,items,ghosts,label,slotX:spec.slotX,w:spec.w,lit:false,puff:0});
  }
 }
 /** Перерисовка оборудования: решётка гриля, масло фритюра, кольца готовности и цвет котлет. */
 renderGears(time=this.time.now){
  if(!this.kit)return;
  for(const g of this.gears){
   const a=this.kit[g.key],w=g.w,base=g.base,fx=g.fx;
   base.clear().fillStyle(g.key==='grill'?C.ink:C.slot).fillRoundedRect(-w/2,-30,w,60,14).lineStyle(g.lit?3:2,g.lit?C.primary:C.divider).strokeRoundedRect(-w/2,-30,w,60,14);
   if(g.key==='grill'){base.lineStyle(2,C.muted,.55);for(let x=-w/2+14;x<w/2-8;x+=12)base.lineBetween(x,-22,x,10)}
   if(g.key==='fryer'){base.fillStyle(C.goldSoft).fillRoundedRect(-w/2+10,-22,w-20,34,10)}
   fx.clear();
   a.slots.forEach((slot,i)=>{
    const im=g.items[i],sx=g.slotX[i],landing=this.landing.has(g.key+i),p=a.progress(i);
    if(g.key==='cola'){
     // Стакан наполняется снизу вверх: обрезаем спрайт по доле налитого.
     const fill=slot.state==='cooking'?p:slot.state==='empty'?0:1;im.setVisible(fill>0);if(fill>0)this.cropFill(im,'cola_ready',34,fill);
     if(slot.state==='cooking'&&!reduced){fx.lineStyle(3,C.ink,.55).lineBetween(sx+2,-30,sx+2,-6+17*(1-fill))}
    }else{
     im.setVisible(slot.state!=='empty'&&!landing);g.ghosts[i].setVisible(g.key==='fryer'&&slot.state==='empty');
     if(slot.state==='cooking')im.setTint(p<.5?C.dangerBg:C.white);else if(slot.state==='burnt')im.setTint(C.muted);else im.clearTint();
     const sizzle=slot.state==='cooking'&&!reduced?Math.sin(time/45+i)*.6:0;im.setX(sx+sizzle);
    }
    if(slot.state==='ready'){const pulse=reduced?1:1+Math.sin(time/140)*.04;im.setScale(im.getData('base')*pulse)}else if(im.getData('base'))im.setScale(im.getData('base'));
    const r=g.key==='grill'?22:19,cy=-7;
    if(slot.state==='cooking'){fx.lineStyle(4,C.white,.35).strokeCircle(sx,cy,r);fx.lineStyle(4,C.accent).beginPath().arc(sx,cy,r,-Math.PI/2,-Math.PI/2+Math.PI*2*p).strokePath()}
    if(slot.state==='ready'){
     const burning=Number.isFinite(a.spec.burnMs),warn=burning&&p>.6,blink=warn&&!reduced&&Math.sin(time/90)>0;
     fx.lineStyle(4,blink?C.danger:C.success).strokeCircle(sx,cy,r);
     if(burning)fx.lineStyle(4,C.danger).beginPath().arc(sx,cy,r,-Math.PI/2,-Math.PI/2+Math.PI*2*p).strokePath();
    }
    if(slot.state==='burnt'){fx.lineStyle(3,C.danger).lineBetween(sx-8,cy-8,sx+8,cy+8).lineBetween(sx+8,cy-8,sx-8,cy+8)}
   });
  }
 }
 cropFill(im:P.GameObjects.Image,id:string,width:number,fill:number){this.sizeFood(im,id,width);if(fill>=1)return;const m=meta.sprites.find(v=>v.id===id)!,sc=464/Math.max(m.bounds.width,m.bounds.height),w=m.bounds.width*sc,h=m.bounds.height*sc,y=(512-h)/2;im.setCrop((512-w)/2,y+h*(1-fill),w,h*fill)}
 /** Дымок над грилем, пузырьки во фритюре, чад над сгоревшим. Только декор — при reduced motion выключено. */
 puff(g:Gear,x:number,y:number,color:number,size:number){
  if(reduced)return;const c=this.add.circle(g.box.x+x+(Math.random()-.5)*14,g.box.y+y,size,color,.75).setName('puff').setDepth(20);this.ui.add(c);
  this.tweens.add({targets:c,y:c.y-22-Math.random()*10,alpha:0,scale:1.8,duration:700,ease:'Sine.Out',onComplete:()=>c.destroy()});
 }
 animate(time:number){
  for(const g of this.gears){
   const a=this.kit[g.key];g.puff+=1;if(g.puff%9)continue;
   a.slots.forEach((slot,i)=>{const sx=g.slotX[i];
    if(slot.state==='cooking'&&g.key==='grill')this.puff(g,sx,-16,C.white,3);
    if(slot.state==='cooking'&&g.key==='fryer')this.puff(g,sx,-4,C.gold,2);
    if(slot.state==='burnt')this.puff(g,sx,-16,C.muted,5);
   });
  }
  if(this.chefMood&&time>this.chefUntil){this.chefMood=null;this.sync()}
  if(reduced)return;
  // Живые клиенты: дыхание, шаг при ходьбе, переминание от нетерпения, дрожь от злости.
  this.cards.forEach((card,i)=>{
   const t=this.shift.tickets[i];if(!t)return;const f=card.face,b=card.faceScale,mood=moodOf(t),breath=Math.sin(time/420+i*1.7);
   f.setScale(b*(1-breath*.008),b*(1+breath*.018));
   if(t.phase==='thanking')return;
   const walk=t.phase==='arriving'||t.phase==='leaving';
   f.y=2-(walk?Math.abs(Math.sin(time/85))*5:mood==='impatient'?Math.abs(Math.sin(time/110))*2:0);
   f.x=-65+(mood==='angry'&&!walk?Math.sin(time/28)*1.8:0);
  });
  const breath=Math.sin(time/500);this.chef.setScale(this.chefScale*(1-breath*.008),this.chefScale*(1+breath*.016));
 }
 /** Лицо, пузырь эмоции и полоска терпения клиента. */
 drawMood(card:Card,t:Ticket){
  const calm=!Number.isFinite(t.patienceMax),mood=moodOf(t),who=GUESTS[t.index%GUESTS.length]+'_',lost=t.lost;
  let face=who+(t.phase==='thanking'?'happy':lost||mood==='angry'?'angry':mood==='impatient'?'impatient':t.dish.added.length?'attentive':mood==='happy'&&!calm?'happy':'wait');
  const missing=!this.textures.exists(face);if(missing)face=who+'wait';
  if(missing&&(lost||mood==='angry'))card.face.setTint(C.dangerBg);else card.face.clearTint();if(card.face.texture.key!==face)card.face.setTexture(face);
  card.bubble.setText(t.phase==='thanking'?'❤':lost||mood==='angry'?'💢':missing&&mood==='impatient'?'💦':'');
  card.bar.clear();if(calm||t.order.delivered||lost)return;
  const r=t.patience/t.patienceMax,color=mood==='happy'?C.success:mood==='calm'?C.gold:C.danger;
  card.bar.fillStyle(C.slot).fillRoundedRect(-85,46,170,6,3).fillStyle(color).fillRoundedRect(-85,46,Math.max(6,170*r),6,3);
 }
 floatHearts(t:Ticket){
  const card=this.cards[t.slot];
  for(let i=0;i<t.hearts;i++){const h=this.add.text(card.box.x-65+(i-(t.hearts-1)/2)*16,card.box.y-30,'❤',{fontFamily:FONT,fontSize:16,color:S.danger}).setOrigin(.5).setDepth(40);this.ui.add(h);this.tweens.add({targets:h,y:h.y-34-i*6,alpha:0,duration:reduced?1:900,delay:reduced?0:i*110,ease:'Sine.Out',onComplete:()=>h.destroy()})}
 }
 /** Реакция повара: радость — короткий подскок, промах — качает головой. */
 react(kind:'happy'|'bad'|'sad'){
  // Лица: радость — chef_happy, промах и пригорание — «ой!» (chef_oops), ушедший клиент — вздох (chef_sad).
  this.chefMood=kind==='bad'?'oops':kind;this.chefUntil=this.time.now+(kind==='sad'?1400:800);this.chef.setTexture('chef_'+this.chefMood);
  if(reduced)return;this.tweens.killTweensOf(this.chef);this.chef.setPosition(29,31);
  if(kind==='happy')this.tween(this.chef,{y:24},120,()=>this.tween(this.chef,{y:31},120));
  else if(kind==='sad')this.tween(this.chef,{y:35},260,()=>this.tween(this.chef,{y:31},360));
  else this.tweens.add({targets:this.chef,x:{from:25,to:33},duration:70,yoyo:true,repeat:2,onComplete:()=>this.chef.setX(29)});
 }
 gearEvent(g:Gear,to:string){
  if(to==='ready'){playSound('ok');const im=g.items.find((_,i)=>this.kit[g.key].slots[i].state==='ready');if(im&&!reduced)this.tween(im,{angle:8},80,()=>this.tween(im,{angle:0},80))}
  if(to==='burnt'){playSound('wrong');this.react('bad');this.say(this.t.burnt,true)}
  const t=this.current;if(t&&!t.busy&&to==='ready')this.prompt();this.sync();
 }
 /** Сырая котлета со станции летит на свободное место гриля. */
 toGrill(x:number,y:number){
  if(this.paused||!this.started||this.ended)return;const g=this.gears.find(v=>v.key==='grill')!,i=this.kit.grill.load();
  if(i<0){playSound('wrong');this.say(this.t.grillFull,true);return}
  playSound('tap');this.landing.add('grill'+i);const fly=this.sprite(this.ui,'beef_patty',x,y,40);fly.setTint(C.dangerBg).setDepth(30);
  this.tween(fly,{x:g.box.x+g.slotX[i],y:g.box.y-6},220,()=>{fly.destroy();this.landing.delete('grill'+i);this.puff(g,g.slotX[i],-16,C.white,4);this.puff(g,g.slotX[i],-16,C.white,3);this.sync();const t=this.current;if(t&&!t.busy)this.prompt()});
  this.sync();
 }
 gearTap(key:GearKey,i:number){
  if(this.paused||!this.started||this.ended||this.landing.has(key+i))return;const a=this.kit[key],slot=a.slots[i],g=this.gears.find(v=>v.key===key)!;
  if(slot.state==='burnt'){a.discard(i);playSound('swipe');this.puff(g,g.slotX[i],-16,C.muted,6);this.sync();const t=this.current;if(t&&!t.busy)this.prompt();return}
  if(slot.state==='cooking'){this.say(key==='cola'?this.t.pouring:this.t.cooking);return}
  if(slot.state==='empty'){if(key==='grill')return this.toGrill(40+ids.indexOf('beef_patty')%5*80,this.h-99);a.load();playSound('tap');this.sync();const t=this.current;if(t&&!t.busy)this.prompt();return}
  this.useOutput(g,a,i);
 }
 /** Готовое с оборудования: берём, только если текущий заказ это примет (иначе ошибка, а еда остаётся). */
 useOutput(g:Gear,a:Appliance,i:number){
  const t=this.current;if(!t)return;const id=a.spec.output,f=this.shift.check(t,id);
  if(f){if(f!=='busy'){this.shift.miss(f);this.fail(f);this.react('bad')}return}
  a.take(i);this.take(id,g.box.x+g.slotX[i],g.box.y-6);
 }
 /** Клиент не дождался: сердится, уходит быстрым шагом; место у стойки занимает следующий. */
 lose(t:Ticket){
  playSound('lose');this.react('sad');const card=this.cards[t.slot];this.drawMood(card,t);
  if(this.current===t){const other=this.shift.tickets.findIndex(x=>x&&x!==t&&!x.lost&&!x.order.delivered);if(other>=0)this.shift.select(other)}
  this.say(this.t.lost,true);this.sync();
  if(reduced)return this.depart(t,1);
  this.tweens.add({targets:card.box,angle:{from:-3,to:3},duration:60,yoyo:true,repeat:3,onComplete:()=>{card.box.setAngle(0);this.depart(t,300)}});
 }
 depart(t:Ticket,duration:number){
  const card=this.cards[t.slot];
  this.tween(card.box,{x:t.slot?440:-40,alpha:0},duration,()=>{if(!this.shift.finish(t))return;card.face.clearTint();card.bubble.setText('');card.bar.clear();this.layers[t.slot].forEach(l=>{l.id='';l.image.setVisible(false)});this.sync();const replacement=this.shift.tickets[t.slot];if(replacement)this.arrive(replacement);if(this.shift.done)this.finish();else{const cur=this.current;if(cur&&!cur.busy)this.prompt()}});
 }
}
