import {Scene,type GameObjects} from 'phaser';
import {applyTheme,setupCamera,makeGameHeader,makeButton,makeKidsPlayButton,C,S,FONT,DPR,guardBrowserBack,playSound,motionAllowed,isMuted} from '../ui';
import {pictureById,PICTURES} from '../../core/pictures';
import {STORIES,hitStory} from '../../core/stories';
import {ensurePictureTexture,BASE_FRAME} from '../picture';
import {loadProgress} from '@gamewingo/game-progress';
import {levelAt,LADDER_SIZE} from '../../core/levels';
import {speak,stopVoice} from '@gamewingo/kids-discovery/voice';
import type {Locale} from '../../core/locale';
import type {Session} from '../../bridge/session';
import {t} from '../../i18n';
const words=(locale:Locale)=>({album:t(locale,'learn.album'),listen:t(locale,'learn.listen'),back:t(locale,'learn.back'),help:t(locale,'learn.help'),voice:t(locale,'learn.voice')});
export class Learn extends Scene{
 collected:number[]=[];finished=false;blocked=false;message!:GameObjects.Text;marks!:GameObjects.Graphics;
 constructor(){super('Learn')}
 create(){applyTheme(this);setupCamera(this);this.collected=[];this.finished=false;this.blocked=false;
  const loc=(this.registry.get('locale')||'ru') as Locale,w=words(loc),id=this.registry.get('learnPicture')||'sunny-day',picture=pictureById(id),story=STORIES[id];
  const back=()=>{stopVoice();this.scene.start(this.registry.get('learnReturn')||'MainMenu')};
  makeGameHeader(this,{title:picture.title[loc],onBack:back});const off=guardBrowserBack(back);this.events.once('shutdown',off);
  const image=this.add.image(200,290,ensurePictureTexture(this,id),BASE_FRAME).setDisplaySize(320,320).setInteractive();this.marks=this.add.graphics();
  this.message=this.add.text(200,490,story?.prompt[loc]||picture.story[loc],{fontFamily:FONT,fontSize:18,color:S.ink,align:'center',wordWrap:{width:340}}).setOrigin(.5,0).setResolution(DPR);
  const reveal=()=>{if(!story)return;this.marks.clear();story.targets.forEach((p,i)=>{if(!this.collected.includes(i))this.marks.lineStyle(4,C.accent).strokeCircle(40+p.x*3.2,130+p.y*3.2,Math.max(22,p.r*3.2))})};
  image.on('pointerup',(p:Phaser.Input.Pointer)=>{if(!story||this.blocked||this.finished)return;const pos=this.cameras.main.getWorldPoint(p.x,p.y),i=hitStory(story,(pos.x-40)/3.2,(pos.y-130)/3.2,this.collected);
   if(i<0){playSound('tap');reveal();return}this.collected.push(i);playSound('ok');this.marks.clear();
   for(const j of this.collected){const q=story.targets[j];this.marks.lineStyle(4,C.accent).strokeCircle(40+q.x*3.2,130+q.y*3.2,Math.max(22,q.r*3.2))}
   if(this.collected.length===story.targets.length){this.finished=true;this.message.setText(story.success[loc]);playSound('win');if(motionAllowed())this.tweens.add({targets:image,angle:1.5,duration:220,yoyo:true,repeat:1,ease:'Sine.easeInOut'})}else this.message.setText(`${story.prompt[loc]} · ${this.collected.length} / ${story.targets.length}`);
  });
  makeButton(this,110,600,w.listen,()=>{if(this.blocked)return;if(!speak(this.finished&&story?story.success[loc]:story?.prompt[loc]||picture.story[loc],loc))this.message.setText(w.voice)},{width:170,height:44});
  makeButton(this,290,600,w.help,()=>{if(!this.blocked)reveal()},{width:140,height:44});
  makeButton(this,200,665,w.back,back,{width:220,height:44});
  let hostPaused=false;const hidden=()=>{this.blocked=document.hidden||hostPaused;stopVoice()};document.addEventListener('visibilitychange',hidden);const blur=()=>{this.blocked=true;stopVoice()},focus=()=>{this.blocked=document.hidden||hostPaused};window.addEventListener('blur',blur);window.addEventListener('focus',focus);
  const session=this.registry.get('session') as Session|undefined;const hostOff=session?.onApp(e=>{if(e.type==='PAUSE'){hostPaused=true;this.blocked=true;stopVoice()}if(e.type==='RESUME'){hostPaused=false;this.blocked=document.hidden}});
  this.events.once('shutdown',()=>{stopVoice();hostOff?.();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('blur',blur);window.removeEventListener('focus',focus)});
 }
 update(){if(isMuted())stopVoice()}
}
export class PictureAlbum extends Scene{
 constructor(){super('PictureAlbum')}
 create(){applyTheme(this);setupCamera(this);const loc=(this.registry.get('locale')||'ru') as Locale,w=words(loc),p=loadProgress('jigsaw'),passed=new Set(Array.from({length:LADDER_SIZE},(_,i)=>i+1).filter(n=>(p.stars[n-1]||0)>0).map(n=>levelAt(n).params.picture));
  const back=()=>this.scene.start('MainMenu');makeGameHeader(this,{title:w.album,onBack:back});const off=guardBrowserBack(back);this.events.once('shutdown',off);
  PICTURES.forEach((picture,i)=>{const x=75+i%3*125,y=145+Math.floor(i/3)*92;this.add.graphics().fillStyle(C.surface).fillRoundedRect(x-43,y-40,86,80,12);
   if(passed.has(picture.id)){this.add.image(x,y,ensurePictureTexture(this,picture.id),BASE_FRAME).setDisplaySize(76,76).setInteractive().on('pointerup',()=>{this.registry.set('learnPicture',picture.id);this.registry.set('learnReturn','PictureAlbum');this.scene.start('Learn')})}else this.add.circle(x,y,8,C.divider);
  });makeKidsPlayButton(this,200,665,back,'next');
 }
}
