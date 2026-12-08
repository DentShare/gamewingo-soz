import { Scene, type GameObjects, type Input } from 'phaser';
import { S,FONT,DPR,setupCamera,applyTheme,makeButton,createGameHeader,makeLevelGrid,makeStarRow,
  openPauseSheet,guardBrowserBack,runFirstMoveTutorial,showRuleOnce,playSound,type FirstMoveTutorial } from '@gamewingo/game-ui';
import { loadProgress,nextLevel,isUnlocked,totalStars,clearedCount } from '@gamewingo/game-progress';
import { advance,createBoard,fire,swap,undo,preview,center,ready,WIDTH,HEIGHT,LAUNCH,type Board,type Point } from '../core/board';
import { levelAt,LEVELS } from '../core/levels';
import { recordPilotLevel } from '../core/progress';
import { t,type Locale } from '../i18n';
import type { Session } from '../bridge/session';
import { FIELD_X,FIELD_Y,icon,paint } from './painters';
const SLUG='bubble-shooter';
const locale=(s:Scene):Locale=>s.registry.get('locale')??'ru';
function prepare(s:Scene){setupCamera(s);applyTheme(s);}
function text(s:Scene,x:number,y:number,value:string,size=15,color=S.ink){
  return s.add.text(x,y,value,{fontFamily:FONT,fontSize:size,color,align:'center',wordWrap:{width:344}}).setOrigin(.5).setResolution(DPR);
}
function back(s:Scene,callback:()=>void){const off=guardBrowserBack(callback);s.events.once('shutdown',off);}
export class Boot extends Scene {
  constructor(){super('Boot');}
  create(){
    prepare(this);const session:Session=this.registry.get('session');let proceeded=false;
    const proceed=()=>{if(proceeded)return;proceeded=true;this.registry.set('locale',session.locale);this.scene.start('MainMenu');};
    const off=session.bridge.onApp(e=>{if(e.type!=='INIT')return;session.applyInit(e);this.registry.set('locale',session.locale);this.registry.set('theme',e.theme??null);proceed();});
    this.game.events.once('destroy',off);session.bridge.ready();this.time.delayedCall(400,proceed);
  }
}
export class MainMenu extends Scene {
  constructor(){super('MainMenu');}
  create(){
    prepare(this);const loc=locale(this),progress=loadProgress(SLUG),n=nextLevel(progress,15);
    const exit=()=>{const session:Session=this.registry.get('session');session.exit();if(!session.hosted)window.location.assign('../');};
    createGameHeader(this,{title:t(loc,'app.title'),onBack:exit,chips:[]});back(this,exit);
    text(this,200,78,t(loc,'prototype'),11,S.muted);icon(this,200,151);
    text(this,200,229,t(loc,'menu.subtitle'),23);text(this,200,275,t(loc,'menu.description'),14,S.muted);
    text(this,200,316,t(loc,'menu.progress',{n:clearedCount(progress),stars:totalStars(progress)}),13,S.accent);
    text(this,200,344,t(loc,'menu.levels'),12,S.muted);
    const pick=(level:number)=>{if(!isUnlocked(progress,level))return;this.registry.set('level',level);this.scene.start('Game');};
    makeLevelGrid(this,200,366,LEVELS.map(l=>({n:l.n,stars:progress.stars[l.n-1]??0,unlocked:isUnlocked(progress,l.n),current:l.n===n})),pick,{lockedStyle:'number'});
    makeButton(this,200,628,t(loc,'menu.play'),()=>pick(n),{primary:true,height:48});
  }
}
export class Game extends Scene {
  world!:Board;
  private loc:Locale='ru';private paused=false;private hostPaused=false;private resultSent=false;
  private tutorial:FirstMoveTutorial|null=null;private sheet:ReturnType<typeof openPauseSheet>|null=null;
  private header!:ReturnType<typeof createGameHeader>;private field!:GameObjects.Graphics;private hint!:GameObjects.Text;private rule!:GameObjects.Text;private swapHint!:GameObjects.Text;
  private undoButton!:ReturnType<typeof makeButton>;private aim:Point[]=[];private target:Point|null=null;
  private gesture:number|null=null;private aimAt:Point={x:LAUNCH.x,y:30};private signature='';
  private keys?:{left:Input.Keyboard.Key;right:Input.Keyboard.Key;space:Input.Keyboard.Key};
  private spaceReleased=false;private keysArmed=false;private pausedTweens:Phaser.Tweens.Tween[]=[];
  constructor(){super('Game');}
  create(data:{tutorial?:boolean}={}){
    prepare(this);this.loc=locale(this);this.paused=false;this.hostPaused=false;this.resultSent=false;this.sheet=null;this.tutorial=null;this.signature='';this.pausedTweens=[];
    this.world=createBoard(this.registry.get('level')??1,undefined,data.tutorial||!this.registry.get('bubblesTaught'));
    const session:Session=this.registry.get('session');session.beginRound();
    this.header=createGameHeader(this,{title:t(this.loc,'game.level',{n:this.world.level}),onBack:()=>this.pause(),chips:['0 / 32','0:00']});
    this.rule=text(this,200,82,t(this.loc,this.world.training?'tutorial.note':'game.rule'),12,S.muted);
    this.field=this.add.graphics().setPosition(FIELD_X,FIELD_Y);
    text(this,FIELD_X+WIDTH-63,FIELD_Y+LAUNCH.y+37,t(this.loc,'game.next'),11,S.muted);
    const next=this.add.zone(FIELD_X+WIDTH-63,FIELD_Y+LAUNCH.y+6,72,72).setInteractive({useHandCursor:true});
    next.on('pointerup',()=>{if(this.paused||this.resultSent)return;if(swap(this.world)){playSound('swipe');this.clearInput();this.paint();}});
    this.undoButton=makeButton(this,107,620,t(this.loc,'game.undo'),()=>{
      if(this.paused||this.resultSent)return;
      if(undo(this.world)){playSound('swipe');this.clearInput();this.paint();}
      else if(!this.world.training)showRuleOnce(this,'bubbles:undo',t(this.loc,'game.undoRule'));
    },{width:166,height:44,fontSize:14});
    makeButton(this,293,620,t(this.loc,'game.restart'),()=>{if(!this.paused)this.scene.restart();},{width:166,height:44});
    this.hint=text(this,200,668,t(this.loc,'game.hint'),12,S.muted).setVisible(!this.world.training);
    this.swapHint=text(this,200,693,t(this.loc,'game.swap'),11,S.muted).setVisible(!this.world.training);
    const position=(p:Input.Pointer)=>{const q=this.cameras.main.getWorldPoint(p.x,p.y);return{x:q.x-FIELD_X,y:q.y-FIELD_Y};};
    const inside=(p:Point)=>p.x>=0&&p.x<=WIDTH&&p.y>=0&&p.y<=HEIGHT;
    const down=(p:Input.Pointer)=>{
      const q=position(p);if(!ready(this.world)||this.gesture!==null||!inside(q))return;
      if(Math.hypot(q.x-(WIDTH-63),q.y-(LAUNCH.y+6))<40)return;
      this.gesture=p.id;this.setAim(q);
    };
    const move=(p:Input.Pointer)=>{if(this.gesture===p.id&&p.isDown&&!this.paused)this.setAim(position(p));};
    const up=(p:Input.Pointer)=>{
      if(this.gesture!==p.id)return;const q=position(p);this.gesture=null;
      if(inside(q)&&!this.paused){this.setAim(q);if(fire(this.world,q.x,q.y)){playSound('swipe');this.aim=[];this.target=null;}}
    };
    this.input.on('pointerdown',down);this.input.on('pointermove',move);this.input.on('pointerup',up);
    this.keys=this.input.keyboard?.addKeys({left:'LEFT',right:'RIGHT',space:'SPACE'}) as typeof this.keys;
    this.input.keyboard?.addCapture(['LEFT','RIGHT','SPACE']);this.clearInput();
    const keydown=(e:KeyboardEvent)=>{if(!e.repeat&&this.spaceReleased&&!this.paused&&fire(this.world,this.aimAt.x,this.aimAt.y)){playSound('swipe');this.aim=[];this.target=null;}};
    this.input.keyboard?.on('keydown-SPACE',keydown);
    const off=session.bridge.onApp(e=>{if(e.type==='PAUSE'){this.hostPaused=true;this.pause();}if(e.type==='RESUME')this.hostPaused=false;});
    const visibility=()=>{if(document.hidden)this.pause();},blur=()=>this.pause(),cancel=()=>this.clearInput();
    document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',blur);window.addEventListener('pointercancel',cancel);window.addEventListener('touchcancel',cancel);
    back(this,()=>{if(this.paused){this.sheet?.close();this.scene.start('MainMenu');}else this.pause();});
    this.events.once('shutdown',()=>{
      off();this.sheet?.close();this.clearInput();this.input.off('pointerdown',down);this.input.off('pointermove',move);this.input.off('pointerup',up);
      document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',blur);window.removeEventListener('pointercancel',cancel);window.removeEventListener('touchcancel',cancel);
      this.input.keyboard?.off('keydown-SPACE',keydown);this.input.keyboard?.removeCapture(['LEFT','RIGHT','SPACE']);this.input.keyboard?.removeAllKeys(true);
    });
    if(this.world.training)this.startTutorial();else session.start();this.paint();
  }
  private clearInput(){this.gesture=null;this.aim=[];this.target=null;this.aimAt={x:LAUNCH.x,y:30};this.spaceReleased=false;this.keysArmed=false;}
  private setAim(q:Point){
    this.aimAt=q;if(!ready(this.world))return;const p=preview(this.world,q.x,q.y);this.aim=p.points;this.target=p.cell?center(p.cell):null;
  }
  private startTutorial(){
    this.header.setMetricsVisible(false);
    this.tutorial=runFirstMoveTutorial(this,{locale:this.loc,text:t(this.loc,'tutorial.firstMove'),veilAlpha:.25,
      targets:()=>[{x:FIELD_X,y:FIELD_Y,w:WIDTH,h:HEIGHT}],
      onDone:()=>{
        if(!this.scene.isActive()||!this.world.training)return;
        this.registry.set('bubblesTaught',true);this.world=createBoard(this.world.level,this.world.seed);this.clearInput();
        this.header.setMetricsVisible(true);(this.registry.get('session') as Session).start();this.paint();
        this.hint.setVisible(true);this.swapHint.setVisible(true);this.rule.setText(t(this.loc,'game.rule'));
      }});
  }
  private pause(){
    if(this.paused||this.resultSent)return;this.paused=true;this.world.paused=true;this.clearInput();
    this.pausedTweens=this.tweens.getTweens();this.pausedTweens.forEach(tween=>tween.pause());
    this.sheet=openPauseSheet(this,{locale:this.loc,kind:'level',summary:t(this.loc,'pause.summary',{level:this.world.level,shots:this.world.shots,limit:levelAt(this.world.level).params.shots}),
      sound:{on:t(this.loc,'sound.on'),off:t(this.loc,'sound.off')},
      onResume:()=>{this.sheet=null;if(this.hostPaused||document.hidden){this.paused=false;this.pause();return;}
        this.clearInput();this.paused=false;this.world.paused=false;this.pausedTweens.forEach(tween=>tween.resume());this.pausedTweens=[];},
      onRestart:()=>this.scene.restart(),onExit:()=>this.scene.start('MainMenu'),onHowto:()=>this.scene.restart({tutorial:true})});
  }
  update(_time:number,delta:number){
    if(this.paused||this.resultSent)return;
    if(this.keys){
      if(!this.keys.space.isDown)this.spaceReleased=true;
      const dir=Number(this.keys.right.isDown)-Number(this.keys.left.isDown);if(!dir)this.keysArmed=true;
      if(dir&&this.keysArmed&&ready(this.world))this.setAim({x:Math.max(-800,Math.min(1100,this.aimAt.x+dir*Math.min(delta,100))),y:30});
    }
    const result=advance(this.world,delta);
    if(result){
      playSound(result.popped?'ok':'wrong');
      if(result.dropped&&!this.world.training)showRuleOnce(this,'bubbles:drop',t(this.loc,'game.drop',{n:result.dropped}));
      else if(!result.popped&&!this.world.training)showRuleOnce(this,'bubbles:miss',t(this.loc,'game.miss'));
      if(!this.world.training&&this.world.cells.some(c=>center(c).y>310))showRuleOnce(this,'bubbles:line',t(this.loc,'game.line'));
    }
    if(this.world.trainingComplete)this.tutorial?.done();
    this.paint();if(this.world.ended)this.endGame();
  }
  endGame(){
    if(this.resultSent||this.world.training)return;this.world.ended??='time';this.resultSent=true;this.clearInput();
    (this.registry.get('session') as Session).finish(this.world);this.scene.start('GameOver',{world:this.world});
  }
  private paint(){
    const s=this.world,seconds=Math.floor(s.elapsedMs/1000),chips=[`${s.shots} / ${levelAt(s.level).params.shots}`,`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`];
    if(this.signature!==chips.join('|')){this.signature=chips.join('|');this.header.setChips(chips);}
    paint(this.field,s,this.aim,this.target);this.undoButton.setLabel(t(this.loc,s.undoUsed?'game.undoUsed':'game.undo'));
    this.undoButton.root.setAlpha(ready(s)&&s.previous&&!s.undoUsed&&!s.training?1:.5);
  }
}
export class GameOver extends Scene {
  constructor(){super('GameOver');}
  create({world}:{world:Board}){
    prepare(this);const loc=locale(this),menu=()=>this.scene.start('MainMenu'),won=world.ended==='win',stars=recordPilotLevel(world);
    createGameHeader(this,{title:t(loc,'game.level',{n:world.level}),onBack:menu,chips:[]});back(this,menu);
    playSound(won?'win':'lose');text(this,200,78,t(loc,'prototype'),11,S.muted);
    text(this,200,170,t(loc,`result.${world.ended}`),26);makeStarRow(this,200,249,stars,30);
    text(this,200,321,t(loc,'result.stats',{shots:world.shots,popped:world.popped,dropped:world.dropped}),15,S.muted);
    const goals=levelAt(world.level).goals;
    if(won&&stars<3)text(this,200,386,t(loc,'result.near',{n:world.shots-goals.gold}),15,S.accent);
    else text(this,200,386,t(loc,won&&world.level===15?'result.complete':'game.gold',{n:goals.gold}),15,S.accent);
    text(this,200,451,t(loc,'result.notice'),13,S.muted);
    const more=won&&world.level<15;
    makeButton(this,200,540,t(loc,more?'result.next':'result.retry',{n:world.level+1}),()=>{
      this.registry.set('level',more?world.level+1:world.level);this.scene.start('Game');
    },{primary:true,height:48});
    if(more)makeButton(this,200,598,t(loc,'result.retry'),()=>this.scene.start('Game'),{height:44});
    makeButton(this,200,more?652:598,t(loc,'result.menu'),menu,{height:44});
  }
}
