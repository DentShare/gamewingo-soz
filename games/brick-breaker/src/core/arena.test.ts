import { describe, expect, it } from 'vitest';
import { advance, applyPower, BALL_R, contact, createArena, createBricks, difficulty, HEIGHT, launch, MAX_MS, MAX_SCORE,
  movePaddle, PADDLE_Y, STEP_MS, WIDTH, type Arena } from './arena';
const run = (s: Arena, ms: number) => { for (let t = 0; t < ms; t += 10) advance(s, Math.min(10, ms - t)); };
function aimAtBrick(s: Arena, hp = 1) {
  s.ready = false; s.bricks = [{id:0,x:150,y:180,w:49,h:23,hp,maxHp:hp,row:0}];
  s.balls = [{id:1,x:174,y:211.5,vx:0,vy:-280}];
}
describe('physics', () => {
  it('docks a stationary ball and clamps finite pointer targets', () => {
    const s = createArena(); movePaddle(s, -500); run(s, 1000);
    expect(s.paddleX).toBe(s.paddleWidth / 2); expect(s.balls[0].x).toBe(s.paddleX);
    const x = s.targetX; movePaddle(s, NaN); expect(s.targetX).toBe(x);
    expect(s.balls[0].vy).toBe(0);
  });
  it('launches once, with a full-speed upward velocity', () => {
    const s = createArena(1); expect(launch(s)).toBe(true); expect(launch(s)).toBe(false);
    expect(Math.hypot(s.balls[0].vx, s.balls[0].vy)).toBeCloseTo(280);
    expect(s.balls[0].vy).toBeLessThan(0);
  });
  it('bounces from both side walls and ceiling without leaving the bounds', () => {
    for(const [x,y,vx,vy,axis,sign] of [[7,300,-200,-200,'vx',1],[343,300,200,-200,'vx',-1],[175,7,20,-280,'vy',1]] as const){
      const s=createArena();s.ready=false;s.balls=[{id:1,x,y,vx,vy}];advance(s,STEP_MS);
      expect(Math.sign(s.balls[0][axis])).toBe(sign);expect(s.balls[0].x).toBeGreaterThanOrEqual(BALL_R);expect(s.balls[0].x).toBeLessThanOrEqual(WIDTH-BALL_R);
    }
  });
  it('reflects downwards and awards a destroyed brick once', () => {
    const s=createArena();aimAtBrick(s);s.bricks.push({id:1,x:30,y:30,w:49,h:23,hp:1,maxHp:1,row:0});
    const e=advance(s,STEP_MS);expect(e.filter(e=>e.type==='brick')).toHaveLength(1);
    expect(s.destroyed).toBe(1);expect(s.score).toBe(20);expect(s.balls[0].vy).toBeGreaterThan(0);
    run(s,50);expect(s.score).toBe(20);
  });
  it('armored bricks require two separate contacts, no score for the first', () => {
    const s=createArena();aimAtBrick(s,2);const e=advance(s,STEP_MS);
    expect(s.bricks[0].hp).toBe(1);expect(e[0].type).toBe('armor');expect(s.score).toBe(0);
    s.balls[0].y=211.5;s.balls[0].vy=-280;advance(s,STEP_MS);expect(s.destroyed).toBe(1);
  });
  it('does not tunnel through a brick at maximum configured speed', () => {
    const s=createArena();s.wave=15;aimAtBrick(s);s.balls[0].y=220;s.balls[0].vy=-430;
    run(s,35);expect(s.destroyed).toBe(1);
  });
  it('separates an overlapping center with a finite outward normal', () => {
    const hit=contact({id:1,x:160,y:185,vx:0,vy:20},{x:150,y:180,w:49,h:23});
    expect(hit).not.toBeNull();expect(Math.hypot(hit!.nx,hit!.ny)).toBe(1);expect(hit!.depth).toBeGreaterThan(BALL_R);
  });
  it('deflects left/right based on the place of contact with the platform', () => {
    for(const dx of [-32,32]){const s=createArena();s.ready=false;s.balls=[{id:1,x:s.paddleX+dx,y:PADDLE_Y-7,vx:0,vy:280}];
      advance(s,STEP_MS);expect(s.balls[0].vy).toBeLessThan(0);expect(Math.sign(s.balls[0].vx)).toBe(Math.sign(dx));}
  });
  it('does not rebound from the underside of the paddle', () => {
    const s=createArena();s.ready=false;s.balls=[{id:1,x:175,y:PADDLE_Y+22,vx:0,vy:280}];advance(s,STEP_MS);expect(s.balls[0].vy).toBeGreaterThan(0);
  });
  it('converts near-horizontal orbits into a useful angle', () => {
    const s=createArena();s.ready=false;s.balls=[{id:1,x:175,y:300,vx:430,vy:-.01}];advance(s,STEP_MS);
    expect(Math.abs(s.balls[0].vy)).toBeGreaterThanOrEqual(280*.35-1e-7);
  });
  it('does not loop forever in an empty vertical column after a centered catch', () => {
    const s=createArena();s.ready=false;s.balls=[{id:1,x:175,y:350,vx:0,vy:-280}];advance(s,STEP_MS);
    expect(Math.abs(s.balls[0].vx)).toBeGreaterThanOrEqual(280*.12-1e-7);expect(Math.hypot(s.balls[0].vx,s.balls[0].vy)).toBeCloseTo(280);
  });
});
describe('lives, waves and limits', () => {
  it('loses no life while any multiball survives', () => {
    const s=createArena();launch(s);applyPower(s,'multi');s.balls[0].y=HEIGHT+20;advance(s,STEP_MS);
    expect(s.balls).toHaveLength(2);expect(s.lives).toBe(3);
  });
  it('loses exactly one life when the last ball falls, clears powers and docks', () => {
    const s=createArena();launch(s);applyPower(s,'wide');applyPower(s,'slow');s.rally=10;
    s.balls.forEach(b=>b.y=HEIGHT+20);advance(s,STEP_MS);expect(s.lives).toBe(2);expect(s.ready).toBe(true);
    expect(s.rally).toBe(0);expect(s.wideMs).toBe(0);expect(s.slowMs).toBe(0);expect(launch(s)).toBe(false);
    run(s,400);expect(launch(s)).toBe(true);expect(s.lives).toBe(2);
  });
  it('ends on the third loss and never advances an ended state', () => {
    const s=createArena();s.lives=1;launch(s);s.balls[0].y=HEIGHT+20;advance(s,STEP_MS);expect(s.ended).toBe('lives');
    const before=JSON.stringify(s);advance(s,100);expect(JSON.stringify(s)).toBe(before);
  });
  it('clearing a wave preserves lives and waits for a fresh launch', () => {
    const s=createArena();aimAtBrick(s);advance(s,STEP_MS);expect(s.wave).toBe(2);expect(s.waves).toBe(1);
    expect(s.score).toBe(120);expect(s.bricks).toHaveLength(30);expect(s.ready).toBe(true);expect(launch(s)).toBe(false);
    run(s,1000);expect(launch(s)).toBe(true);expect(s.lives).toBe(3);
  });
  it('ends after wave 15 instead of generating a wave 16', () => {
    const s=createArena();s.wave=15;s.waves=14;aimAtBrick(s);advance(s,STEP_MS);expect(s.ended).toBe('won');expect(s.wave).toBe(15);expect(s.waves).toBe(15);
  });
  it('has a three-minute active-time bound, including waiting to launch', () => {
    const s=createArena();s.elapsedMs=MAX_MS-STEP_MS;advance(s,STEP_MS);expect(s.ended).toBe('time');expect(s.elapsedMs).toBe(MAX_MS);
  });
  it('paused input and time leave the entire world unchanged', () => {
    const s=createArena();launch(s);applyPower(s,'wide');applyPower(s,'slow');s.paused=true;
    const before=JSON.stringify(s);movePaddle(s,25);expect(launch(s)).toBe(false);expect(applyPower(s,'multi')).toBe(false);
    advance(s,10_000);expect(JSON.stringify(s)).toBe(before);
  });
  it('ignores invalid deltas and bounds catch-up to 100 ms', () => {
    const s=createArena();for(const d of [NaN,Infinity,-1,0])advance(s,d);expect(s.elapsedMs).toBe(0);
    advance(s,10_000);expect(s.elapsedMs).toBeCloseTo(100);
  });
  it('is independent of rendering at 30 vs 120 fps', () => {
    const a=createArena(4),b=createArena(4);launch(a);launch(b);
    for(let i=0;i<60;i++)advance(a,1000/30);for(let i=0;i<240;i++)advance(b,1000/120);
    expect(a.elapsedMs).toBeCloseTo(b.elapsedMs);expect(a.balls[0].x).toBeCloseTo(b.balls[0].x);expect(a.score).toBe(b.score);
  });
  it('hardens one lever per wave and has a conservative score cap', () => {
    for(let n=2;n<=15;n++){const a=difficulty(n-1),b=difficulty(n);
      expect(Number(b.rows>a.rows)+Number(b.armoredRows>a.armoredRows)+Number(b.speed>a.speed)+Number(b.paddleWidth<a.paddleWidth)).toBe(1);}
    const possible=Array.from({length:15},(_,i)=>createBricks(i+1,1).length*20+100).reduce((a,b)=>a+b,0);expect(possible).toBeLessThanOrEqual(MAX_SCORE);
  });
});
describe('training and powerups', () => {
  it('teaches one real hit without consuming time or leaking a score into a new run', () => {
    const s=createArena(1,true);run(s,500);expect(s.elapsedMs).toBe(0);launch(s);run(s,1000);
    expect(s.trainingComplete).toBe(true);expect(s.destroyed).toBe(1);expect(s.elapsedMs).toBe(0);
    const before=JSON.stringify(s);advance(s,100);expect(JSON.stringify(s)).toBe(before);expect(createArena(s.seed).score).toBe(0);
  });
  it('drops a deterministic power every six destroyed bricks', () => {
    for(const [destroyed,kind]of [[5,'wide'],[11,'slow'],[17,'multi']]as const){const s=createArena();aimAtBrick(s);s.destroyed=destroyed;
      s.bricks.push({id:1,x:30,y:30,w:49,h:23,hp:1,maxHp:1,row:0});advance(s,STEP_MS);expect(s.drops[0].kind).toBe(kind);}
  });
  it('collects a falling power with the real paddle geometry', () => {
    const s=createArena();launch(s);s.drops=[{x:175,y:PADDLE_Y-10,kind:'wide'}];const e=advance(s,STEP_MS);
    expect(s.wideMs).toBe(10_000);expect(s.powerups).toBe(1);expect(s.drops).toHaveLength(0);expect(e.some(e=>e.type==='power')).toBe(true);
  });
  it('does not collect a missed drop', () => {
    const s=createArena();launch(s);s.drops=[{x:20,y:PADDLE_Y-10,kind:'wide'}];advance(s,STEP_MS);expect(s.powerups).toBe(0);
  });
  it('wide and slow effects expire using simulation time', () => {
    const s=createArena();launch(s);applyPower(s,'wide');applyPower(s,'slow');s.wideMs=STEP_MS;s.slowMs=STEP_MS;
    advance(s,STEP_MS);expect(s.paddleWidth).toBe(104);expect(s.slowMs).toBe(0);expect(Math.hypot(s.balls[0].vx,s.balls[0].vy)).toBeCloseTo(280);
  });
  it('slows real ball velocity and caps multiball at five', () => {
    const s=createArena();launch(s);applyPower(s,'slow');advance(s,STEP_MS);expect(Math.hypot(s.balls[0].vx,s.balls[0].vy)).toBeCloseTo(280*.72);
    for(let i=0;i<10;i++)applyPower(s,'multi');expect(s.balls).toHaveLength(5);expect(new Set(s.balls.map(b=>b.id)).size).toBe(5);
  });
  it('never grants powers during training or while docked', () => {
    const s=createArena(1,true);launch(s);expect(applyPower(s,'wide')).toBe(false);expect(applyPower(createArena(),'wide')).toBe(false);
  });
});
