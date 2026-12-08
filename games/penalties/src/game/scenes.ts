import { Scene, type GameObjects, type Input } from 'phaser';
import { S, FONT, DPR, VIEW_BOTTOM, setupCamera, applyTheme, makeButton, createGameHeader, makeRecordBadge, makeChallengeList, openPauseSheet, guardBrowserBack, runFirstMoveTutorial, playSound, type FirstMoveTutorial } from '@gamewingo/game-ui';
import { challengeStates, loadBests } from '@gamewingo/game-progress';
import { createMatch, aim, shoot, moveKeeper, advance, inGoal, metrics, type Match } from '../core/match';
import { CHALLENGES } from '../core/challenges';
import { recordPilotRound } from '../core/progress';
import { t, type Locale } from '../i18n';
import type { Session } from '../bridge/session';
import { icon, paint } from './painters';
const loc = (s: Scene): Locale => s.registry.get('locale') ?? 'ru';
function prepare(s: Scene) { setupCamera(s); applyTheme(s); }
function text(s: Scene, x: number, y: number, v: string, size = 15, color = S.ink) { return s.add.text(x, y, v, { fontFamily: FONT, fontSize: size, color, align: 'center', wordWrap: { width: 344 } }).setOrigin(.5).setResolution(DPR); }
function back(s: Scene, fn: () => void) { const off = guardBrowserBack(fn); s.events.once('shutdown', off); }
function challengeText(l: Locale, c: typeof CHALLENGES[number]) { return t(l, `challenge.${c.id}`, { n: c.target }); }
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
    create() { prepare(this); const l = loc(this), exit = () => { const session: Session = this.registry.get('session'); session.exit(); if (!session.hosted)
        window.location.assign('../'); }; createGameHeader(this, { title: t(l, 'app.title'), onBack: exit, chips: [] }); back(this, exit); text(this, 200, 78, t(l, 'prototype'), 11, S.muted); icon(this.add.graphics()); text(this, 200, 243, t(l, 'menu.subtitle'), 25); text(this, 200, 287, t(l, 'menu.description'), 14, S.muted); makeRecordBadge(this, 200, 342, { label: t(l, 'menu.record'), value: String(loadBests('penalties').score ?? 0) }); const states = challengeStates('penalties', CHALLENGES), list = makeChallengeList(this, 200, 386, { header: t(l, 'menu.challenges', { k: states.filter(v => v.done).length, n: 15 }), rows: states.map(v => ({ ...v, text: challengeText(l, v) })) }); makeButton(this, 200, Math.min(386 + list.height + 34, VIEW_BOTTOM - 112), t(l, 'menu.play'), () => this.scene.start('Game'), { primary: true, height: 48 }); }
}
export class Game extends Scene {
    world!: Match;
    private locale: Locale = 'ru';
    private paused = false;
    private hostPaused = false;
    private resultSent = false;
    private gesture: number | null = null;
    private gestureMode: 'aim' | 'defend' | null = null;
    private gestureRound = 0;
    private tutorial: FirstMoveTutorial | null = null;
    private sheet: ReturnType<typeof openPauseSheet> | null = null;
    private pausedTweens: Phaser.Tweens.Tween[] = [];
    private signature = '';
    private header!: ReturnType<typeof createGameHeader>;
    private field!: GameObjects.Graphics;
    private phase!: GameObjects.Text;
    private round!: GameObjects.Text;
    private hint!: GameObjects.Text;
    private power!: GameObjects.Text;
    private status!: GameObjects.Text;
    private target!: GameObjects.Text;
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
        this.tutorial = null;
        this.sheet = null;
        this.pausedTweens = [];
        this.signature = '';
        const active = challengeStates('penalties', CHALLENGES).find(c => c.active);
        this.world = createMatch(undefined, !!data.tutorial || !this.registry.get('penaltiesTaught'), active?.n ?? 15);
        const session: Session = this.registry.get('session');
        session.beginRound();
        this.hostPaused=session.paused;
        this.header = createGameHeader(this, { title: t(this.locale, 'app.title'), onBack: () => this.pause(), chips: ['0 : 0', '1 / 5'] });
        this.phase = text(this, 200, 86, '', 20, S.accent);
        this.round = text(this, 200, 119, '', 12, S.muted);
        this.field = this.add.graphics();
        this.power = text(this, 200, 547, t(this.locale, 'game.power'), 11, S.muted);
        this.hint = text(this, 200, 610, '', 14, S.muted);
        this.status = text(this, 200, 648, '', 12, S.accent);
        this.target = text(this, 200, 683, active ? t(this.locale, 'game.target', { n: active.n, text: challengeText(this.locale, active) }) : t(this.locale, 'game.allDone'), 11, S.muted);
        const point = (p: Input.Pointer) => this.cameras.main.getWorldPoint(p.x, p.y);
        const down = (p: Input.Pointer) => { const q = point(p); if (this.paused || this.resultSent || this.gesture !== null || !inGoal(q) || !['aim', 'defend', 'botFlight'].includes(this.world.phase))
            return; this.gesture = p.id; this.gestureMode = this.world.phase === 'aim' ? 'aim' : 'defend'; this.gestureRound = this.world.round; if (this.gestureMode === 'aim')
            aim(this.world, q);
        else
            moveKeeper(this.world, q); };
        const move = (p: Input.Pointer) => { if (this.paused || this.gesture !== p.id || this.gestureRound !== this.world.round)
            return; const q = point(p); if (this.gestureMode === 'aim' && this.world.phase === 'aim')
            aim(this.world, q);
        else if (this.gestureMode === 'defend')
            moveKeeper(this.world, q); };
        const up = (p: Input.Pointer) => { if (this.gesture !== p.id)
            return; move(p); const fire = this.gestureMode === 'aim' && this.gestureRound === this.world.round; this.gesture = null; this.gestureMode = null; if (fire && !this.paused && inGoal(point(p)) && shoot(this.world))
            playSound('swipe'); };
        this.input.on('pointerdown', down);
        this.input.on('pointermove', move);
        this.input.on('pointerup', up);
        const off = session.bridge.onApp(e => { if (e.type === 'PAUSE') {
            this.hostPaused = true;
            this.pause();
        } if (e.type === 'RESUME')
            this.hostPaused = false; });
        const visibility = () => { if (document.hidden)
            this.pause(); }, blur = () => this.pause(), cancel = () => this.clearInput();
        document.addEventListener('visibilitychange', visibility);
        window.addEventListener('blur', blur);
        window.addEventListener('pointercancel', cancel);
        window.addEventListener('touchcancel', cancel);
        back(this, () => { if (this.paused) {
            this.sheet?.close();
            this.scene.start('MainMenu');
        }
        else
            this.pause(); });
        this.events.once('shutdown', () => { off(); this.sheet?.close(); this.clearInput(); this.input.off('pointerdown', down); this.input.off('pointermove', move); this.input.off('pointerup', up); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('blur', blur); window.removeEventListener('pointercancel', cancel); window.removeEventListener('touchcancel', cancel); });
        if (this.world.training) {
            this.header.setMetricsVisible(false);
            this.target.setVisible(false);
            this.tutorial = runFirstMoveTutorial(this, { locale: this.locale, text: t(this.locale, 'tutorial.firstMove'), veilAlpha: .25, targets: () => [{ x: 49, y: 159, w: 302, h: 162 }], onDone: () => { if (!this.world.training)
                    return; this.registry.set('penaltiesTaught', true); this.world = createMatch(this.world.seed, false, this.world.difficulty); this.clearInput(); this.header.setMetricsVisible(true); this.target.setVisible(true); session.start(); this.paint(); } });
        }
        else
            session.start();
        this.paint();
        if(session.paused||document.hidden)this.pause();
    }
    private clearInput() { this.gesture = null; this.gestureMode = null; this.gestureRound = 0; if (this.world)
        this.world.keeperTarget = { ...this.world.keeper }; }
    private pause() { if (this.paused || this.resultSent)
        return; this.clearInput(); this.paused = true; this.world.paused = true; this.pausedTweens = this.tweens.getTweens(); this.pausedTweens.forEach(v => v.pause()); this.sheet = openPauseSheet(this, { locale: this.locale, kind: 'run', summary: t(this.locale, 'pause.summary', { round: this.world.round, own: this.world.own, opponent: this.world.opponent }), sound: { on: t(this.locale, 'sound.on'), off: t(this.locale, 'sound.off') }, onResume: () => { this.sheet = null; if (this.hostPaused || document.hidden) {
            this.paused = false;
            this.pause();
            return;
        } this.clearInput(); this.paused = false; this.world.paused = false; this.pausedTweens.forEach(v => v.resume()); this.pausedTweens = []; }, onRestart: () => this.scene.restart(), onExit: () => this.scene.start('MainMenu'), onHowto: () => this.scene.restart({ tutorial: true }) }); }
    update(_t: number, delta: number) { if (this.paused || this.resultSent)
        return; const event = advance(this.world, delta); if (event)
        playSound((event === 'goal' && this.world.phase === 'playerFeedback') || (event === 'save' && this.world.phase === 'botFeedback') ? 'ok' : 'wrong'); if (this.world.trainingComplete)
        this.tutorial?.done(); this.paint(); if (this.world.ended)
        this.endGame(); }
    endGame() { if (this.resultSent || this.world.training)
        return; this.world.ended ??= 'abandoned'; this.world.phase = 'ended'; this.resultSent = true; this.clearInput(); (this.registry.get('session') as Session).finish(this.world); this.scene.start('GameOver', { world: this.world }); }
    private paint() { const s = this.world, signature = `${s.own}|${s.opponent}|${s.round}|${s.phase}|${s.last}|${s.saves}|${s.training}`; paint(this.field, s); if (signature === this.signature)
        return; this.signature = signature; this.header.setChips([`${s.own} : ${s.opponent}`, `${s.round} / ${s.round > 5 ? 8 : 5}`]); this.phase.setText(t(this.locale, s.last ? `game.${s.last}` : `game.${s.phase}`)); this.round.setText(t(this.locale, s.training ? 'tutorial.note' : s.round > 5 ? 'game.extra' : 'game.round', { n: s.round > 5 ? s.round - 5 : s.round })); this.hint.setText(t(this.locale, s.phase === 'aim' || s.phase.startsWith('player') ? 'game.attackHint' : 'game.defendHint')); this.power.setVisible(s.phase === 'aim'); this.status.setText(t(this.locale, 'game.status', { goals: s.own, saves: s.saves })); }
}
export class GameOver extends Scene {
    constructor() { super('GameOver'); }
    create({ world }: {
        world: Match;
    }) { prepare(this); const l = loc(this), menu = () => this.scene.start('MainMenu'), result = world.ended === 'abandoned' ? null : recordPilotRound({ slug: 'penalties', defs: CHALLENGES, metrics: metrics(world), score: world.score }); createGameHeader(this, { title: t(l, 'app.title'), onBack: menu, chips: [] }); back(this, menu); playSound(world.ended === 'win' ? 'win' : 'lose'); text(this, 200, 78, t(l, 'prototype'), 11, S.muted); text(this, 200, 160, t(l, `result.${world.ended}`), 28); text(this, 200, 228, `${world.own} : ${world.opponent}`, 50, S.accent); text(this, 200, 297, t(l, 'result.points', { n: world.score }), 20); text(this, 200, 352, t(l, 'result.stats', { goals: world.own, saves: world.saves, accurate: world.accurate }), 15, S.muted); text(this, 200, 418, t(l, 'result.closed', { n: result?.closed.length ?? 0 }), 15, S.accent); text(this, 200, 473, t(l, 'result.notice'), 13, S.muted); makeButton(this, 200, 554, t(l, 'result.retry'), () => this.scene.start('Game'), { primary: true, height: 48 }); makeButton(this, 200, 614, t(l, 'result.menu'), menu, { height: 44 }); }
}
