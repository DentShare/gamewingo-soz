import {createBridge,type AppToGameEvent} from '@gamewingo/game-bridge';
import type {Round} from '../core/round';import type {Locale} from '../i18n';
export function createSession(locale:Locale){
  const bridge=createBridge();let sessionId='differences-prototype',hosted=false,started=false,finished=false;
  return{bridge,locale,get hosted(){return hosted;},
    applyInit(e:Extract<AppToGameEvent,{type:'INIT'}>){sessionId=e.sessionId;hosted=true;this.locale=e.locale==='uz'?'uz':'ru';},
    beginRound(){started=false;finished=false;},start(){if(started)return;started=true;bridge.start(sessionId);},
    finish(s:Round){if(!started||finished||s.training||!s.ended)return;finished=true;bridge.gameOver(s.score,sessionId,Math.round(s.elapsedMs));
      bridge.track('differences_prototype_finished',{level:s.level,found:s.found.length,mistakes:s.mistakes,hints:s.hintsUsed,cleared:s.ended==='win'});},
    exit(){bridge.exit(sessionId);},destroy(){bridge.destroy();},
  };
}
export type Session=ReturnType<typeof createSession>;
