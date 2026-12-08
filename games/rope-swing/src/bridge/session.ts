import { createBridge, type AppToGameEvent } from '@gamewingo/game-bridge';
import type { World } from '../core/world';
import type { Locale } from '../i18n';
export function createSession(locale: Locale) {
    const bridge = createBridge();
    let sessionId = 'rope-swing-prototype', hosted = false, started = false, finished = false, paused = false;
    const off = bridge.onApp(e => { if (e.type === 'PAUSE')
        paused = true; if (e.type === 'RESUME')
        paused = false; });
    return { bridge, locale, get hosted() { return hosted; }, get paused() { return paused; },
        applyInit(e: Extract<AppToGameEvent, {
            type: 'INIT';
        }>) { sessionId = e.sessionId; hosted = true; this.locale = e.locale === 'uz' ? 'uz' : 'ru'; },
        beginRound() { started = false; finished = false; }, start() { if (started)
            return; started = true; bridge.start(sessionId); },
        finish(s: World) { if (!started || finished || s.training || !s.ended)
            return; finished = true; bridge.gameOver(s.score, sessionId, Math.round(s.elapsedMs)); bridge.track('rope_swing_prototype_finished', { level: s.level, passed: s.passed, errors: s.errors, gems: s.gems.filter(g => g.collected).length, grabs: s.grabs, cleared: s.ended === 'win' }); },
        exit() { bridge.exit(sessionId); }, destroy() { off(); bridge.destroy(); } };
}
export type Session = ReturnType<typeof createSession>;
