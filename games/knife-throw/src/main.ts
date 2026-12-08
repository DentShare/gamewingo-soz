import { AUTO, Game as PhaserGame, Scale } from 'phaser';
import { C, DPR, VIEW_H, installAudioUnlock, preferredLocale, getBackHandler } from '@gamewingo/game-ui';
import { createSession } from './bridge/session';
import { Boot, MainMenu, Game, GameOver } from './game/scenes';
installAudioUnlock();
const game = new PhaserGame({ type: AUTO, parent: 'game-container', backgroundColor: C.bg,
    disableContextMenu: true,
    scale: { mode: Scale.FIT, autoCenter: Scale.CENTER_BOTH, width: 400 * DPR, height: VIEW_H * DPR },
    input: { activePointers: 2, touch: { capture: false } }, render: { antialias: true }, scene: [Boot, MainMenu, Game, GameOver],
    callbacks: { preBoot(g) { g.registry.set('session', createSession(preferredLocale())); } },
});
const fatal = (event: ErrorEvent) => game.registry.get('session')?.bridge.error(event.message);
window.addEventListener('error', fatal);
const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') {
    event.preventDefault();
    getBackHandler()?.();
} };
window.addEventListener('keydown', escape);
// With passive touch handling, browsers may emit a compatibility mouse click after release.
// The compatibility mouse event must not trigger a second gameplay/UI action.
let lastTouch = -Infinity;
const touchEnd = () => { lastTouch = performance.now(); };
const ghost = (event: MouseEvent) => {
    const capability = (event as MouseEvent & {
        sourceCapabilities?: {
            firesTouchEvents?: boolean;
        };
    }).sourceCapabilities;
    if (event.target === game.canvas && (capability?.firesTouchEvents || (!capability && performance.now() - lastTouch < 800)))
        event.stopImmediatePropagation();
};
window.addEventListener('touchend', touchEnd, true);
window.addEventListener('mousedown', ghost, true);
window.addEventListener('mouseup', ghost, true);
game.events.once('destroy', () => {
    window.removeEventListener('error', fatal);
    window.removeEventListener('keydown', escape);
    window.removeEventListener('touchend', touchEnd, true);
    window.removeEventListener('mousedown', ghost, true);
    window.removeEventListener('mouseup', ghost, true);
    game.registry.get('session')?.destroy();
});
if (import.meta.env.DEV)
    (window as unknown as {
        __knifeThrow: PhaserGame;
    }).__knifeThrow = game;
