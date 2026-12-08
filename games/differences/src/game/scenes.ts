import {Scene,type GameObjects,type Input} from 'phaser';
import {C,S,FONT,DPR,VIEW_BOTTOM,setupCamera,applyTheme,makeButton,makeKidsTopBar,makeKidsPathPager,makeKidsPlayButton,
  makeKidsResult,setBackHandler,openPauseSheet,runFirstMoveTutorial,playSound,type FirstMoveTutorial,type KidsStop} from '@gamewingo/game-ui';
import {loadProgress,nextLevel,isUnlocked,chapterLevels} from '@gamewingo/game-progress';
import {createRound,tap,hint,advance,WIDTH,HEIGHT,type Round} from '../core/round';
import {STORIES} from '../core/content';import {levelAt} from '../core/levels';import {recordPilotLevel} from '../core/progress';
import {t,type Locale} from '../i18n';import type {Session} from '../bridge/session';
import {X,TOP,BOTTOM,pictures,markers,stageDots,bulb} from './painters';
const loc=(s:Scene):Locale=>s.registry.get('locale')??'ru';
function prepare(s:Scene){setupCamera(s);applyTheme(s);}
function text(s:Scene,x:number,y:number,value:string,size=12){return s.add.text(x,y,value,{fontFamily:FONT,fontSize:size,color:S.muted,align:'center',wordWrap:{width:344}}).setOrigin(.5).setResolution(DPR);}
function exit(s:Scene){const session:Session=s.registry.get('session');session.exit();if(!session.hosted)window.location.assign('../');}
function back(s:Scene,fn:()=>void){setBackHandler(fn);s.events.once('shutdown',()=>setBackHandler(null));}
const overlay=(s:Scene)=>s.children.list.some(o=>{const v=o as GameObjects.GameObject&{depth?:number;visible?:boolean};return(v.depth??0)>=1000&&v.active&&v.visible!==false;});
export class Boot extends Scene {
  private failed=false;
  constructor(){super('Boot');}
  preload(){
    this.failed=false;for(const story of STORIES)for(const side of ['base','alt'])this.load.image(`${story.id}-${side}`,`art/${story.id}-${side}.webp`);
    this.load.once('loaderror',()=>{this.failed=true;(this.registry.get('session') as Session).bridge.error('ART_LOAD_FAILED');});
  }
  create(){
    prepare(this);const session:Session=this.registry.get('session');let proceeded=false;
    if(this.failed){text(this,200,300,t(session.locale,'art.error'),17);makeButton(this,200,390,t(session.locale,'art.retry'),()=>location.reload(),{primary:true,height:48});return;}
    const proceed=()=>{if(proceeded)return;proceeded=true;this.registry.set('locale',session.locale);document.title=t(session.locale,'app.title');document.documentElement.lang=session.locale;this.scene.start('MainMenu');};
    const off=session.bridge.onApp(e=>{if(e.type!=='INIT')return;session.applyInit(e);this.registry.set('locale',session.locale);this.registry.set('theme',e.theme??null);proceed();});
    this.game.events.once('destroy',off);session.bridge.ready();this.time.delayedCall(400,proceed);
  }
}
export class MainMenu extends Scene {
  constructor(){super('MainMenu');}
  create(){
    prepare(this);const locale=loc(this),progress=loadProgress('differences'),n=nextLevel(progress,15);
    makeKidsTopBar(this,{locale,onExit:()=>exit(this)});back(this,()=>{});
    this.add.graphics().fillStyle(C.surface).fillRoundedRect(32,104,336,214,16);
    this.add.image(200,211,'fox-base').setDisplaySize(320,204);
    const pick=(level:number)=>{if(!isUnlocked(progress,level))return;this.registry.set('level',level);this.registry.remove('resumeRound');this.scene.start('Game');};
    const chapters:KidsStop[][]=chapterLevels(15).map(levels=>levels.map(level=>({n:level,stars:progress.stars[level-1]??0,
      state:level===n?'current':(progress.stars[level-1]??0)>0?'done':'future'})));
    const pager=makeKidsPathPager(this,200,336,{chapters,initial:Math.floor((n-1)/5),onPick:pick});
    makeKidsPlayButton(this,200,336+pager.height+90,()=>pick(n));
    text(this,200,VIEW_BOTTOM-24,t(locale,'prototype'),11);
  }
}
export class Game extends Scene {
  world!:Round;
  private locale:Locale='ru';private paused=false;private hostPaused=false;private resultSent=false;
  private sheet:ReturnType<typeof openPauseSheet>|null=null;private tutorial:FirstMoveTutorial|null=null;
  private mark!:GameObjects.Graphics;private lamp!:ReturnType<typeof bulb>;
  private gesture:{id:number;x:number;y:number;panel:number}|null=null;private pausedTweens:Phaser.Tweens.Tween[]=[];
  constructor(){super('Game');}
  create(data:{tutorial?:boolean;reset?:boolean}={}){
    prepare(this);this.locale=loc(this);this.paused=false;this.hostPaused=!!this.registry.get('hostBlocked');this.resultSent=false;
    this.sheet=null;this.tutorial=null;this.gesture=null;this.pausedTweens=[];
    const level=levelAt(this.registry.get('level')??1).n,saved=this.registry.get('resumeRound') as Round|undefined;
    this.world=!data.reset&&!data.tutorial&&saved&&saved.level===level&&!saved.ended?saved:createRound(level,data.tutorial||!this.registry.get('differencesTaught'));
    // Phaser reuses scene data for restart() without arguments (parents sound toggle).
    // Consume explicit reset/tutorial requests so a later sound-only restart preserves the round.
    this.sys.settings.data={};
    this.world.paused=false;this.registry.remove('resumeRound');
    const session:Session=this.registry.get('session');if(this.world.elapsedMs===0)session.beginRound();
    makeKidsTopBar(this,{locale:this.locale,onExit:()=>exit(this)});stageDots(this,this.world.level);pictures(this,this.world);
    this.mark=this.add.graphics().setDepth(10);
    this.lamp=bulb(this,()=>{if(overlay(this)||this.paused)return;if(hint(this.world)){playSound('swipe');this.paint();}});
    const point=(p:Input.Pointer)=>this.cameras.main.getWorldPoint(p.x,p.y);
    const panel=(x:number,y:number)=>x>=X&&x<=X+WIDTH?(y>=TOP&&y<=TOP+HEIGHT?TOP:y>=BOTTOM&&y<=BOTTOM+HEIGHT?BOTTOM:-1):-1;
    const down=(p:Input.Pointer)=>{if(this.gesture||this.paused||this.world.paused||overlay(this))return;const q=point(p),top=panel(q.x,q.y);if(top>=0)this.gesture={id:p.id,x:q.x,y:q.y,panel:top};};
    const up=(p:Input.Pointer)=>{
      const d=this.gesture;if(!d||d.id!==p.id)return;this.gesture=null;if(this.paused||this.world.paused||overlay(this))return;
      const q=point(p);if(panel(q.x,q.y)!==d.panel||Math.hypot(q.x-d.x,q.y-d.y)>12)return;
      const result=tap(this.world,q.x-X,q.y-d.panel);if(result==='hit')playSound('ok');if(result==='miss')playSound('wrong');
      if(this.world.trainingComplete)this.tutorial?.done();this.paint();
    };
    this.input.on('pointerdown',down);this.input.on('pointerup',up);
    const cancel=()=>{this.gesture=null;},visibility=()=>{if(document.hidden)this.pause();},blur=()=>this.pause();
    document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',blur);window.addEventListener('touchcancel',cancel);window.addEventListener('pointercancel',cancel);
    const off=session.bridge.onApp(e=>{
      if(e.type==='PAUSE'){this.hostPaused=true;this.registry.set('hostBlocked',true);this.pause();}
      if(e.type==='RESUME'){this.hostPaused=false;this.registry.set('hostBlocked',false);}
    });
    back(this,()=>{if(this.paused){this.sheet?.close();this.scene.start('MainMenu');}else this.pause();});
    this.events.once('shutdown',()=>{
      this.registry.set('resumeRound',this.world);off();this.sheet?.close();cancel();this.input.off('pointerdown',down);this.input.off('pointerup',up);
      document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',blur);window.removeEventListener('touchcancel',cancel);window.removeEventListener('pointercancel',cancel);
    });
    if(this.world.training)this.startTutorial();else session.start();this.paint();if(this.hostPaused)this.pause();
  }
  private startTutorial(){
    const d=this.world.details[0];
    this.tutorial=runFirstMoveTutorial(this,{locale:this.locale,text:'',veilAlpha:.45,
      targets:()=>[TOP,BOTTOM].map(top=>({x:X+d.x*WIDTH,y:top+d.y*HEIGHT,w:d.w*WIDTH,h:d.h*HEIGHT})),
      onDone:()=>{
        if(!this.scene.isActive()||!this.world.training)return;this.registry.set('differencesTaught',true);
        this.scene.restart({reset:true});
      }});
  }
  private pause(){
    if(this.paused||this.resultSent)return;this.paused=true;this.world.paused=true;this.gesture=null;
    this.pausedTweens=this.tweens.getTweens();this.pausedTweens.forEach(tween=>tween.pause());
    this.sheet=openPauseSheet(this,{locale:this.locale,kind:'level',summary:t(this.locale,'pause.summary',{n:this.world.level,found:this.world.found.length,total:this.world.details.length}),
      sound:{on:t(this.locale,'sound.on'),off:t(this.locale,'sound.off')},
      onResume:()=>{this.sheet=null;if(this.hostPaused||document.hidden){this.paused=false;this.pause();return;}
        this.paused=false;this.world.paused=false;this.gesture=null;this.pausedTweens.forEach(tween=>tween.resume());this.pausedTweens=[];},
      onRestart:()=>this.scene.restart({reset:true}),onExit:()=>this.scene.start('MainMenu'),onHowto:()=>this.scene.restart({tutorial:true,reset:true})});
  }
  update(_time:number,delta:number){
    if(this.resultSent)return;this.world.paused=this.paused||this.hostPaused||overlay(this);if(this.world.paused)this.gesture=null;advance(this.world,delta);this.paint();
    if(this.world.ended&&!this.world.settleMs&&!this.world.paused)this.endGame();
  }
  private paint(){markers(this.mark,this.world);const left=levelAt(this.world.level).params.hints-this.world.hintsUsed;this.lamp.update(left,!this.world.training&&!this.world.ended&&left>0);}
  endGame(){
    if(this.resultSent||this.world.training)return;this.world.ended??='abandoned';this.resultSent=true;this.gesture=null;
    (this.registry.get('session') as Session).finish(this.world);this.scene.start('GameOver',{world:this.world});
  }
}
export class GameOver extends Scene {
  constructor(){super('GameOver');}
  create({world}:{world:Round}){
    prepare(this);const locale=loc(this),won=world.ended==='win',stars=recordPilotLevel(world);this.registry.remove('resumeRound');
    makeKidsTopBar(this,{locale,onExit:()=>exit(this)});back(this,()=>this.scene.start('MainMenu'));playSound(won?'win':'lose');
    makeKidsResult(this,{stars,mood:won?'happy':'sad',onNext:()=>{
      this.registry.remove('resumeRound');if(won&&world.level===15){this.scene.start('MainMenu');return;}
      this.registry.set('level',won?world.level+1:world.level);this.scene.start('Game',{reset:true});
    }});text(this,200,VIEW_BOTTOM-24,t(locale,'prototype'),11);
  }
}
