import { describe,it,expect } from 'vitest';
import { advance,center,createBoard,direction,fire,landing,neighbors,preview,resolve,swap,undo,valid,MAX_MS,LAUNCH,DANGER_Y,type Board } from './board';
import { harderLevers } from '@gamewingo/game-progress';
import { LEVELS,LEVERS,levelAt } from './levels';
function finish(s:Board){for(let i=0;i<400&&(s.flight||s.settleMs>0);i++)advance(s,16);}
describe('hex board',()=>{
  it('is seeded, stays attached, distinct and inside the safe field',()=>{
    for(let n=1;n<=15;n++){
      const a=createBoard(n);expect(a).toEqual(createBoard(n));expect(new Set(a.cells.map(c=>`${c.row}:${c.col}`)).size).toBe(a.cells.length);
      expect(new Set(a.cells.map(c=>c.color)).size).toBe(levelAt(n).params.colors);
      expect(a.cells.every(c=>valid(c)&&center(c).y+20<DANGER_Y)).toBe(true);
    }
    expect(createBoard(8,12).cells).not.toEqual(createBoard(8,13).cells);
  });
  it('has symmetric neighbors exactly one diameter apart',()=>{
    for(let row=0;row<10;row++)for(let col=0;col<8;col++)if(valid({row,col})){
      const c={row,col},p=center(c);
      for(const n of neighbors(c)){const q=center(n);expect(Math.hypot(p.x-q.x,p.y-q.y)).toBeCloseTo(40);expect(neighbors(n)).toContainEqual(c);}
    }
  });
  it('hardens exactly one lever per level and has reachable ordered star thresholds',()=>{
    for(let i=1;i<LEVELS.length;i++)expect(harderLevers(LEVELS[i-1].params,LEVELS[i].params,LEVERS)).toHaveLength(1);
    for(const l of LEVELS){expect(l.goals.gold).toBeLessThanOrEqual(l.goals.silver);expect(l.goals.silver).toBeLessThanOrEqual(l.params.shots);}
  });
  it('clamps level selection',()=>{expect(levelAt(-10).n).toBe(1);expect(levelAt(99).n).toBe(15);expect(levelAt(NaN).n).toBe(1);});
});
describe('shot rules',()=>{
  it('matches three, then drops every disconnected island (not a different-colored ceiling cell)',()=>{
    const s=createBoard();s.cells=[{row:0,col:0,color:0},{row:0,col:1,color:0},{row:1,col:0,color:1},{row:2,col:0,color:2},{row:0,col:7,color:1}];
    expect(resolve(s,{row:1,col:1,color:0})).toEqual({popped:3,dropped:2});expect(s.cells).toEqual([{row:0,col:7,color:1}]);expect(s.score).toBe(60);
  });
  it('keeps groups of two and never drops islands without a match',()=>{
    const s=createBoard();s.cells=[{row:0,col:0,color:0}];expect(resolve(s,{row:1,col:0,color:0})).toEqual({popped:0,dropped:0});expect(s.cells).toHaveLength(2);
  });
  it('predicts the same landing as live flight, including rebounds',()=>{
    for(const x of [-700,20,110,168,280,1000]){
      const s=createBoard(8);s.current=4;const predicted=preview(s,x,30).cell;expect(predicted).not.toBeNull();
      expect(fire(s,x,30)).toBe(true);finish(s);expect(s.cells.some(c=>c.row===predicted!.row&&c.col===predicted!.col&&c.color===4)||s.popped>=3).toBe(true);
      expect(s.cells.every(valid)).toBe(true);
    }
  });
  it('rejects downward, invalid, repeated and paused shots',()=>{
    const s=createBoard();expect(direction(NaN,0)).toBeNull();expect(fire(s,168,LAUNCH.y)).toBe(false);
    expect(fire(s,168,30)).toBe(true);expect(fire(s,168,30)).toBe(false);s.paused=true;expect(fire(s,168,30)).toBe(false);
    const before=structuredClone(s);advance(s,100);expect(s).toEqual(before);
  });
  it('animates flight rather than instantly moving to a grid cell',()=>{
    const s=createBoard();fire(s,168,30);advance(s,16);expect(s.flight!.y).toBeLessThan(LAUNCH.y);expect(s.flight!.y).toBeGreaterThan(400);expect(s.shots).toBe(1);
  });
  it('allows a single undo, restores RNG and queue but not elapsed time',()=>{
    const s=createBoard();const before=structuredClone(s);fire(s,168,30);finish(s);expect(s.ended).toBeNull();const elapsed=s.elapsedMs;
    expect(undo(s)).toBe(true);expect(s.cells).toEqual(before.cells);expect(s.rng).toBe(before.rng);expect(s.current).toBe(before.current);expect(s.next).toBe(before.next);expect(s.shots).toBe(0);expect(s.elapsedMs).toBe(elapsed);expect(undo(s)).toBe(false);
  });
  it('swaps only when ready, without spending a shot',()=>{
    const s=createBoard();s.current=0;s.next=1;expect(swap(s)).toBe(true);expect([s.current,s.next,s.shots]).toEqual([1,0,0]);fire(s,168,30);expect(swap(s)).toBe(false);
  });
  it('does not leave extinct colors in either queue slot',()=>{
    const s=createBoard();s.cells=[{row:0,col:0,color:0},{row:0,col:1,color:0},{row:0,col:7,color:1}];s.current=0;s.next=0;
    resolve(s,{row:1,col:0,color:0});expect(s.current).toBe(1);expect(s.next).toBe(1);
  });
  it('wins before shot-limit failure on the last allowed shot',()=>{
    const s=createBoard(1,1,true);s.training=false;s.shots=levelAt(1).params.shots-1;fire(s,168,20);finish(s);expect(s.ended).toBe('win');
  });
  it('loses on shot cap, line and active-time cap',()=>{
    const s=createBoard();s.shots=levelAt(1).params.shots;resolve(s,{row:2,col:0,color:4});finish(s);expect(s.ended).toBe('shots');
    const line=createBoard();resolve(line,{row:10,col:0,color:4});finish(line);expect(line.ended).toBe('line');
    const timed=createBoard();timed.elapsedMs=MAX_MS-1;fire(timed,168,20);advance(timed,16);expect(timed.ended).toBe('time');expect(timed.flight).toBeNull();expect(timed.elapsedMs).toBe(MAX_MS);
  });
  it('training performs a real shot without counting time and flags completion',()=>{
    const s=createBoard(1,1,true);advance(s,90);expect(s.elapsedMs).toBe(0);fire(s,168,20);finish(s);expect(s.trainingComplete).toBe(true);expect(s.elapsedMs).toBe(0);expect(s.ended).toBeNull();
  });
  it('cannot attach into an occupied grid cell',()=>{
    const s=createBoard();const hit=s.cells[s.cells.length-1],p=center(hit);const l=landing(s,p,hit);expect(l).not.toBeNull();expect(s.cells.some(c=>c.row===l!.row&&c.col===l!.col)).toBe(false);
  });
});

// Deterministic aim/swap agent exercises real flight and shot caps, not forced wins.
export function solve(s:Board) {
  while(!s.ended&&s.shots<60){
    let best:{value:number;x:number;swap:boolean}|null=null;
    for(const useNext of [false,true])for(let a=-1.2;a<=1.201;a+=.05){
      const x=LAUNCH.x+Math.tan(a)*(LAUNCH.y-30),p=preview(s,x,30).cell;if(!p)continue;
      const color=useNext?s.next:s.current,copy=structuredClone(s),before=copy.cells.length;
      const match=neighbors(p).filter(n=>s.cells.some(c=>c.row===n.row&&c.col===n.col&&c.color===color)).length;
      resolve(copy,{...p,color});const value=(before-copy.cells.length)*100+match*15-p.row*.02-Math.abs(a)*.01;
      if(!best||value>best.value)best={value,x,swap:useNext};
    }
    if(!best)break;if(best.swap)swap(s);fire(s,best.x,30);finish(s);
  }return s;
}
it('all 15 default maps can be cleared within their shot budgets by aimed shots',()=>{
  for(let n=1;n<=15;n++){const s=solve(createBoard(n));expect(s.ended,`level ${n}, shots ${s.shots}, remaining ${s.cells.length}`).toBe('win');expect(s.shots,`gold level ${n}`).toBeLessThanOrEqual(levelAt(n).goals.gold);}
},30000);
