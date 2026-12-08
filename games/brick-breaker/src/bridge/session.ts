import { createBridge, type AppToGameEvent } from '@gamewingo/game-bridge';
import type { Arena } from '../core/arena';
import type { Locale } from '../i18n';
export function createSession(locale: Locale) {
  const bridge = createBridge();
  let sessionId = 'brick-breaker-prototype', hosted = false, started = false, finished = false;
  return { bridge, locale,
    get hosted() { return hosted; },
    applyInit(e: Extract<AppToGameEvent, { type: 'INIT' }>) {
      sessionId = e.sessionId; hosted = true; this.locale = e.locale === 'uz' ? 'uz' : 'ru';
    },
    beginRound() { started = false; finished = false; },
    start() { if (started) return; started = true; bridge.start(sessionId); },
    finish(s: Arena) {
      if (!started || finished || s.training || !s.ended) return;
      finished = true; bridge.gameOver(s.score, sessionId, Math.round(s.elapsedMs));
      bridge.track('brick_breaker_prototype_finished', { bricks: s.destroyed, waves: s.waves,
        powerups: s.powerups, bestRally: s.bestRally, seed: s.seed });
    },
    exit() { bridge.exit(sessionId); }, destroy() { bridge.destroy(); },
  };
}
export type Session = ReturnType<typeof createSession>;
