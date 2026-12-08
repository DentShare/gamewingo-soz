import { Scene, type GameObjects, type Input } from 'phaser';
import { C, S, FONT, DPR, setupCamera, applyTheme, makeButton, createGameHeader, makeLevelGrid, makeStarRow, openPauseSheet, guardBrowserBack, runFirstMoveTutorial, showRuleOnce, playSound, motionAllowed, type FirstMoveTutorial } from '@gamewingo/game-ui';
import { loadProgress, nextLevel, isUnlocked, totalStars, clearedCount } from '@gamewingo/game-progress';
import { createBoard, begin, extend, commit, cancel, undo, hint, advance, trace, completed, filled, LEVELS, type Board, type Cell } from '../core/board';
import { recordPilotLevel } from '../core/progress';
import { t, type Locale } from '../i18n';
import type { Session } from '../bridge/session';
import { paint, center, FIELD_X, FIELD_Y, WIDTH } from './painters';
import { InkAnimation } from './ink';
const loc = (s: Scene): Locale => s.registry.get('locale') ?? 'ru';
function prepare(s: Scene) { setupCamera(s); applyTheme(s); }
function text(s: Scene, x: number, y: number, v: string, size = 15, color = S.ink) { return s.add.text(x, y, v, { fontFamily: FONT, fontSize: size, color, align: 'center', wordWrap: { width: 344 } }).setOrigin(.5).setResolution(DPR); }
function back(s: Scene, fn: () => void) { const off = guardBrowserBack(fn); s.events.once('shutdown', off); }
export class Boot extends Scene {
    constructor() { super('Boot'); }
    create() { prepare(this); const session: Session = this.registry.get('session'); let proceeded = false; const go = () => { if (proceeded)
        return; proceeded = true; this.registry.set('locale', session.locale); this.scene.start('MainMenu'); }; const off = session.bridge.onApp(e => { if (e.type === 'INIT') {
        session.applyInit(e);
        this.registry.set('locale', session.locale);
        this.registry.set('theme', e.theme ?? null);
        go();
    } }); this.game.events.once('destroy', off); session.bridge.ready(); this.time.delayedCall(400, go); }
}
export class MainMenu extends Scene {
    constructor() { super('MainMenu'); }
    create() {
        prepare(this);
        const l = loc(this), p = loadProgress('paths'), n = nextLevel(p, 15), exit = () => { const session: Session = this.registry.get('session'); session.exit(); if (!session.hosted)
            window.location.assign('../'); };
        createGameHeader(this, { title: t(l, 'app.title'), onBack: exit, chips: [] });
        back(this, exit);
        text(this, 200, 78, t(l, 'prototype'), 11, S.muted);
        const g = this.add.graphics();
        g.fillStyle(C.surface).fillRoundedRect(139, 108, 122, 107, 20);
        g.lineStyle(12, C.primary).beginPath().moveTo(161, 133).lineTo(202, 133).lineTo(202, 188).lineTo(236, 188).strokePath();
        g.fillStyle(C.primary).fillCircle(161, 133, 11).fillCircle(236, 188, 11);
        g.lineStyle(12, C.accent).lineBetween(162, 163, 179, 163).lineBetween(179, 163, 179, 190);
        g.fillStyle(C.accent).fillCircle(162, 163, 10).fillCircle(179, 190, 10);
        text(this, 200, 245, t(l, 'menu.subtitle'), 25);
        text(this, 200, 283, t(l, 'menu.description'), 14, S.muted);
        text(this, 200, 324, t(l, 'menu.progress', { n: clearedCount(p), stars: totalStars(p) }), 13, S.accent);
        text(this, 200, 350, t(l, 'menu.levels'), 12, S.muted);
        const pick = (level: number) => { if (!isUnlocked(p, level))
            return; this.registry.set('level', level); this.scene.start('Game'); };
        makeLevelGrid(this, 200, 372, LEVELS.map(d => ({ n: d.n, stars: p.stars[d.n - 1] ?? 0, unlocked: isUnlocked(p, d.n), current: d.n === n })), pick, { lockedStyle: 'number' });
        makeButton(this, 200, 628, t(l, 'menu.play'), () => pick(n), { primary: true, height: 48 });
    }
}
export class Game extends Scene {
    world!: Board;
    private locale: Locale = 'ru';
    private paused = false;
    private hostPaused = false;
    private resultSent = false;
    private gesture: number | null = null;
    private last: Cell | null = null;
    private tutorial: FirstMoveTutorial | null = null;
    private sheet: ReturnType<typeof openPauseSheet> | null = null;
    private pausedTweens: Phaser.Tweens.Tween[] = [];
    private header!: ReturnType<typeof createGameHeader>;
    private field!: GameObjects.Graphics;
    private labels: GameObjects.Text[] = [];
    private rule!: GameObjects.Text;
    private coverage!: GameObjects.Text;
    private guide!: GameObjects.Text;
    private undoButton!: ReturnType<typeof makeButton>;
    private hintButton!: ReturnType<typeof makeButton>;
    private signature = '';
    private ink = new InkAnimation();
    constructor() { super('Game'); }
    create(data: {
        tutorial?: boolean;
    } = {}) {
        prepare(this);
        this.sys.settings.data = {};
        this.locale = loc(this);
        this.paused = false;
        this.hostPaused = false;
        this.resultSent = false;
        this.gesture = null;
        this.last = null;
        this.sheet = null;
        this.tutorial = null;
        this.signature = '';
        this.ink = new InkAnimation();
        this.labels = [];
        this.pausedTweens = [];
        this.world = createBoard(this.registry.get('level') ?? 1, undefined, !!data.tutorial || !this.registry.get('pathsTaught'));
        const session: Session = this.registry.get('session');
        session.beginRound();
        this.hostPaused=session.paused;
        this.header = createGameHeader(this, { title: t(this.locale, 'game.level', { n: this.world.level }), onBack: () => this.pause(), chips: ['0 / 4', '0:00'] });
        this.rule = text(this, 200, 82, t(this.locale, this.world.training ? 'tutorial.note' : 'game.rule'), 12, S.muted);
        text(this, 200, 111, t(this.locale, 'game.gold', { n: this.world.pairs.length + 2 }), 11, S.accent);
        this.field = this.add.graphics().setPosition(FIELD_X, FIELD_Y);
        this.world.pairs.forEach(p => [p.solution[0], p.solution[p.solution.length - 1]].forEach(c => { const q = center(this.world, c); this.labels.push(text(this, FIELD_X + q.x, FIELD_Y + q.y, String(p.id + 1), this.world.size > 6 ? 14 : 17, S.surface)); }));
        this.coverage = text(this, 200, 519, '', 12, S.muted);
        this.undoButton = makeButton(this, 107, 559, t(this.locale, 'game.undo'), () => { if (this.paused)
            return; this.clearInput(); if (undo(this.world)) {
            playSound('swipe');
            this.paint();
        } }, { width: 166, height: 44, fontSize: 14 });
        makeButton(this, 293, 559, t(this.locale, 'game.restart'), () => { if (!this.paused)
            this.scene.restart(); }, { width: 166, height: 44 });
        this.hintButton = makeButton(this, 200, 615, t(this.locale, 'game.hint', { n: 2 }), () => { if (this.paused)
            return; this.clearInput(); if (hint(this.world)) {
            playSound('ok');
            showRuleOnce(this, 'paths:hint', t(this.locale, 'game.hintRule'));
            this.paint();
        } }, { height: 44, fontSize: 14 });
        this.guide = text(this, 200, 670, t(this.locale, 'game.guide'), 12, S.muted).setVisible(!this.world.training);
        const point = (p: Input.Pointer) => { const q = this.cameras.main.getWorldPoint(p.x, p.y), cell = WIDTH / this.world.size; return { x: (q.x - FIELD_X) / cell, y: (q.y - FIELD_Y) / cell }; };
        const inside = (q: Cell) => q.x >= 0 && q.y >= 0 && q.x < this.world.size && q.y < this.world.size;
        const move = (p: Input.Pointer) => { if (this.gesture !== p.id || this.paused)
            return; const q = point(p); if (!inside(q)) {
            this.clearInput();
            return;
        } if (this.last) {
            for (const c of trace(this.last, q)) {
                if (!extend(this.world, c))
                    break;
            }
        } this.last = q; this.paint(); };
        const down = (p: Input.Pointer) => { if (this.paused || this.resultSent || this.gesture !== null)
            return; const q = point(p); if (inside(q) && begin(this.world, { x: Math.floor(q.x), y: Math.floor(q.y) })) {
            this.gesture = p.id;
            this.last = q;
            this.paint();
        } };
        const up = (p: Input.Pointer) => { if (this.gesture !== p.id)
            return; move(p); this.gesture = null; this.last = null; if (!this.paused && commit(this.world)) {
            playSound('ok');
            if (this.world.trainingComplete)
                this.tutorial?.done();
        } this.paint(); };
        this.input.on('pointerdown', down);
        this.input.on('pointermove', move);
        this.input.on('pointerup', up);
        const off = session.bridge.onApp(e => { if (e.type === 'PAUSE') {
            this.hostPaused = true;
            this.pause();
        } if (e.type === 'RESUME')
            this.hostPaused = false; });
        const visibility = () => { if (document.hidden)
            this.pause(); }, blur = () => this.pause(), canceled = () => { this.clearInput(); this.paint(); };
        document.addEventListener('visibilitychange', visibility);
        window.addEventListener('blur', blur);
        window.addEventListener('pointercancel', canceled);
        window.addEventListener('touchcancel', canceled);
        back(this, () => { if (this.paused) {
            this.sheet?.close();
            this.scene.start('MainMenu');
        }
        else
            this.pause(); });
        this.events.once('shutdown', () => { off(); this.sheet?.close(); this.clearInput(); this.input.off('pointerdown', down); this.input.off('pointermove', move); this.input.off('pointerup', up); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('blur', blur); window.removeEventListener('pointercancel', canceled); window.removeEventListener('touchcancel', canceled); });
        if (this.world.training) {
            this.header.setMetricsVisible(false);
            this.tutorial = runFirstMoveTutorial(this, { locale: this.locale, text: t(this.locale, 'tutorial.firstMove'), veilAlpha: .25, targets: () => [{ x: FIELD_X, y: FIELD_Y, w: WIDTH, h: WIDTH }], onDone: () => { if (!this.world.training)
                    return; this.registry.set('pathsTaught', true); this.world = createBoard(this.world.level, this.world.seed); this.ink = new InkAnimation(); this.clearInput(); this.header.setMetricsVisible(true); this.rule.setText(t(this.locale, 'game.rule')); this.guide.setVisible(true); session.start(); this.paint(); } });
        }
        else
            session.start();
        this.paint();
        if(session.paused||document.hidden)this.pause();
    }
    private clearInput() {
        const draft=!!this.world.gesture;
        cancel(this.world);this.gesture=null;this.last=null;
        if(draft)this.ink.reset(this.world);
        if(this.field?.active&&this.scene.isActive())this.paint();
    }
    private pause() { if (this.paused || this.resultSent)
        return; this.clearInput(); this.paused = true; this.world.paused = true; this.pausedTweens = this.tweens.getTweens(); this.pausedTweens.forEach(v => v.pause()); this.sheet = openPauseSheet(this, { locale: this.locale, kind: 'level', summary: t(this.locale, 'pause.summary', { level: this.world.level, moves: this.world.moves }), sound: { on: t(this.locale, 'sound.on'), off: t(this.locale, 'sound.off') }, onResume: () => { this.sheet = null; if (this.hostPaused || document.hidden) {
            this.paused = false;
            this.pause();
            return;
        } this.clearInput(); this.paused = false; this.world.paused = false; this.pausedTweens.forEach(v => v.resume()); this.pausedTweens = []; }, onRestart: () => this.scene.restart(), onExit: () => this.scene.start('MainMenu'), onHowto: () => this.scene.restart({ tutorial: true }) }); }
    update(_t: number, delta: number) {
        if(this.paused||this.resultSent)return;
        advance(this.world,delta);this.ink.sync(this.world,this.last);this.ink.advance(delta,!motionAllowed());this.paint();
        if(this.world.ended&&this.ink.settled)this.endGame();
    }
    endGame() { if (this.resultSent || this.world.training)
        return; this.world.ended ??= 'abandoned'; this.resultSent = true; this.clearInput(); (this.registry.get('session') as Session).finish(this.world); this.scene.start('GameOver', { world: this.world }); }
    private paint() { const s = this.world, seconds = Math.floor(s.elapsedMs / 1000), chips = [`${completed(s)} / ${s.pairs.length}`, `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`]; if (this.signature !== chips.join('|')) {
        this.signature = chips.join('|');
        this.header.setChips(chips);
    } this.ink.sync(s,this.last);if(!motionAllowed())this.ink.advance(0,true);paint(this.field,s,this.ink); this.coverage.setText(t(this.locale, 'game.coverage', { n: Math.round(filled(s) / (s.size * s.size) * 100), moves: s.moves })); this.undoButton.root.setAlpha(s.previous && !s.training ? 1 : .45); this.hintButton.setLabel(t(this.locale, 'game.hint', { n: 2 - s.hintsUsed })); this.hintButton.root.setAlpha(!s.training && s.hintsUsed < 2 ? 1 : .45); }
}
export class GameOver extends Scene {
    constructor() { super('GameOver'); }
    create({ world }: {
        world: Board;
    }) { prepare(this); const l = loc(this), menu = () => this.scene.start('MainMenu'), won = world.ended === 'win', earned = recordPilotLevel(world); createGameHeader(this, { title: t(l, 'game.level', { n: world.level }), onBack: menu, chips: [] }); back(this, menu); playSound(won ? 'win' : 'lose'); text(this, 200, 78, t(l, 'prototype'), 11, S.muted); text(this, 200, 170, t(l, `result.${world.ended}`), 25); makeStarRow(this, 200, 249, earned, 30); text(this, 200, 321, t(l, 'result.stats', { moves: world.moves, hints: world.hintsUsed }), 15, S.muted); text(this, 200, 386, t(l, won && earned < 3 ? 'result.near' : won && world.level === 15 ? 'result.complete' : 'game.gold', { n: won && earned < 3 ? world.moves + world.hintsUsed * 2 - world.pairs.length - 2 : world.pairs.length + 2 }), 15, S.accent); text(this, 200, 451, t(l, 'result.notice'), 13, S.muted); const more = won && world.level < 15; makeButton(this, 200, 540, t(l, more ? 'result.next' : 'result.retry', { n: world.level + 1 }), () => { this.registry.set('level', more ? world.level + 1 : world.level); this.scene.start('Game'); }, { primary: true, height: 48 }); makeButton(this, 200, 598, t(l, 'result.menu'), menu, { height: 44 }); }
}
