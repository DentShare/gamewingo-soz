import * as P from 'phaser';
import {C,S,FONT,playSound,setBackHandler} from '@gamewingo/game-ui';
import {loadProgress,nextLevel} from '@gamewingo/game-progress';
import {SLUG,TOTAL,PATIENCE_FROM} from './levels';
import {runtime,type ShiftResult} from './runtime';
import {strings,ladderStrings,kitchenStrings} from './i18n';
import {loadArt} from './kitchen';

const HUB_URL='../';
const words=()=>({...strings[runtime.locale],...ladderStrings[runtime.locale],...kitchenStrings[runtime.locale]});

/** Общий вид экранов вне смены: фон кухни, крупный заголовок, текст и кнопки как в смене. */
abstract class Screen extends P.Scene{
 texts:Array<[P.GameObjects.Text,()=>string]>=[];
 /** Подписи кнопок по порядку: первая — главное действие (для QA и локализации). */
 labels:P.GameObjects.Text[]=[];
 init(){this.texts=[];this.labels=[]}
 frame(){const h=this.scale.height;this.add.rectangle(200,h/2,400,h,C.bg);return h}
 label(x:number,y:number,value:()=>string,size=16,color:string=S.ink){const t=this.add.text(x,y,value(),{fontFamily:FONT,fontSize:size,color,align:'center',wordWrap:{width:370}}).setOrigin(.5);this.texts.push([t,value]);return t}
 button(y:number,value:()=>string,action:()=>void,primary=true){
  const box=this.add.container(200,y),g=this.add.graphics();g.fillStyle(primary?C.primary:C.surface).fillRoundedRect(-160,-30,320,60,16);if(!primary)g.lineStyle(2,C.primary).strokeRoundedRect(-160,-30,320,60,16);
  const t=this.label(0,0,value,14,primary?S.white:S.ink);this.labels.push(t);box.add([g,t]);const hit=this.add.zone(0,0,320,60).setInteractive({useHandCursor:true});box.add(hit);hit.on('pointerup',()=>{playSound('tap');action()});return box;
 }
 /** Язык пришёл в INIT позже, чем открылся экран. */
 localize(){for(const [t,value] of this.texts)t.setText(value())}
 play(level:number){this.registry.set('level',Math.min(Math.max(level,1),TOTAL));this.scene.start('Game')}
}

/** Загрузка графики и GAME_READY приложению. */
export class Boot extends P.Scene{
 constructor(){super('Boot')}
 preload(){loadArt(this)}
 create(){runtime.bridge.ready();this.scene.start('MainMenu')}
}

/** Меню перед сменой: номер уровня и что в нём нового. «Назад» отсюда — в каталог. */
export class MainMenu extends Screen{
 constructor(){super('MainMenu')}
 create(){
  this.frame();const w=words,level=nextLevel(loadProgress(SLUG),TOTAL);
  this.add.image(200,150,'chef_happy').setDisplaySize(120,120);
  this.label(200,280,()=>w().title,30);
  this.label(200,370,()=>w().level+' '+level+' / '+TOTAL+'\n\n'+(level<PATIENCE_FROM?w().introGrill:w().introPatience));
  this.button(460,()=>w().start,()=>this.play(level));
  setBackHandler(()=>this.exit());
 }
 /** Выход в каталог: событие мосту (приложение вернётся к списку), в вебе — переход на хаб. */
 exit(){runtime.bridge.exit(runtime.sessionId);if(!runtime.hosted)window.location.href=HUB_URL}
}

/** Итоги смены. «Назад» — в меню, как у всех игр каталога. */
export class GameOver extends Screen{
 constructor(){super('GameOver')}
 create(){
  this.frame();const w=words,r=this.registry.get('result') as ShiftResult,last=r.level>=TOTAL;
  this.add.image(200,150,r.stars>1?'chef_happy':'chef_wait').setDisplaySize(120,120);
  this.label(200,260,()=>last?w().ladderDone:w().done,26);
  this.label(200,300,()=>'★'.repeat(r.stars)+'☆'.repeat(3-r.stars),34,S.accent);
  this.label(200,385,()=>{const lines=[w().level+' '+r.level+' / '+TOTAL,w().hearts+': '+r.hearts+' / '+r.maxHearts,w().mistakes+': '+r.mistakes];if(r.burnt)lines.push(w().burntCount+': '+r.burnt);if(r.lost)lines.push(w().lostCount+': '+r.lost);return lines.join('\n')});
  this.button(460,()=>last?w().again:w().nextLevel,()=>this.play(last?r.level:r.level+1));
  if(!last)this.button(540,()=>w().again,()=>this.play(r.level),false);
  this.button(620,()=>w().menu,()=>this.scene.start('MainMenu'),false);
  playSound('win');for(let i=0;i<r.stars;i++)this.time.delayedCall(matchMedia('(prefers-reduced-motion: reduce)').matches?0:250+i*180,()=>playSound('star'));
  setBackHandler(()=>this.scene.start('MainMenu'));
 }
}
