import { CANVAS, Game as PhaserGame, Scale } from 'phaser';
import { C, DPR, VIEW_H, installAudioUnlock, preferredLocale, getBackHandler } from '@gamewingo/game-ui';
import { createSession } from './bridge/session';
import { Boot, MainMenu, Game, GameOver } from './game/scenes';
installAudioUnlock();
// Dense vector scenes in Phaser 4 WebGL can drop subsequent text batches.
// Canvas keeps the vector artwork and HUD on the same predictable rendering path.
const game = new PhaserGame({ type: CANVAS, parent: 'game-container', backgroundColor: C.bg, disableContextMenu: true,
    scale: { mode: Scale.FIT, autoCenter: Scale.CENTER_BOTH, width: 400 * DPR, height: VIEW_H * DPR }, input: { activePointers: 2, touch: { capture: false } }, render: { antialias: true }, scene: [Boot, MainMenu, Game, GameOver],
    callbacks: { preBoot(g) { g.registry.set('session', createSession(preferredLocale())); } } });
const fatal = (e: ErrorEvent) => game.registry.get('session')?.bridge.error(e.message);
const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') {
    e.preventDefault();
    getBackHandler()?.();
} };
let lastTouch = -Infinity;
const touchEnd = () => { lastTouch = performance.now(); };
const ghost = (e: MouseEvent) => { const capability = (e as MouseEvent & {
    sourceCapabilities?: {
        firesTouchEvents?: boolean;
    };
}).sourceCapabilities; if (e.target === game.canvas && (capability?.firesTouchEvents || (!capability && performance.now() - lastTouch < 800)))
    e.stopImmediatePropagation(); };
window.addEventListener('error', fatal);
window.addEventListener('keydown', escape);
window.addEventListener('touchend', touchEnd, true);
window.addEventListener('mousedown', ghost, true);
window.addEventListener('mouseup', ghost, true);
game.events.once('destroy', () => { window.removeEventListener('error', fatal); window.removeEventListener('keydown', escape); window.removeEventListener('touchend', touchEnd, true); window.removeEventListener('mousedown', ghost, true); window.removeEventListener('mouseup', ghost, true); game.registry.get('session')?.destroy(); });
if (import.meta.env.DEV)
    (window as unknown as {
        __ropeSwing: PhaserGame;
    }).__ropeSwing = game;
