import {AUTO,Game as PhaserGame,Scene,Scale,type GameObjects,type Input} from 'phaser';
import {C,S,FONT,DPR,VIEW_H,applyTheme,setupCamera,preferredLocale,installAudioUnlock,makeKidsTopBar,makeKidsPathPager,makeKidsPlayButton,makeGameHeader,makeButton,makeStarRow,setKidsMode,guardBrowserBack,getBackHandler,openPauseSheet,playSound,motionAllowed,isMuted,type PauseSheet} from '@gamewingo/game-ui';
import {loadProgress,nextLevel,isUnlocked,recordLevel} from '@gamewingo/game-progress';
import {createBridge} from '@gamewingo/game-bridge';
import {create,drop,choicesOf,targetOf,TOTAL,levelAt,type Mode,type World,type Part} from './core';
import {ensureArt,shapeArt,PALETTE,mix} from './art';
import {text,type Locale} from './texts';
import {speak,stopVoice} from './voice';
export function startDiscovery(slug:string,mode:Mode,titles:Record<Locale,string>,spriteUrls:Record<string,string>={}){
 installAudioUnlock();setKidsMode(true);
 const bridge=createBridge();let locale:Locale=preferredLocale()==='uz'?'uz':'ru',session=slug+'-local',hosted=false,hostPaused=false,game:PhaserGame,pendingTheme:unknown;
 const t=(key:string)=>key===mode?titles[locale]:text(locale,key);
 const caption=(s:Scene,x:number,y:number,value:string,size=15,color:string=S.ink)=>s.add.text(x,y,value,{fontFamily:FONT,fontSize:size,color,align:'center',wordWrap:{width:340}}).setOrigin(.5).setResolution(DPR);
 const prepare=(s:Scene)=>{applyTheme(s);setupCamera(s);s.events.once('shutdown',stopVoice)};
 const parents=(s:Scene)=>makeKidsTopBar(s,{locale,onExit:()=>{bridge.exit(session);if(!hosted)location.assign('../')}});
 const tile=(s:Scene,x:number,y:number,w:number,h:number,tint=C.surface)=>s.add.graphics().fillStyle(C.ink,.05).fillRoundedRect(x-w/2,y-h/2+5,w,h,18).fillStyle(tint).fillRoundedRect(x-w/2,y-h/2,w,h,18);
 const drawPart=(s:Scene,p:Part,alpha=1,x=p.x,y=p.y,size=p.size)=>{const g=s.add.graphics().setPosition(x,y).setAlpha(alpha);shapeArt(g,p.kind,size,PALETTE[p.colour]);return g};
 const icon=(s:Scene,x:number,y:number,kind:string,size=100,shadow=false)=>s.add.image(x,y,ensureArt(s,kind,shadow)).setDisplaySize(size,size);
 class Menu extends Scene{
  constructor(){super('Menu')}
  preload(){for(const [kind,url] of Object.entries(spriteUrls)){const key=`discovery-${kind}`;if(!this.textures.exists(key))this.load.image(key,url)}}
  create(){prepare(this);parents(this);const off=guardBrowserBack(()=>{});this.events.once('shutdown',off);
   caption(this,200,85,t(mode),25);const p=loadProgress(slug),n=nextLevel(p,TOTAL),level=levelAt(mode,n);
   tile(this,200,208,310,180,mix(C.accent,C.surface,.9));
   if(mode==='builder'){for(const part of level.parts)drawPart(this,part,1,200+(part.x-200)*.75,205+(part.y-330)*.75,part.size*.75)}
   else{icon(this,mode==='shadow'?150:110,208,level.queue[0],115);icon(this,mode==='shadow'?265:290,208,mode==='homes'?choicesOf(create(mode,n))[0]:level.queue[0],110,mode==='shadow')}
   caption(this,200,330,t(mode+'Rule'),17);caption(this,200,363,`${t('collected')}: ${p.stars.filter(s=>s>0).length} / ${TOTAL}`,13,S.accent);
   makeKidsPathPager(this,200,395,{chapters:Array.from({length:12},(_,c)=>Array.from({length:5},(_,i)=>{const k=c*5+i+1;return{n:k,stars:p.stars[k-1]||0,state:k===n?'current':p.stars[k-1]>0?'done':'future'}})),initial:Math.floor((n-1)/5),onPick:k=>{if(isUnlocked(p,k))this.play(k)}});
   makeKidsPlayButton(this,200,550,()=>this.play(n));
   makeButton(this,200,650,t('album'),()=>this.scene.start('Album'),{width:220,height:44});
  }
  play(n:number){this.registry.set('level',n);this.scene.start('Play')}
 }
 class Album extends Scene{
  constructor(){super('Album')}
  create(){prepare(this);parents(this);caption(this,200,85,t('album'),25);const off=guardBrowserBack(()=>this.scene.start('Menu'));this.events.once('shutdown',off);
   const p=loadProgress(slug);
   for(let n=1;n<=TOTAL;n++){
    const x=47+(n-1)%6*61,y=135+Math.floor((n-1)/6)*47,done=(p.stars[n-1]||0)>0;
    tile(this,x,y,48,43,done?C.surface:mix(C.accent,C.surface,.94));
    if(done){const l=levelAt(mode,n);if(mode==='builder'){for(const a of l.parts)drawPart(this,a,1,x+(a.x-200)*.20,y+(a.y-330)*.20,a.size*.20)}else icon(this,x,y,l.queue[0],40)}
    else this.add.circle(x,y,5,C.divider);
   }
   makeButton(this,200,650,t('menu'),()=>this.scene.start('Menu'),{height:44,width:220});
  }
 }
 class Play extends Scene{
  world!:World;objects:GameObjects.GameObject[]=[];source?:GameObjects.Container;sourceHome={x:200,y:570};targets:{id:string;x:number;y:number;w:number;h:number}[]=[];
  selected:Input.Pointer|null=null;sheet:PauseSheet|null=null;paused=false;started=false;finished=false;elapsed=0;hint?:GameObjects.Graphics;
  constructor(){super('Play')}
  create(){prepare(this);this.world=create(mode,this.registry.get('level')||1);this.objects=[];this.selected=null;this.sheet=null;this.paused=false;this.started=false;this.finished=false;this.elapsed=0;
   makeGameHeader(this,{title:t(mode),onBack:()=>this.pauseGame(),chips:[{id:'steps',text:`${this.world.level.n} / ${TOTAL}`,widest:`${TOTAL} / ${TOTAL}`}]});
   caption(this,200,94,t(mode+'Rule'),16,S.accent);this.hint=this.add.graphics().setDepth(8);this.paint();
   makeButton(this,85,674,t('help'),()=>{if(this.paused||this.finished)return;this.world.hint=true;this.paint()},{width:130,height:44});
   makeButton(this,265,674,t('listen'),()=>{if(this.paused||this.finished)return;if(!speak(this.instruction(),locale))this.notice(t('voiceMissing'))},{width:180,height:44});
   const off=guardBrowserBack(()=>{if(this.sheet){this.abort();this.scene.start('Menu')}else this.pauseGame()});this.events.once('shutdown',off);
   const blur=()=>this.pauseGame(),cancel=()=>this.cancelDrag();window.addEventListener('blur',blur);window.addEventListener('pointercancel',cancel);window.addEventListener('touchcancel',cancel);
   const visibility=()=>{if(document.hidden)this.pauseGame()};document.addEventListener('visibilitychange',visibility);
   this.events.once('shutdown',()=>{window.removeEventListener('blur',blur);window.removeEventListener('pointercancel',cancel);window.removeEventListener('touchcancel',cancel);document.removeEventListener('visibilitychange',visibility);this.sheet?.close();this.sheet=null});
   if(hostPaused||document.hidden)this.pauseGame();
  }
  notice(value:string){const o=caption(this,200,623,value,12,S.accent);o.setDepth(20);this.time.delayedCall(1800,()=>o.destroy())}
  instruction(){const id=this.world.level.queue[this.world.index];if(mode==='builder')return `${t(mode+'Rule')}. ${t(this.world.level.parts.find(p=>p.id===id)!.kind)}`;return `${t(id)}. ${t(mode+'Rule')}`}
  begin(){if(!this.started){this.started=true;bridge.start(session)}}
  paint(){
   this.objects.forEach(o=>o.destroy());this.objects=[];this.targets=[];this.hint?.clear();
   const w=this.world,add=(o:GameObjects.GameObject)=>{this.objects.push(o);return o};
   for(let i=0;i<w.level.queue.length;i++)add(this.add.circle(200+(i-(w.level.queue.length-1)/2)*22,119,5,i<w.index?C.accent:C.divider));
   if(mode==='builder'){
    add(tile(this,200,325,350,330,mix(C.accent,C.surface,.94)));add(tile(this,82,184,102,126));add(caption(this,82,136,t('model'),12,S.muted));
    for(const p of w.level.parts){add(drawPart(this,p,1,82+(p.x-200)*.42,191+(p.y-330)*.42,p.size*.42));add(drawPart(this,p,w.placed.includes(p.id)?1:.46));this.targets.push({id:p.id,x:p.x,y:p.y,w:Math.max(48,p.kind==='tall'?p.size*.4:p.size),h:Math.max(48,p.kind==='bar'?p.size*.4:p.size)})}
   }else{
    const ids=choicesOf(w),positions=ids.length===2?[[110,325],[290,325]]:ids.length===3?[[110,245],[290,245],[200,405]]:[[110,245],[290,245],[110,405],[290,405]];
    ids.forEach((id,i)=>{const [x,y]=positions[i];add(tile(this,x,y,150,136,mix(C.accent,C.surface,.94)));add(icon(this,x,y-7,id,105,mode==='shadow'));if(mode==='homes')add(caption(this,x,y+48,t(id),12,S.accent));this.targets.push({id,x,y,w:150,h:136})});
   }
   const correct=this.targets.find(q=>q.id===targetOf(w));
   if(w.hint&&correct)this.hint?.lineStyle(4,C.accent,1).strokeRoundedRect(correct.x-correct.w/2-4,correct.y-correct.h/2-4,correct.w+8,correct.h+8,14);
   // Targets support a tap as well as drag; no reading or precise gesture required.
   for(const q of this.targets){if(mode==='builder'&&q.id!==targetOf(w))continue;const hit=this.add.rectangle(q.x,q.y,q.w,q.h,0,0).setInteractive();hit.on('pointerup',()=>{if(!this.selected&&!this.paused&&!this.finished)this.answer(q.id)});add(hit)}
   add(tile(this,200,570,156,126));const source=this.add.container(200,562).setDepth(12);this.source=source;
   const id=w.level.queue[w.index];
   if(mode==='builder'){const p=w.level.parts.find(p=>p.id===id)!;const g=this.add.graphics();shapeArt(g,p.kind,Math.min(85,p.size),PALETTE[p.colour]);source.add(g)}else source.add(this.add.image(0,-3,ensureArt(this,id)).setDisplaySize(106,106));
   const hit=this.add.rectangle(0,0,140,110,0,0).setInteractive({draggable:true});source.add(hit);this.input.setDraggable(hit);add(source);
   add(caption(this,200,629,mode==='builder'?t(w.level.parts.find(p=>p.id===id)!.kind):t(id),14,S.accent));
   const grab=(p:Input.Pointer,o:GameObjects.GameObject)=>{if(o!==hit||this.paused||this.finished)return;this.selected=p;this.begin()};
   const move=(p:Input.Pointer,o:GameObjects.GameObject)=>{if(o!==hit||!this.selected||this.selected.id!==p.id||this.paused)return;const v=this.cameras.main.getWorldPoint(p.x,p.y);source.setPosition(v.x,v.y-15)};
   const release=(p:Input.Pointer,o:GameObjects.GameObject)=>{if(o!==hit||!this.selected||this.selected.id!==p.id)return;this.selected=null;if(this.paused){this.cancelDrag();return}const v=this.cameras.main.getWorldPoint(p.x,p.y);const candidates=this.targets.filter(q=>Math.abs(q.x-v.x)<q.w/2+8&&Math.abs(q.y-v.y)<q.h/2+8).sort((a,b)=>Math.hypot(a.x-v.x,a.y-v.y)-Math.hypot(b.x-v.x,b.y-v.y));if(candidates[0])this.answer(candidates[0].id);else this.cancelDrag()};
   this.input.on('dragstart',grab);this.input.on('drag',move);this.input.on('dragend',release);
   source.once('destroy',()=>{this.input.off('dragstart',grab);this.input.off('drag',move);this.input.off('dragend',release)});
  }
  cancelDrag(){this.selected=null;this.source?.setPosition(this.sourceHome.x,this.sourceHome.y-8)}
  answer(id:string){
   if(this.paused||this.finished)return;this.begin();const result=drop(this.world,id);
   if(result==='wrong'){playSound('tap');this.paint();this.notice(t('try'));return}
   if(result!=='correct')return;playSound('ok');
   if(motionAllowed()){for(let i=0;i<7;i++){const star=this.add.circle(200,535,3+i%3,C.gold).setDepth(30);this.tweens.add({targets:star,x:145+i*18,y:470-Math.sin(i)*25,alpha:0,duration:550,onComplete:()=>star.destroy()})}}
   if(this.world.done){this.finished=true;recordLevel(slug,this.world.level.n,3,100*this.world.placed.length);bridge.gameOver(this.world.placed.length*100,session,Math.round(this.elapsed));bridge.track('discovery_completed',{game:slug,level:this.world.level.n,answers:this.world.placed.length,mistakes:this.world.mistakes});this.registry.set('completed',this.world.level.n);this.scene.start('Result')}
   else this.paint();
  }
  abort(){if(this.started&&!this.finished){this.finished=true;bridge.gameOver(0,session,Math.round(this.elapsed));bridge.track('discovery_abandoned',{game:slug,level:this.world.level.n})}}
  pauseGame(){
   if(this.paused||this.finished)return;this.cancelDrag();stopVoice();this.paused=true;
   this.sheet=openPauseSheet(this,{locale,kind:'level',summary:t('pause'),sound:{on:t('soundOn'),off:t('soundOff')},onResume:()=>{this.sheet=null;if(hostPaused||document.hidden){this.paused=false;this.pauseGame()}else this.paused=false},onRestart:()=>{this.abort();this.scene.restart()},onExit:()=>{this.abort();this.scene.start('Menu')},onHowto:()=>{this.sheet=null;this.paused=false;this.world.hint=true;this.paint();if(hostPaused||document.hidden)this.pauseGame()}});
  }
  update(_time:number,delta:number){if(isMuted())stopVoice();if(this.started&&!this.paused&&!this.finished)this.elapsed+=Math.min(delta,100)}
 }
 class Result extends Scene{
  constructor(){super('Result')}
  create(){prepare(this);parents(this);const n=this.registry.get('completed')||1,l=levelAt(mode,n);caption(this,200,98,t('done'),29);tile(this,200,280,330,270,mix(C.accent,C.surface,.92));
   if(mode==='builder'){const group=this.add.container(0,0);for(const p of l.parts)group.add(drawPart(this,p,1,p.x,p.y-50));if(motionAllowed())this.tweens.add({targets:group,y:-5,duration:1500,yoyo:true,repeat:-1,ease:'Sine.easeInOut'})}
   else{const o=icon(this,200,260,l.queue[l.queue.length-1],180);o.setInteractive({useHandCursor:true}).on('pointerup',()=>{playSound('ok');speak(t(l.queue[l.queue.length-1]),locale)});if(motionAllowed())this.tweens.add({targets:o,y:250,duration:1300,yoyo:true,repeat:-1,ease:'Sine.easeInOut'})}
   makeStarRow(this,200,440,3,35);makeKidsPlayButton(this,200,550,()=>{this.registry.set('level',n<TOTAL?n+1:1);this.scene.start('Play')},'next');makeButton(this,200,650,t('album'),()=>this.scene.start('Album'),{width:220,height:44});
   const off=guardBrowserBack(()=>this.scene.start('Menu'));this.events.once('shutdown',off);playSound('win');
  }
 }
 const off=bridge.onApp(e=>{
  if(e.type==='INIT'){hosted=true;session=e.sessionId;locale=e.locale==='uz'?'uz':'ru';applyThemeValue(e.theme);if(game){const active=game.scene.getScenes(true)[0];if(active){if(active instanceof Play)active.abort();active.scene.start('Menu')}}}
  if(e.type==='PAUSE'){hostPaused=true;if(game?.scene.isActive('Play'))(game.scene.getScene('Play') as Play).pauseGame()}
  if(e.type==='RESUME')hostPaused=false;
 });
 function applyThemeValue(theme:unknown){pendingTheme=theme;if(game)game.registry.set('theme',theme)}
 game=new PhaserGame({type:AUTO,parent:'game-container',backgroundColor:C.bg,scale:{mode:Scale.FIT,autoCenter:Scale.CENTER_BOTH,width:400*DPR,height:VIEW_H*DPR},input:{activePointers:2,touch:{capture:false}},scene:[Menu,Play,Result,Album],callbacks:{postBoot(){bridge.ready()}}});
 const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();getBackHandler()?.()}};window.addEventListener('keydown',key);
 if(pendingTheme)game.registry.set('theme',pendingTheme);
 const silence=()=>{if(document.hidden)stopVoice()};document.addEventListener('visibilitychange',silence);game.events.once('destroy',()=>document.removeEventListener('visibilitychange',silence));
 game.events.once('destroy',()=>{off();bridge.destroy();stopVoice();window.removeEventListener('keydown',key);setKidsMode(false)});
 if(import.meta.env.DEV)(window as unknown as Record<string,unknown>)[`__${slug}`]=game;
 return game;
}
