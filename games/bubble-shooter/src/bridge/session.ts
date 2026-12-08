import { createBridge, type AppToGameEvent } from '@gamewingo/game-bridge';
import type { Board } from '../core/board';
import type { Locale } from '../i18n';
export function createSession(locale: Locale) {
  const bridge = createBridge();
  let sessionId = 'bubble-shooter-prototype', hosted = false, started = false, finished = false;
  return { bridge, locale,
    get hosted() { return hosted; },
    applyInit(e: Extract<AppToGameEvent, { type: 'INIT' }>) { sessionId=e.sessionId;hosted=true;this.locale=e.locale==='uz'?'uz':'ru'; },
    beginRound() { started=false;finished=false; },
    start() { if(started)return;started=true;bridge.start(sessionId); },
    finish(s: Board) {
      if(!started||finished||s.training||!s.ended)return;
      finished=true;bridge.gameOver(s.score,sessionId,Math.round(s.elapsedMs));
      bridge.track('bubble_shooter_prototype_finished',{level:s.level,shots:s.shots,popped:s.popped,dropped:s.dropped,seed:s.seed,cleared:s.ended==='win'});
    },
    exit() { bridge.exit(sessionId); }, destroy() { bridge.destroy(); },
  };
}
export type Session = ReturnType<typeof createSession>;
