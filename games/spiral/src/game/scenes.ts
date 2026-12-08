import {Scene,type GameObjects,type Input} from 'phaser';
import {S,FONT,DPR,setupCamera,applyTheme,makeButton,createGameHeader,makeLevelGrid,makeStarRow,openPauseSheet,guardBrowserBack,runFirstMoveTutorial,showRuleOnce,playSound,motionAllowed,type FirstMoveTutorial} from '@gamewingo/game-ui';
import {loadProgress,nextLevel,isUnlocked,totalStars,clearedCount} from '@gamewingo/game-progress';
import {createWorld,advance,rotate,MAX_MS,type World} from '../core/world';import {LEVELS} from '../core/levels';import {recordPilotLevel} from '../core/progress';import {t,type Locale} from '../i18n';import type {Session} from '../bridge/session';import {FIELD,paint,icon} from './painters';
import {TowerVisual} from './visual';
const loc=(s:Scene):Locale=>s.registry.get('locale')??'ru';
function prepare(s:Scene){setupCamera(s);applyTheme(s);}
function text(s:Scene,x:number,y:number,v:string,size=15,color=S.ink){return s.add.text(x,y,v,{fontFamily:FONT,fontSize:size,color,align:'center',wordWrap:{width:344}}).setOrigin(.5).setResolution(DPR);}
function back(s:Scene,fn:()=>void){const off=guardBrowserBack(fn);s.events.once('shutdown',off);}
export class Boot extends Scene{
 constructor(){super('Boot');}
 create(){prepare(this);const session:Session=this.registry.get('session');let proceeded=false;const go=()=>{if(proceeded)return;proceeded=true;this.registry.set('locale',session.locale);this.scene.start('MainMenu');};const off=session.bridge.onApp(e=>{if(e.type==='INIT'){session.applyInit(e);this.registry.set('locale',session.locale);this.registry.set('theme',e.theme??null);go();}});this.game.events.once('destroy',off);session.bridge.ready();this.time.delayedCall(400,go);}
}
export class MainMenu extends Scene{
 constructor(){super('MainMenu');}
 create(){prepare(this);const l=loc(this),p=loadProgress('spiral'),n=nextLevel(p,15),exit=()=>{const session:Session=this.registry.get('session');session.exit();if(!session.hosted)window.location.assign('../');};
  createGameHeader(this,{title:t(l,'app.title'),onBack:exit,chips:[]});back(this,exit);text(this,200,78,t(l,'prototype'),11,S.muted);icon(this.add.graphics(),n);text(this,200,247,t(l,'menu.subtitle'),25);text(this,200,290,t(l,'menu.description'),14,S.muted);text(this,200,333,t(l,'menu.progress',{n:clearedCount(p),stars:totalStars(p)}),13,S.accent);text(this,200,360,t(l,'menu.levels'),12,S.muted);
  const pick=(level:number)=>{if(!isUnlocked(p,level))return;this.registry.set('level',level);this.scene.start('Game');};makeLevelGrid(this,200,382,LEVELS.map(d=>({n:d.n,stars:p.stars[d.n-1]??0,unlocked:isUnlocked(p,d.n),current:d.n===n})),pick,{lockedStyle:'number'});makeButton(this,200,638,t(l,'menu.play'),()=>pick(n),{primary:true,height:48});
 }
}
export class Game extends Scene{
 world!:World;private locale:Locale='ru';private paused=false;private hostPaused=false;private resultSent=false;private gesture:number|null=null;private lastX=0;private visual=new TowerVisual();private finishMs=0;
 private tutorial:FirstMoveTutorial|null=null;private sheet:ReturnType<typeof openPauseSheet>|null=null;private pausedTweens:Phaser.Tweens.Tween[]=[];private header!:ReturnType<typeof createGameHeader>;private field!:GameObjects.Graphics;private rule!:GameObjects.Text;private status!:GameObjects.Text;private hint!:GameObjects.Text;private signature='';
 constructor(){super('Game');}
 create(data:{tutorial?:boolean}={}){
  prepare(this);this.sys.settings.data={};this.locale=loc(this);this.paused=false;this.resultSent=false;this.gesture=null;this.visual=new TowerVisual();this.finishMs=0;this.tutorial=null;this.sheet=null;this.pausedTweens=[];this.signature='';
  this.world=createWorld(this.registry.get('level')??1,undefined,!!data.tutorial||!this.registry.get('spiralTaught'));const session:Session=this.registry.get('session');session.beginRound();this.hostPaused=session.paused;
  this.header=createGameHeader(this,{title:t(this.locale,'game.level',{n:this.world.level}),onBack:()=>this.pause(),chips:['0 / 6','3:00']});this.rule=text(this,200,83,t(this.locale,this.world.training?'tutorial.note':'game.rule'),12,S.muted);text(this,200,111,t(this.locale,'game.gold'),11,S.accent);this.field=this.add.graphics();this.status=text(this,200,645,'',13,S.accent);this.hint=text(this,200,685,t(this.locale,'game.hint'),12,S.muted);
  const point=(p:Input.Pointer)=>this.cameras.main.getWorldPoint(p.x,p.y),inside=(p:{x:number;y:number})=>p.x>=FIELD.x&&p.x<=FIELD.x+FIELD.w&&p.y>=FIELD.y&&p.y<=FIELD.y+FIELD.h;
  const down=(p:Input.Pointer)=>{const q=point(p);if(this.paused||this.resultSent||this.gesture!==null||!inside(q)||this.world.ended)return;this.gesture=p.id;this.lastX=q.x;};
  const move=(p:Input.Pointer)=>{if(this.gesture!==p.id||this.paused)return;const q=point(p);rotate(this.world,(q.x-this.lastX)*.014);this.lastX=q.x;};
  const up=(p:Input.Pointer)=>{if(this.gesture!==p.id)return;move(p);this.gesture=null;};this.input.on('pointerdown',down);this.input.on('pointermove',move);this.input.on('pointerup',up);
  const off=session.bridge.onApp(e=>{if(e.type==='PAUSE'){this.hostPaused=true;this.pause();}if(e.type==='RESUME')this.hostPaused=false;});const visibility=()=>{if(document.hidden)this.pause();},blur=()=>this.pause(),cancel=()=>this.clearInput();document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',blur);window.addEventListener('pointercancel',cancel);window.addEventListener('touchcancel',cancel);back(this,()=>{if(this.paused){this.sheet?.close();this.scene.start('MainMenu');}else this.pause();});
  this.events.once('shutdown',()=>{off();this.sheet?.close();this.clearInput();this.input.off('pointerdown',down);this.input.off('pointermove',move);this.input.off('pointerup',up);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',blur);window.removeEventListener('pointercancel',cancel);window.removeEventListener('touchcancel',cancel);});
  if(this.world.training){this.header.setMetricsVisible(false);this.tutorial=runFirstMoveTutorial(this,{locale:this.locale,text:t(this.locale,'tutorial.firstMove'),veilAlpha:.23,targets:()=>[{x:FIELD.x,y:FIELD.y,w:FIELD.w,h:FIELD.h}],onDone:()=>{if(!this.world.training)return;this.registry.set('spiralTaught',true);this.world=createWorld(this.world.level,this.world.seed);this.visual=new TowerVisual();this.finishMs=0;this.clearInput();this.header.setMetricsVisible(true);this.rule.setText(t(this.locale,'game.rule'));session.start();this.paint();}});}else{session.start();if(this.world.level>=6)showRuleOnce(this,'spiral:danger',t(this.locale,'game.hazard'),{y:639});}
  this.paint();if(session.paused||document.hidden)this.pause();
 }
 private clearInput(){this.gesture=null;if(this.world){this.world.targetRotation=this.world.rotation;this.world.rotationVelocity=0;}}
 private pause(){if(this.paused||this.resultSent)return;this.clearInput();this.paused=true;this.world.paused=true;this.pausedTweens=this.tweens.getTweens();this.pausedTweens.forEach(v=>v.pause());this.sheet=openPauseSheet(this,{locale:this.locale,kind:'level',summary:t(this.locale,'pause.summary',{level:this.world.level,passed:this.world.passed,total:this.world.rings.length}),sound:{on:t(this.locale,'sound.on'),off:t(this.locale,'sound.off')},onResume:()=>{this.sheet=null;if(this.hostPaused||document.hidden){this.paused=false;this.pause();return;}this.clearInput();this.paused=false;this.world.paused=false;this.pausedTweens.forEach(v=>v.resume());this.pausedTweens=[];},onRestart:()=>this.scene.restart(),onExit:()=>this.scene.start('MainMenu'),onHowto:()=>this.scene.restart({tutorial:true})});}
 update(_t:number,delta:number){
  if(this.paused||this.resultSent)return;const events=advance(this.world,delta);
  if(events.includes('danger'))playSound('wrong');else if(events.includes('pass')||events.includes('smash'))playSound('ok');
  if(this.world.chain>=3&&!this.world.training)showRuleOnce(this,'spiral:combo',t(this.locale,'game.combo'),{y:639});
  if(this.world.trainingComplete)this.tutorial?.done();
  this.visual.advance(this.world,delta,!motionAllowed());this.paint();
  if(this.world.ended){this.finishMs+=Math.min(100,delta);if(this.finishMs>=220)this.endGame();}
 }
 endGame(){if(this.resultSent||this.world.training)return;this.world.ended??='abandoned';this.resultSent=true;this.clearInput();(this.registry.get('session') as Session).finish(this.world);this.scene.start('GameOver',{world:this.world});}
 private paint(){const s=this.world,seconds=Math.ceil((MAX_MS-s.elapsedMs)/1000),chips=[`${s.passed} / ${s.rings.length}`,`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`];if(this.signature!==chips.join('|')){this.signature=chips.join('|');this.header.setChips(chips);}paint(this.field,s,this.visual);this.status.setText(t(this.locale,s.chain>=3?'game.charged':'game.status',{lives:s.lives,chain:s.chain}));this.hint.setVisible(!s.training);}
}
export class GameOver extends Scene{
 constructor(){super('GameOver');}
 create({world}:{world:World}){prepare(this);const l=loc(this),menu=()=>this.scene.start('MainMenu'),won=world.ended==='win',earned=recordPilotLevel(world);createGameHeader(this,{title:t(l,'game.level',{n:world.level}),onBack:menu,chips:[]});back(this,menu);playSound(won?'win':'lose');text(this,200,78,t(l,'prototype'),11,S.muted);text(this,200,167,t(l,`result.${world.ended}`),27);makeStarRow(this,200,246,earned,30);text(this,200,326,t(l,'result.stats',{passed:world.passed,errors:world.errors,smashes:world.smashes}),15,S.muted);text(this,200,400,t(l,won&&world.level===15?'result.complete':earned>0&&earned<3?'result.near':'game.gold'),15,S.accent);text(this,200,463,t(l,'result.notice'),13,S.muted);const more=won&&world.level<15;makeButton(this,200,549,t(l,more?'result.next':'result.retry',{n:world.level+1}),()=>{this.registry.set('level',more?world.level+1:world.level);this.scene.start('Game');},{primary:true,height:48});makeButton(this,200,610,t(l,'result.menu'),menu,{height:44});}
}
