import { createBridge, type AppToGameEvent } from '@gamewingo/game-bridge';
import type { Match } from '../core/match';
import type { Locale } from '../i18n';

export function createSession(locale: Locale) {
    const bridge = createBridge();
    let sessionId = 'penalties-prototype';
    let hosted = false, started = false, finished = false, paused = false;
    // Host pause survives scene restarts and returning to the menu.
    const off = bridge.onApp(e => {
        if (e.type === 'PAUSE') paused = true;
        if (e.type === 'RESUME') paused = false;
    });
    return {
        bridge, locale,
        get hosted() { return hosted; },
        get paused() { return paused; },
        applyInit(e: Extract<AppToGameEvent, {type:'INIT'}>) {
            sessionId = e.sessionId;
            hosted = true;
            this.locale = e.locale === 'uz' ? 'uz' : 'ru';
        },
        beginRound() { started = false; finished = false; },
        start() {
            if (started) return;
            started = true;
            bridge.start(sessionId);
        },
        finish(s: Match) {
            if (!started || finished || s.training || !s.ended) return;
            finished = true;
            bridge.gameOver(s.score, sessionId, Math.round(s.elapsedMs));
            bridge.track('penalties_prototype_finished', {seed:s.seed,rounds:s.round,goals:s.own,conceded:s.opponent,saves:s.saves,accurate:s.accurate,outcome:s.ended});
        },
        exit() { bridge.exit(sessionId); },
        destroy() { off(); bridge.destroy(); },
    };
}
export type Session = ReturnType<typeof createSession>;
