import {AUTO,Game,Scale} from 'phaser';
import {C,installAudioUnlock} from '@gamewingo/game-ui';
import {Kitchen} from './kitchen';
import {Boot,MainMenu,GameOver} from './screens';
import {runtime} from './runtime';
installAudioUnlock();
const game=new Game({type:AUTO,parent:'game-container',backgroundColor:C.tint,scale:{mode:Scale.FIT,autoCenter:Scale.CENTER_BOTH,width:400,height:Math.max(780,Math.min(1200,Math.round(innerHeight/innerWidth*400)))},render:{antialias:true},scene:[Boot,MainMenu,Kitchen,GameOver]});
/** Смена — только пока сцена Game запущена: после выхода в меню её объекты уже уничтожены. */
const kitchen=()=>game.scene.isActive('Game')?game.scene.getScene('Game') as Kitchen:null;
const localize=()=>{for(const s of game.scene.getScenes(true))(s as unknown as {localize?:()=>void}).localize?.()};
runtime.bridge.onApp(e=>{if(e.type==='INIT'){runtime.hosted=true;runtime.sessionId=e.sessionId;runtime.locale=e.locale==='uz'?'uz':'ru';localize()}if(e.type==='PAUSE')kitchen()?.pause(true);if(e.type==='RESUME')kitchen()?.pause(false)});
const hidden=()=>{if(document.hidden)kitchen()?.pause(true)},resize=()=>kitchen()?.resize();
document.addEventListener('visibilitychange',hidden);window.addEventListener('resize',resize);
game.events.once('destroy',()=>{runtime.bridge.destroy();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('resize',resize)});
if(import.meta.env.DEV)(window as unknown as {__foodBurger:Game}).__foodBurger=game;
