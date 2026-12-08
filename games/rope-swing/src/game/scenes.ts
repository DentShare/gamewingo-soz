import { Scene, type Input, type GameObjects } from 'phaser';
import { C, S, FONT, DPR, VIEW_TOP, VIEW_BOTTOM, setupCamera, applyTheme, createGameHeader as sharedHeader, makeButton, makeLevelGrid, makeStarRow, guardBrowserBack, openPauseSheet, runFirstMoveTutorial, showRuleOnce, playSound, type FirstMoveTutorial } from '@gamewingo/game-ui';
import { loadProgress, nextLevel, isUnlocked, clearedCount, totalStars } from '@gamewingo/game-progress';
import { createWorld, hold, release, cancel, candidate, advance, stars, MAX_MS, type World } from '../core/world';
import { LEVELS } from '../core/levels';
import { recordPilotLevel } from '../core/progress';
import { t, type Locale } from '../i18n';
import type { Session } from '../bridge/session';
import { FIELD, FlightVisual, paint, icon, frame } from './painters';
function prepare(s: Scene) { setupCamera(s); applyTheme(s); }
function createGameHeader(s: Scene, options: Parameters<typeof sharedHeader>[1]) {
    const h = sharedHeader(s, options);
    (h.root.list[0] as GameObjects.Graphics).clear().fillStyle(C.primary,1).fillRect(0,VIEW_TOP,400,56-VIEW_TOP);
    return h;
}
const loc = (s: Scene): Locale => s.registry.get('locale') ?? 'ru';
function text(s: Scene, x: number, y: number, value: string, size = 15, color = S.ink) { return s.add.text(x, y, value, { fontFamily: FONT, fontSize: size, color, align: 'center', wordWrap: { width: 344 } }).setOrigin(.5).setResolution(DPR); }
function back(s: Scene, fn: () => void) { const off = guardBrowserBack(fn); s.events.once('shutdown', off); }
export class Boot extends Scene {
    constructor() { super('Boot'); }
    create() { prepare(this); const session: Session = this.registry.get('session'); let proceeded = false; const go = () => { if (proceeded)
        return; proceeded = true; this.registry.set('locale', session.locale);
        if (import.meta.env.DEV) {
            const requested = Number(new URLSearchParams(location.search).get('previewLevel'));
            if (Number.isInteger(requested) && requested >= 1 && requested <= LEVELS.length) {
                this.registry.set('ropePreview', true); this.registry.set('level', requested);
                this.registry.set('ropeChapter',Math.floor((requested-1)/5)); this.registry.set('ropeTaught',true);
            }
        }
        this.scene.start('MainMenu'); }; const off = session.bridge.onApp(e => { if (e.type === 'INIT') {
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
        const l = loc(this), p = loadProgress('rope-swing'), preview = !!this.registry.get('ropePreview'), n = preview ? (this.registry.get('level') ?? 1) : nextLevel(p, LEVELS.length), chapter = this.registry.get('ropeChapter') ?? Math.floor((n - 1) / 5);
        const exit = () => { const session: Session = this.registry.get('session'); session.exit(); if (!session.hosted)
            window.location.assign(import.meta.env.DEV ? 'http://127.0.0.1:4203/' : '../'); };
        createGameHeader(this, { title: t(l, 'app.title'), onBack: exit, chips: [] });
        back(this, exit);
        text(this, 200, 78, t(l, preview ? 'preview' : 'prototype'), 11, S.muted);
        icon(this.add.graphics(), n);
        text(this, 200, 247, t(l, 'menu.subtitle'), 24);
        text(this, 200, 295, t(l, 'menu.description'), 14, S.muted);
        text(this, 200, 339, t(l, 'menu.progress', { n: clearedCount(p), stars: totalStars(p) }), 13, S.accent);
        text(this, 200, 378, t(l, `chapter.${chapter}`), 20, S.accent);
        text(this, 200, 416, t(l, `chapterHint.${chapter}`), 12, S.muted);
        const change = (d: number) => { this.registry.set('ropeChapter', (chapter + d + 6) % 6); this.scene.restart(); };
        makeButton(this, 53, 378, '‹', () => change(-1), {width:44,height:44});
        makeButton(this, 347, 378, '›', () => change(1), {width:44,height:44});
        text(this, 200, 457, t(l, 'menu.levels'), 12, S.muted);
        const pick = (level: number) => { if (!preview && !isUnlocked(p, level))
            return; this.registry.set('level', level); this.scene.start('Game'); };
        makeLevelGrid(this, 200, 482, LEVELS.slice(chapter*5,chapter*5+5).map(d => ({ n: d.n, stars: p.stars[d.n - 1] ?? 0, unlocked: preview || isUnlocked(p, d.n), current: d.n === n })), pick, { lockedStyle: 'number' });
        text(this, 200, 566, t(l,'menu.chapter',{n:chapter+1}),12,S.muted);
        makeButton(this, 200, 642, t(l, 'menu.play'), () => pick(n), { primary: true, height: 48 });
    }
}
export class Game extends Scene {
    world!: World;
    private locale: Locale = 'ru';
    private paused = false;
    private hostPaused = false;
    private resultSent = false;
    private gesture: number | null = null;
    private finishMs = 0;
    private visual = new FlightVisual();
    private sheet: ReturnType<typeof openPauseSheet> | null = null;
    private tutorial: FirstMoveTutorial | null = null;
    private pausedTweens: Phaser.Tweens.Tween[] = [];
    private header!: ReturnType<typeof createGameHeader>;
    private field!: GameObjects.Graphics;
    private rule!: GameObjects.Text;
    private status!: GameObjects.Text;
    private hint!: GameObjects.Text;
    private control!: GameObjects.Text;
    private signature = '';
    constructor() { super('Game'); }
    create(data: {
        tutorial?: boolean;
    } = {}) {
        prepare(this);
        this.sys.settings.data = {};
        this.locale = loc(this);
        this.paused = false;
        this.resultSent = false;
        this.gesture = null;
        this.finishMs = 0;
        this.visual = new FlightVisual();
        this.sheet = null;
        this.tutorial = null;
        this.pausedTweens = [];
        this.signature = '';
        this.world = createWorld(this.registry.get('level') ?? 1, !!data.tutorial || !this.registry.get('ropeTaught'));
        const session: Session = this.registry.get('session');
        session.beginRound();
        this.hostPaused = session.paused;
        this.header = createGameHeader(this, { title: t(this.locale, 'game.level', { n: this.world.level }), onBack: () => this.pause(), chips: ['0 / 10', '2:00'] });
        this.rule = text(this, 200, 83, t(this.locale, this.world.training ? 'tutorial.note' : 'game.rule'), 12, S.muted);
        text(this, 200, 112, t(this.locale, 'game.gold'), 11, S.accent);
        this.field = this.add.graphics().setDepth(-2);
        const background = this.cameras.main.backgroundColor;
        frame(this.add.graphics().setDepth(-1), background.alpha ? background.color : C.bg);
        this.status = text(this, 200, 637, '', 13, S.accent);
        this.control = text(this, 200, 667, '', 12);
        this.hint = text(this, 200, 696, t(this.locale, `chapterHint.${this.world.config.chapter}`), 11, S.muted);
        const point = (p: Input.Pointer) => this.cameras.main.getWorldPoint(p.x, p.y), inside = (p: {
            x: number;
            y: number;
        }) => p.x >= FIELD.x && p.x <= FIELD.x + FIELD.w && p.y >= FIELD.y && p.y <= FIELD.y + FIELD.h;
        const down = (p: Input.Pointer) => { const q = point(p); if (this.paused || this.resultSent || this.world.ended || this.gesture !== null || !inside(q) || (this.tutorial?.active && q.y >= this.tutorial.barTop - 4))
            return; this.gesture = p.id; if (hold(this.world))
            playSound('swipe'); };
        const up = (p: Input.Pointer) => { if (this.gesture !== p.id)
            return; this.gesture = null; release(this.world); };
        this.input.on('pointerdown', down);
        this.input.on('pointerup', up);
        this.input.on('pointerupoutside', up);
        const off = session.bridge.onApp(e => { if (e.type === 'PAUSE') {
            this.hostPaused = true;
            this.pause();
        } if (e.type === 'RESUME')
            this.hostPaused = false; });
        const visibility = () => { if (document.hidden)
            this.pause(); }, blur = () => this.pause(), cancelGesture = () => this.clearInput();
        document.addEventListener('visibilitychange', visibility);
        window.addEventListener('blur', blur);
        window.addEventListener('pointercancel', cancelGesture);
        window.addEventListener('touchcancel', cancelGesture);
        back(this, () => { if (this.paused) {
            this.sheet?.close();
            this.scene.start('MainMenu');
        }
        else
            this.pause(); });
        this.events.once('shutdown', () => { off(); this.sheet?.close(); this.clearInput(); this.input.off('pointerdown', down); this.input.off('pointerup', up); this.input.off('pointerupoutside', up); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('blur', blur); window.removeEventListener('pointercancel', cancelGesture); window.removeEventListener('touchcancel', cancelGesture); });
        if (this.world.training) {
            this.header.setMetricsVisible(false);
            this.tutorial = runFirstMoveTutorial(this, { locale: this.locale, text: t(this.locale, 'tutorial.firstMove'), veilAlpha: .15, barTop: h => Math.min(618, VIEW_BOTTOM - h - 12), targets: () => [{ x: FIELD.x, y: FIELD.y, w: FIELD.w, h: FIELD.h }], onDone: () => { if (!this.world.training)
                    return; this.registry.set('ropeTaught', true); this.clearInput(); this.world = createWorld(this.world.level); this.visual = new FlightVisual(); this.header.setMetricsVisible(true); this.rule.setText(t(this.locale, 'game.rule')); session.start(); this.paint(); } });
        }
        else
            session.start();
        this.paint();
        if (session.paused || document.hidden)
            this.pause();
    }
    private clearInput() { this.gesture = null; if (this.world)
        cancel(this.world); }
    private pause() { if (this.paused || this.resultSent)
        return; this.clearInput(); this.paused = true; this.world.paused = true; this.pausedTweens = this.tweens.getTweens(); this.pausedTweens.forEach(v => v.pause()); this.sheet = openPauseSheet(this, { locale: this.locale, kind: 'level', summary: t(this.locale, 'pause.summary', { level: this.world.level, passed: this.world.passed, total: this.world.anchors.length }), sound: { on: t(this.locale, 'sound.on'), off: t(this.locale, 'sound.off') }, onResume: () => { this.sheet = null; if (this.hostPaused || document.hidden) {
            this.paused = false;
            this.pause();
            return;
        } this.clearInput(); this.paused = false; this.world.paused = false; this.pausedTweens.forEach(v => v.resume()); this.pausedTweens = []; }, onRestart: () => this.scene.restart(), onExit: () => this.scene.start('MainMenu'), onHowto: () => this.scene.restart({ tutorial: true }) }); }
    update(_time: number, delta: number) {
        if (this.paused || this.resultSent)
            return;
        const events = advance(this.world, delta);
        if (events.includes('fall')) {
            playSound('wrong');
            if (!this.world.training)
                showRuleOnce(this, 'rope-swing:fall', t(this.locale, 'game.fall'), { y: 580 });
        }
        else if (events.includes('gem') || events.includes('pass'))
            playSound('ok');
        else if (events.includes('grab') || events.includes('bounce'))
            playSound('swipe');
        if (this.world.trainingComplete)
            this.tutorial?.done();
        this.visual.advance(this.world, delta);
        this.paint();
        if (this.world.ended) {
            this.finishMs += Math.min(100, delta);
            if (this.finishMs >= (this.world.ended === 'win' ? 900 : 400))
                this.endGame();
        }
    }
    endGame() { if (this.resultSent || this.world.training)
        return; this.world.ended ??= 'abandoned'; this.resultSent = true; this.clearInput(); (this.registry.get('session') as Session).finish(this.world); this.scene.start('GameOver', { world: this.world }); }
    private paint() { const s = this.world, seconds = Math.ceil((MAX_MS - s.elapsedMs) / 1000), chips = [`${s.passed} / ${s.anchors.length}`, `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`]; if (chips.join('|') !== this.signature) {
        this.signature = chips.join('|');
        this.header.setChips(chips);
    } paint(this.field, s, this.visual);
        const status = t(this.locale, 'game.status', { lives: s.lives, gems: s.gems.filter(g => g.collected).length }),
            control = t(this.locale, !s.started ? 'game.start' : s.rope && s.anchors[s.rope.id].fragile ? 'game.fragile' : s.rope ? 'game.hold' : candidate(s) ? 'game.ready' : 'game.air');
        if(this.status.text!==status)this.status.setText(status);
        if(this.control.text!==control)this.control.setText(control);
        this.status.setVisible(!s.training); this.control.setVisible(!s.training); this.hint.setVisible(!s.training);
    }
}
export class GameOver extends Scene {
    constructor() { super('GameOver'); }
    create({ world }: {
        world: World;
    }) {
        prepare(this);
        const l = loc(this), preview = !!this.registry.get('ropePreview'), menu = () => {
            this.registry.set('ropeChapter',Math.floor((world.level-1)/5)); this.scene.start('MainMenu');
        }, won = world.ended === 'win', earned = preview ? stars(world) : recordPilotLevel(world);
        createGameHeader(this, {title:t(l,'game.level',{n:world.level}),onBack:menu,chips:[]});
        back(this,menu); playSound(won?'win':'lose');
        text(this,200,78,t(l,preview?'preview':'prototype'),11,S.muted);
        text(this,200,169,t(l,`result.${world.ended}`),27);
        makeStarRow(this,200,245,earned,30);
        text(this,200,326,t(l,'result.stats',{passed:world.passed,errors:world.errors,gems:world.gems.filter(g=>g.collected).length}),15,S.muted);
        text(this,200,400,t(l,won&&world.level===LEVELS.length?'result.complete':earned>0&&earned<3?'result.near':'game.gold'),14,S.accent);
        text(this,200,463,t(l,preview?'preview':'result.notice'),13,S.muted);
        const more=won&&world.level<LEVELS.length;
        makeButton(this,200,549,t(l,more?'result.next':'result.retry',{n:world.level+1}),()=>{
            this.registry.set('level',more?world.level+1:world.level);this.scene.start('Game');
        },{primary:true,height:48});
        makeButton(this,200,610,t(l,'result.menu'),menu,{height:44});
    }
}
