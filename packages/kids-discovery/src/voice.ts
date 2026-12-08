import {isMuted} from '@gamewingo/game-ui';
export function stopVoice(){if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel()}
/** User-triggered speech only. Never substitute another language silently. */
export function speak(text:string,locale:string):boolean {
 if(isMuted()||typeof speechSynthesis==='undefined'||typeof SpeechSynthesisUtterance==='undefined')return false;
 const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith(locale==='uz'?'uz':'ru'));
 if(!voice)return false;
 stopVoice();const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=.85;speechSynthesis.speak(u);return true;
}
