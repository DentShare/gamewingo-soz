import { Scene, type GameObjects, type Input } from 'phaser';
import { C, S, FONT, DPR, VIEW_BOTTOM, setupCamera, applyTheme, makeButton, createGameHeader,
  makeRecordBadge, makeChallengeList, makeRecordGhost, openPauseSheet, guardBrowserBack,
  runFirstMoveTutorial, showRuleOnce, playSound, type FirstMoveTutorial } from '@gamewingo/game-ui';
import { challengeStates, loadBests } from '@gamewingo/game-progress';
import { advance, createArena, launch, movePaddle, WIDTH, HEIGHT, MAX_MS, type Arena } from '../core/arena';
import { CHALLENGES } from '../core/challenges';
import { recordPilotRound } from '../core/progress';
import { t, type Locale } from '../i18n';
import type { Session } from '../bridge/session';
import { FIELD_X, FIELD_Y, icon, paint, hearts } from './painters';
const SLUG = 'brick-breaker';
const locale = (scene: Scene): Locale => scene.registry.get('locale') ?? 'ru';
function prepare(scene: Scene) { setupCamera(scene); applyTheme(scene); }
function text(scene: Scene, x: number, y: number, value: string, size = 15, color = S.ink) {
  return scene.add.text(x, y, value, { fontFamily: FONT, fontSize: size, color, align: 'center', wordWrap: { width: 344 } })
    .setOrigin(.5).setResolution(DPR);
}
function challengeText(loc: Locale, c: typeof CHALLENGES[number]) { return t(loc, `challenge.${c.id}`, { n: c.target }); }
function back(scene: Scene, callback: () => void) { const off = guardBrowserBack(callback); scene.events.once('shutdown', off); }
const metrics = (s: Arena) => ({ bricks: s.destroyed, waves: s.waves, bestRally: s.bestRally, powerups: s.powerups });

export class Boot extends Scene {
  constructor() { super('Boot'); }
  create() {
    prepare(this); const session: Session = this.registry.get('session'); let proceeded = false;
    const proceed = () => { if (proceeded) return; proceeded = true; this.registry.set('locale', session.locale); this.scene.start('MainMenu'); };
    const off = session.bridge.onApp(e => {
      if (e.type !== 'INIT') return;
      session.applyInit(e); this.registry.set('locale', session.locale); this.registry.set('theme', e.theme ?? null); proceed();
    });
    this.game.events.once('destroy', off); session.bridge.ready(); this.time.delayedCall(400, proceed);
  }
}
export class MainMenu extends Scene {
  constructor() { super('MainMenu'); }
  create() {
    prepare(this); const loc = locale(this);
    const exit = () => { const session: Session = this.registry.get('session'); session.exit();
      if (!session.hosted) window.location.assign('../'); };
    createGameHeader(this, { title: t(loc, 'app.title'), onBack: exit, chips: [] }); back(this, exit);
    text(this, 200, 78, t(loc, 'prototype'), 11, S.muted);
    icon(this, 200, 151);
    text(this, 200, 232, t(loc, 'menu.subtitle'), 23);
    text(this, 200, 275, t(loc, 'menu.description'), 14, S.muted);
    makeRecordBadge(this, 200, 326, { label: t(loc, 'menu.record'), value: String(loadBests(SLUG).score ?? 0) });
    const states = challengeStates(SLUG, CHALLENGES);
    const list = makeChallengeList(this, 200, 373, { header: t(loc, 'menu.challenges', { k: states.filter(s => s.done).length, n: 15 }),
      rows: states.map(s => ({ ...s, text: challengeText(loc, s) })) });
    const y = Math.min(373 + list.height + 34, VIEW_BOTTOM - 112);
    makeButton(this, 200, y, t(loc, 'menu.play'), () => this.scene.start('Game'), { primary: true, height: 48 });
  }
}
export class Game extends Scene {
  world!: Arena;
  private loc: Locale = 'ru';
  private paused = false;
  private hostPaused = false;
  private resultSent = false;
  private sheet: ReturnType<typeof openPauseSheet> | null = null;
  private tutorial: FirstMoveTutorial | null = null;
  private header!: ReturnType<typeof createGameHeader>;
  private ghost!: ReturnType<typeof makeRecordGhost>;
  private field!: GameObjects.Graphics;
  private health!: GameObjects.Graphics;
  private target!: GameObjects.Text;
  private wave!: GameObjects.Text;
  private hint!: GameObjects.Text;
  private signature = '';
  private message = '';
  private messageUntil = 0;
  private keys?: { left: Input.Keyboard.Key; right: Input.Keyboard.Key; a: Input.Keyboard.Key; d: Input.Keyboard.Key; space: Input.Keyboard.Key };
  private keysArmed = false;
  private spaceReleased = false;
  private pausedTweens: Phaser.Tweens.Tween[] = [];
  constructor() { super('Game'); }
  create(data: { tutorial?: boolean } = {}) {
    prepare(this); this.loc = locale(this); this.paused = false; this.hostPaused = false; this.resultSent = false;
    this.sheet = null; this.tutorial = null; this.signature = ''; this.message = ''; this.messageUntil = 0; this.pausedTweens = [];
    this.world = createArena(Date.now() >>> 0, data.tutorial || !this.registry.get('bricksTaught'));
    const session: Session = this.registry.get('session'); session.beginRound();
    this.header = createGameHeader(this, { title: t(this.loc, 'app.title'), onBack: () => this.pause(), chips: ['0', '3:00'] });
    this.ghost = makeRecordGhost(this, 59, loadBests(SLUG).score ?? 0);
    const active = challengeStates(SLUG, CHALLENGES).find(c => c.active);
    this.target = text(this, 200, 85, active ? t(this.loc, 'game.target', { n: active.n, text: challengeText(this.loc, active) })
      : t(this.loc, 'game.allDone'), 12, S.muted);
    this.field = this.add.graphics().setPosition(FIELD_X, FIELD_Y);
    this.health = this.add.graphics();
    this.wave = text(this, 86, FIELD_Y + HEIGHT + 25, '', 15);
    this.hint = text(this, 200, Math.min(FIELD_Y + HEIGHT + 63, VIEW_BOTTOM - 18), '', 12, S.muted);
    const point = (pointer: Input.Pointer, start: boolean) => {
      if (this.paused || this.resultSent) return;
      const position = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      if (position.y < FIELD_Y || position.y > FIELD_Y + HEIGHT) return;
      movePaddle(this.world, position.x - FIELD_X);
      if (start) launch(this.world);
    };
    const down = (p: Input.Pointer) => point(p, true), drag = (p: Input.Pointer) => { if (p.isDown) point(p, false); };
    this.input.on('pointerdown', down); this.input.on('pointermove', drag);
    this.keys = this.input.keyboard?.addKeys({ left: 'LEFT', right: 'RIGHT', a: 'A', d: 'D', space: 'SPACE' }) as typeof this.keys;
    this.input.keyboard?.addCapture(['LEFT', 'RIGHT', 'SPACE']);
    this.clearInput();
    const keydown = (e: KeyboardEvent) => { if (!e.repeat && this.spaceReleased && !this.paused) launch(this.world); };
    this.input.keyboard?.on('keydown-SPACE', keydown);
    const off = session.bridge.onApp(e => {
      if (e.type === 'PAUSE') { this.hostPaused = true; this.pause(); }
      if (e.type === 'RESUME') this.hostPaused = false;
    });
    const visibility = () => { if (document.hidden) this.pause(); }, blur = () => this.pause(), cancel = () => this.clearInput();
    document.addEventListener('visibilitychange', visibility); window.addEventListener('blur', blur);
    window.addEventListener('pointercancel', cancel); window.addEventListener('touchcancel', cancel);
    back(this, () => { if (this.paused) { this.sheet?.close(); this.scene.start('MainMenu'); } else this.pause(); });
    this.events.once('shutdown', () => {
      off(); this.sheet?.close(); this.clearInput(); this.input.off('pointerdown', down); this.input.off('pointermove', drag);
      document.removeEventListener('visibilitychange', visibility); window.removeEventListener('blur', blur);
      window.removeEventListener('pointercancel', cancel); window.removeEventListener('touchcancel', cancel);
      this.input.keyboard?.off('keydown-SPACE', keydown); this.input.keyboard?.removeCapture(['LEFT', 'RIGHT', 'SPACE']);
      this.input.keyboard?.removeAllKeys(true);
    });
    if (this.world.training) this.startTutorial(); else session.start();
    this.paint();
  }
  private clearInput() { this.keysArmed = false; this.spaceReleased = false; if (this.world) this.world.targetX = this.world.paddleX; }
  private startTutorial() {
    this.header.setMetricsVisible(false); this.target.setVisible(false);
    this.tutorial = runFirstMoveTutorial(this, { locale: this.loc, text: t(this.loc, 'tutorial.firstMove'),
      targets: () => [{ x: FIELD_X, y: FIELD_Y, w: WIDTH, h: HEIGHT }], veilAlpha: .25, barTop: () => 64,
      onDone: () => {
        if (!this.scene.isActive() || !this.world.training) return;
        this.registry.set('bricksTaught', true); this.world = createArena(this.world.seed); this.clearInput();
        this.message = ''; this.messageUntil = 0;
        this.header.setMetricsVisible(true); this.target.setVisible(true);
        (this.registry.get('session') as Session).start(); this.paint();
      } });
  }
  private pause() {
    if (this.paused || this.resultSent) return;
    this.paused = true; this.world.paused = true; this.clearInput();
    this.pausedTweens = this.tweens.getTweens(); this.pausedTweens.forEach(tween => tween.pause());
    this.sheet = openPauseSheet(this, { locale: this.loc, kind: 'run',
      summary: t(this.loc, 'pause.summary', { wave: this.world.wave, lives: this.world.lives }),
      sound: { on: t(this.loc, 'sound.on'), off: t(this.loc, 'sound.off') },
      onResume: () => {
        this.sheet = null;
        if (this.hostPaused || document.hidden) { this.paused = false; this.pause(); return; }
        this.clearInput(); this.paused = false; this.world.paused = false;
        this.pausedTweens.forEach(tween => tween.resume()); this.pausedTweens = [];
      }, onRestart: () => this.scene.restart(), onExit: () => this.scene.start('MainMenu'),
      onHowto: () => this.scene.restart({ tutorial: true }) });
  }
  update(_time: number, delta: number) {
    if (this.paused || this.resultSent) return;
    if (this.keys) {
      if (!this.keys.space.isDown) this.spaceReleased = true;
      const direction = Number(this.keys.right.isDown || this.keys.d.isDown) - Number(this.keys.left.isDown || this.keys.a.isDown);
      if (!direction) this.keysArmed = true;
      if (this.keysArmed && direction) movePaddle(this.world, this.world.paddleX + direction * 560 * Math.min(delta, 100) / 1000);
    }
    const events = advance(this.world, delta);
    if (events.some(e => e.type === 'brick' || e.type === 'armor')) playSound('ok');
    else if (events.some(e => e.type === 'paddle')) playSound('swipe');
    for (const e of events) {
      if (e.type === 'armor') showRuleOnce(this, 'brick-breaker-armor', t(this.loc, 'game.armor'));
      if (e.type === 'life') { playSound('wrong'); this.message = t(this.loc, 'game.life', { n: this.world.lives }); this.messageUntil = this.world.elapsedMs + 1600; }
      if (e.type === 'wave') { this.message = t(this.loc, 'game.next', { n: this.world.wave }); this.messageUntil = this.world.elapsedMs + 1600; }
      if (e.type === 'power' && e.kind) { playSound('star'); this.message = t(this.loc, 'power.caught', { name: t(this.loc, `power.${e.kind}`) }); this.messageUntil = this.world.elapsedMs + 1600; }
    }
    if (this.world.trainingComplete) this.tutorial?.done();
    this.paint();
    if (this.world.ended) this.endGame();
  }
  endGame() {
    if (this.resultSent || this.world.training) return;
    this.world.ended ??= 'time'; this.resultSent = true; this.clearInput();
    (this.registry.get('session') as Session).finish(this.world); this.scene.start('GameOver', { world: this.world });
  }
  private paint() {
    const s = this.world, seconds = Math.ceil((MAX_MS - s.elapsedMs) / 1000);
    const chips = [String(s.score), `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`];
    if (chips.join('|') !== this.signature) { this.signature = chips.join('|'); this.header.setChips(chips); }
    paint(this.field, s); hearts(this.health, s.lives); this.ghost.update(s.score);
    this.wave.setText(t(this.loc, 'game.wave', { n: s.wave }));
    const powers: string[] = [];
    for (const [key,ms] of [['wide',s.wideMs],['slow',s.slowMs]] as const) if (ms > 0) powers.push(t(this.loc, 'power.active', {name: t(this.loc, `power.${key}`), n: Math.ceil(ms / 1000)}));
    this.hint.setText(s.training ? t(this.loc, 'tutorial.note') : s.ready ? t(this.loc, 'game.ready')
      : this.messageUntil > s.elapsedMs ? this.message : powers.length ? powers.join(' · ') : t(this.loc, 'game.hint'));
  }
}
export class GameOver extends Scene {
  constructor() { super('GameOver'); }
  create({ world }: { world: Arena }) {
    prepare(this); const loc = locale(this), menu = () => this.scene.start('MainMenu');
    createGameHeader(this, { title: t(loc, 'app.title'), onBack: menu, chips: [] }); back(this, menu);
    const values = metrics(world), result = recordPilotRound({ slug: SLUG, defs: CHALLENGES, metrics: values, score: world.score });
    playSound(world.destroyed > 0 ? 'win' : 'lose');
    text(this, 200, 78, t(loc, 'prototype'), 11, S.muted);
    text(this, 200, 140, t(loc, `result.${world.ended}`), 26);
    text(this, 200, 206, t(loc, 'result.score', { n: world.score }), 38);
    text(this, 200, 252, t(loc, 'result.stats', { bricks: world.destroyed, waves: world.waves }), 14, S.muted);
    if (result.records.improved.includes('score')) text(this, 200, 291, t(loc, 'result.record'), 15, S.accent);
    if (result.closed.length) text(this, 200, 329, t(loc, 'result.closed', { n: result.closed.length }), 16, S.success);
    const active = challengeStates(SLUG, CHALLENGES).find(c => c.active);
    if (active) {
      this.add.graphics().fillStyle(C.surface).fillRoundedRect(26, 355, 348, 90, 12).lineStyle(2, C.primary).strokeRoundedRect(26, 355, 348, 90, 12);
      text(this, 200, 399, t(loc, 'result.near', { text: challengeText(loc, active),
        value: Math.min(active.target, values[active.metric as keyof typeof values] ?? 0), target: active.target }), 15);
    }
    text(this, 200, 487, t(loc, 'result.notice'), 13, S.muted);
    makeButton(this, 200, 554, t(loc, 'result.retry'), () => this.scene.start('Game'), { height: 48, primary: true });
    makeButton(this, 200, 612, t(loc, 'result.menu'), menu, { height: 44 });
  }
}
