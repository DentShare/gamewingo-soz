import { AUTO, CANVAS, Game as PhaserGame, Scale, Scene, type Input, type GameObjects } from 'phaser';
import { C, S, FONT, DPR, VIEW_H, VIEW_TOP, VIEW_BOTTOM, installAudioUnlock, preferredLocale, setupCamera, applyTheme, createGameHeader, makeButton, makeLevelGrid, makeStarRow, guardBrowserBack, getBackHandler, openPauseSheet, runFirstMoveTutorial, playSound, type FirstMoveTutorial } from '@gamewingo/game-ui';
import { createBridge } from '@gamewingo/game-bridge';
import { makeSoundToggle, isMuted } from '@gamewingo/game-ui';
import { loadProgress, nextLevel, isUnlocked, clearedCount, totalStars } from '@gamewingo/game-progress';
import { advance, send, recordPilot, earnedStars, MAX_MS, type Base, type Engine, type Gesture } from './core';
export interface PilotOptions<W extends Base> {
    localMatch?: {
        create: () => W;
        balance: () => string;
        result: (world:W,locale:string) => {title:string;details:string;notice:string};
    };
    canvas?: boolean;
    review?: boolean;
    soundControl?: boolean;
    feedback?: (world: W) => void;
    menuNote?: (locale:string) => string;
    resultNotice?: (world:W,locale:string) => string;
    slug: string;
    handle: string;
    engine: Engine<W>;
    ru: Record<string, string>;
    uz: Record<string, string>;
}
export const FIELD = { x: 20, y: 142, w: 360, h: 472 };
export function startPilot<W extends Base>(o: PilotOptions<W>) {
    const bridge = createBridge(), session = { locale: preferredLocale(), sessionId: o.slug + '-pilot', hosted: false, paused: false };
    const requested = Number(new URLSearchParams(location.search).get('previewLevel'));
    let review = !!(import.meta.env.DEV && o.review && Number.isInteger(requested) && requested >= 1 && requested <= 15);
    let started = false, finished = false, localMode=false;
    const newWorld=(level:number)=>localMode&&o.localMatch?o.localMatch.create():o.engine.create(level);
    let game: PhaserGame;
    const t = (key: string, p: Record<string, string | number> = {}) => ((session.locale === 'uz' ? o.uz : o.ru)[key] ?? o.ru[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(p[k] ?? `{${k}}`));
    const globalOff = bridge.onApp(e => { if (e.type === 'INIT') {
        session.locale = e.locale === 'uz' ? 'uz' : 'ru';
        session.sessionId = e.sessionId;
        session.hosted = true;
        game.registry.set('locale', session.locale);
        game.registry.set('theme', e.theme ?? null);
    } if (e.type === 'PAUSE')
        session.paused = true; if (e.type === 'RESUME')
        session.paused = false; });
    const prepare = (s: Scene) => { setupCamera(s); applyTheme(s); };
    const text = (s: Scene, x: number, y: number, v: string, size = 15, color = S.ink) => s.add.text(x, y, v, { fontFamily: FONT, fontSize: size, color, align: 'center', wordWrap: { width: 344 } }).setOrigin(.5).setResolution(DPR);
    const back = (s: Scene, fn: () => void) => { const off = guardBrowserBack(fn); s.events.once('shutdown', off); };
    const makeHeader = (s:Scene,options:Parameters<typeof createGameHeader>[1]) => {
        const header=createGameHeader(s,options);
        // Canvas ignores gradient commands; use the brand's primary fill.
        if(o.canvas)(header.root.list[0] as GameObjects.Graphics).clear().fillStyle(C.primary,1).fillRect(0,VIEW_TOP,400,56-VIEW_TOP);
        return header;
    };
    const start = () => { if (started)
        return; started = true; if (!review&&!localMode) bridge.start(session.sessionId); };
    class Boot extends Scene {
        constructor() { super('Boot'); }
        create() { prepare(this); let done = false; const go = () => { if (done)
            return; done = true; if (session.hosted) review = false; if (review) { this.registry.set('level', requested); this.registry.set('pilotTaught', true); this.scene.start('Game'); } else this.scene.start('MainMenu'); }; const off = bridge.onApp(e => { if (e.type === 'INIT')
            go(); }); this.events.once('shutdown', off); bridge.ready(); this.time.delayedCall(400, go); }
    }
    class MainMenu extends Scene {
        constructor() { super('MainMenu'); }
        create() {
            prepare(this);
            const p = loadProgress(o.slug), n = review ? (this.registry.get('level') ?? requested) : nextLevel(p, 15), exit = () => { bridge.exit(session.sessionId); if (!session.hosted)
                window.location.assign(import.meta.env.DEV?'http://127.0.0.1:4203/':'../'); };
            makeHeader(this, { title: t('app.title'), onBack: exit, chips: [] });
            back(this, exit);
            if(o.soundControl) makeSoundToggle(this,200,78,{on:t('sound.on'),off:t('sound.off')},180);
            else text(this, 200, 78, t(review ? 'preview' : 'prototype'), 11, S.muted);
            const preview = o.engine.create(n),g=this.add.graphics().setPosition(o.localMatch?128:119,106).setScale(o.localMatch?.4:.45);
            o.engine.step(preview, .35);
            o.engine.draw(g, preview);
            text(this, 200, o.localMatch?322:347, t('menu.description'), 14, S.muted);
            if(o.menuNote)text(this,200,374,o.menuNote(session.locale),11,S.accent);
            text(this, 200, o.localMatch?378:397, t('menu.progress', { n: clearedCount(p), stars: totalStars(p) }), 13, S.accent);
            const pick = (level: number) => { if (!review && !isUnlocked(p, level))
                return; localMode=false;this.registry.set('level', level); this.scene.start('Game'); };
            makeLevelGrid(this, 200, o.localMatch?402:430, Array.from({ length: 15 }, (_, i) => ({ n: i + 1, stars: p.stars[i] ?? 0, unlocked: review || isUnlocked(p, i + 1), current: i + 1 === n })), pick, { lockedStyle: 'number' });
            if(o.localMatch){makeButton(this,200,630,t('local.play'),()=>{localMode=true;this.registry.set('pilotTaught',true);this.scene.start('Game');},{height:40});text(this,200,352,t('local.balance')+' '+o.localMatch.balance(),11,S.accent);}
            makeButton(this, 200, 677, t('menu.play'), () => pick(n), { primary: true, height: 48 });
        }
    }
    class Game extends Scene {
        world!: W;
        paused = false;
        private hostPaused = false;
        private resultSent = false;
        private pointer: number | null = null;
        private drawn!: GameObjects.Graphics;
        private labels: GameObjects.Text[] = [];
        private labelStyles: string[] = [];
        private headerSignature = '';
        private status!: GameObjects.Text;
        private soundControl?: ReturnType<typeof makeSoundToggle>;
        private header!: ReturnType<typeof createGameHeader>;
        private sheet: ReturnType<typeof openPauseSheet> | null = null;
        private tutorial: FirstMoveTutorial | null = null;
        private pausedTweens: Phaser.Tweens.Tween[] = [];
        constructor() { super('Game'); }
        create(data: {
            tutorial?: boolean;
        } = {}) {
            prepare(this);
            this.sys.settings.data = {};
            this.paused = false;
            this.hostPaused = session.paused;
            this.resultSent = false;
            this.pointer = null;
            this.sheet = null;
            this.tutorial = null;
            this.labels = [];
            this.labelStyles = [];
            this.headerSignature = '';
            this.pausedTweens = [];
            started = false;
            finished = false;
            this.world = newWorld(this.registry.get('level') ?? 1);
            this.world.training = !!data.tutorial || !this.registry.get('pilotTaught');
            this.header = makeHeader(this, { title: localMode?t('local.title'):t('game.level', { n: this.world.level }), onBack: () => this.pause(), chips: ['0 / 99', '2:00'] });
            text(this, 200, 86, t(localMode?'local.rule':'game.rule'), 13, S.muted);
            text(this, 200, 119, t(localMode?'local.goal':'game.gold'), 11, S.accent);
            this.drawn=this.add.graphics().setPosition(FIELD.x,FIELD.y).setDepth(-2);
            const cover = this.add.graphics().setDepth(-1), bg = this.cameras.main.backgroundColor;
            cover.fillStyle(bg.alpha ? bg.color : C.bg, 1).fillRect(0, VIEW_TOP, 400, FIELD.y - VIEW_TOP).fillRect(0, FIELD.y + FIELD.h, 400, VIEW_BOTTOM - FIELD.y - FIELD.h).fillRect(0, FIELD.y, FIELD.x, FIELD.h).fillRect(FIELD.x + FIELD.w, FIELD.y, 400 - FIELD.x - FIELD.w, FIELD.h);
            this.status = text(this, 200, 643, '', 14, S.accent);
            if(o.soundControl) this.soundControl=makeSoundToggle(this,200,686,{on:t('sound.on'),off:t('sound.off')},180);
            else text(this, 200, 686, t(review ? 'preview' : 'prototype'), 11, S.muted);
            const position = (p: Input.Pointer) => { const q = this.cameras.main.getWorldPoint(p.x, p.y); return { x: q.x - FIELD.x, y: q.y - FIELD.y }; }, inside = (q: {
                x: number;
                y: number;
            }) => q.x >= 0 && q.x <= FIELD.w && q.y >= 0 && q.y <= FIELD.h;
            const down = (p: Input.Pointer) => { const q = position(p); if (this.paused || this.resultSent || this.pointer !== null || !inside(q) || (this.tutorial?.active && q.y + FIELD.y >= this.tutorial.barTop - 4))
                return; this.pointer = p.id; this.dispatch({ phase: 'down', ...q }); };
            const move = (p: Input.Pointer) => { if (this.pointer !== p.id || this.paused)
                return; this.dispatch({ phase: 'move', ...position(p) }); };
            const up = (p: Input.Pointer) => { if (this.pointer !== p.id)
                return; this.pointer = null; this.dispatch({ phase: 'up', ...position(p) }); };
            this.input.on('pointerdown', down);
            this.input.on('pointermove', move);
            this.input.on('pointerup', up);
            this.input.on('pointerupoutside', up);
            const off = bridge.onApp(e => { if (e.type === 'PAUSE') {
                this.hostPaused = true;
                this.pause();
            } if (e.type === 'RESUME')
                this.hostPaused = false; }), hidden = () => { if (document.hidden)
                this.pause(); }, blur = () => this.pause(), cancel = () => this.clearInput();
            document.addEventListener('visibilitychange', hidden);
            window.addEventListener('blur', blur);
            window.addEventListener('touchcancel', cancel);
            window.addEventListener('pointercancel', cancel);
            back(this, () => { if (this.paused) {
                this.sheet?.close();
                this.scene.start('MainMenu');
            }
            else
                this.pause(); });
            this.events.once('shutdown', () => { off(); this.sheet?.close(); this.clearInput(); this.input.off('pointerdown', down); this.input.off('pointermove', move); this.input.off('pointerup', up); this.input.off('pointerupoutside', up); document.removeEventListener('visibilitychange', hidden); window.removeEventListener('blur', blur); window.removeEventListener('touchcancel', cancel); window.removeEventListener('pointercancel', cancel); });
            if (this.world.training) {
                this.header.setMetricsVisible(false);
                this.tutorial = runFirstMoveTutorial(this, { locale: session.locale, text: t('game.rule'), veilAlpha: .12, barTop: h => VIEW_BOTTOM - h - 12, targets: () => [{ ...FIELD }], onDone: () => { if (!this.world.training)
                        return; this.clearInput(); this.registry.set('pilotTaught', true); this.world = newWorld(this.world.level); this.header.setMetricsVisible(true); start(); this.paint(); } });
            }
            else
                start();
            this.paint();
            if (session.paused || document.hidden)
                this.pause();
        }
        private clearInput() { this.pointer = null; if (this.world)
            o.engine.cancel(this.world); }
        private dispatch(p: Gesture) { const errors = this.world.errors, score = this.world.score; send(o.engine, this.world, p); if (this.world.errors > errors)
            playSound('wrong');
        else if (this.world.score > score)
            playSound('ok'); }
        private pause() { if (this.paused || this.resultSent)
            return; this.clearInput(); this.paused = true; this.world.paused = true; this.pausedTweens = this.tweens.getTweens(); this.pausedTweens.forEach(v => v.pause()); this.sheet = openPauseSheet(this, { locale: session.locale, kind: 'level', summary: t('pause.summary', { n: this.world.level }), sound: { on: t('sound.on'), off: t('sound.off') }, onResume: () => { this.sheet = null; if (this.hostPaused || document.hidden) {
                this.paused = false;
                this.pause();
                return;
            } this.clearInput(); this.paused = false; this.world.paused = false; this.pausedTweens.forEach(v => v.resume()); this.pausedTweens = []; }, onRestart: () => this.scene.restart(), onExit: () => this.scene.start('MainMenu'), onHowto: () => this.scene.restart({ tutorial: true }) }); }
        update(_time: number, delta: number) { if (this.paused || this.resultSent)
            return; const errors = this.world.errors, score = this.world.score; advance(o.engine, this.world, delta); if (this.world.errors > errors)
            playSound('wrong');
        else if (!o.feedback && this.world.score > score)
            playSound('ok'); if (this.world.training && this.world.actions > 0)
            this.tutorial?.done();
        else if(this.world.training&&this.world.ended){this.clearInput();this.world=newWorld(this.world.level);this.world.training=true;}
        o.feedback?.(this.world);
        this.soundControl?.setText(t(isMuted()?'sound.off':'sound.on'));
        this.paint(); if (this.world.ended && !this.world.training)
            this.endGame(); }
        private paint() { this.drawn.clear();o.engine.draw(this.drawn,this.world); const items = o.engine.labels(this.world); items.forEach((label, i) => { const obj = this.labels[i] ?? (this.labels[i] = text(this, 0, 0, '', 15)), size = label.size ?? 15, color = label.color === undefined ? S.ink : '#' + label.color.toString(16).padStart(6, '0'), style = `${size}:${color}`; obj.setPosition(FIELD.x + label.x, FIELD.y + label.y).setVisible(true); if (obj.text !== (label.key ? t(label.key) : label.value))
            obj.setText(label.key ? t(label.key) : label.value); if (this.labelStyles[i] !== style) {
            obj.setFontSize(size).setColor(color);
            this.labelStyles[i] = style;
        } }); this.labels.slice(items.length).forEach(v => v.setVisible(false)); const [value, total] = o.engine.progress(this.world), seconds = Math.ceil(((this.world.durationLimitMs??MAX_MS) - this.world.elapsedMs) / 1000), chips = [`${Math.floor(value)} / ${total}`, `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`], signature = chips.join('|'); if (signature !== this.headerSignature) {
            this.headerSignature = signature;
            this.header.setChips(chips);
        } const status = t('game.status', { errors: this.world.errors, score: this.world.score }); if (this.status.text !== status) this.status.setText(status); }
        endGame() { if (this.resultSent || this.world.training)
            return; this.world.ended ??= 'abandoned'; this.resultSent = true; this.clearInput(); if (started && !finished && !review && !localMode) {
            finished = true;
            bridge.gameOver(this.world.score, session.sessionId, Math.round(this.world.elapsedMs));
            bridge.track(o.slug.replace(/-/g, '_') + '_prototype_finished', { level: this.world.level, errors: this.world.errors, actions: this.world.actions, cleared: this.world.ended === 'win' });
        } this.scene.start('GameOver', { world: this.world }); }
    }
    class GameOver extends Scene {
        constructor() { super('GameOver'); }
        create({ world }: {
            world: W;
        }) { prepare(this);
            if(localMode&&o.localMatch){
                const result=o.localMatch.result(world,session.locale),menu=()=>this.scene.start('MainMenu');
                makeHeader(this,{title:t('local.title'),onBack:menu,chips:[]});back(this,menu);
                playSound(world.ended==='time'?'tap':'win');
                text(this,200,170,result.title,27);
                text(this,200,270,result.details,19);
                text(this,200,390,result.notice,14,S.muted);
                text(this,200,470,t('local.balance')+' '+o.localMatch.balance(),15,S.accent);
                makeButton(this,200,548,t('local.again'),()=>this.scene.start('Game'),{primary:true,height:48});
                makeButton(this,200,610,t('result.menu'),menu,{height:44});return;
            }
            const won = world.ended === 'win', stars = review ? earnedStars(world) : recordPilot(o.slug, world), menu = () => this.scene.start('MainMenu'); makeHeader(this, { title: t('game.level', { n: world.level }), onBack: menu, chips: [] }); back(this, menu); playSound(won ? 'win' : 'lose'); text(this, 200, 90, t(review ? 'preview' : 'prototype'), 11, S.muted); text(this, 200, 178, t(won ? 'result.win' : 'result.lose'), 28); makeStarRow(this, 200, 262, stars, 30); text(this, 200, 354, t('result.stats', { score: world.score, errors: world.errors }), 16, S.muted); text(this, 200, 432, review?t('preview'):o.resultNotice?.(world,session.locale)??t('result.notice'), 13, S.muted); const more = won && world.level < 15; makeButton(this, 200, 548, t(more ? 'result.next' : 'result.retry', { n: world.level + 1 }), () => { this.registry.set('level', more ? world.level + 1 : world.level); this.scene.start('Game'); }, { primary: true, height: 48 }); makeButton(this, 200, 610, t('result.menu'), menu, { height: 44 }); }
    }
    installAudioUnlock();
    game = new PhaserGame({ type: o.canvas?CANVAS:AUTO, parent: 'game-container', backgroundColor: C.bg, disableContextMenu: true, scale: { mode: Scale.FIT, autoCenter: Scale.CENTER_BOTH, width: 400 * DPR, height: VIEW_H * DPR }, input: { activePointers: 2, touch: { capture: false } }, render: { antialias: true }, scene: [Boot, MainMenu, Game, GameOver] });
    const fatal = (e: ErrorEvent) => bridge.error(e.message), escape = (e: KeyboardEvent) => { if (e.key === 'Escape') {
        e.preventDefault();
        getBackHandler()?.();
    } };
    let lastTouch = -Infinity;
    const touchEnd = () => lastTouch = performance.now(), ghost = (e: MouseEvent) => { const cap = (e as MouseEvent & {
        sourceCapabilities?: {
            firesTouchEvents?: boolean;
        };
    }).sourceCapabilities; if (e.target === game.canvas && (cap?.firesTouchEvents || (!cap && performance.now() - lastTouch < 800)))
        e.stopImmediatePropagation(); };
    window.addEventListener('error', fatal);
    window.addEventListener('keydown', escape);
    window.addEventListener('touchend', touchEnd, true);
    window.addEventListener('mousedown', ghost, true);
    window.addEventListener('mouseup', ghost, true);
    game.events.once('destroy', () => { globalOff(); bridge.destroy(); window.removeEventListener('error', fatal); window.removeEventListener('keydown', escape); window.removeEventListener('touchend', touchEnd, true); window.removeEventListener('mousedown', ghost, true); window.removeEventListener('mouseup', ghost, true); });
    if (import.meta.env.DEV)
        (window as unknown as Record<string, unknown>)[o.handle] = game;
    return game;
}
