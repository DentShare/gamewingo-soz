import {describe,it,expect,beforeEach} from 'vitest';
import {harderLevers,starsFor,loadProgress} from '@gamewingo/game-progress';
import {STORIES} from './content';import {LEVELS,LEVERS,levelAt,contentFor} from './levels';
import {createRound,tap,hint,advance,hitBox,WIDTH,HEIGHT,MAX_SCORE} from './round';
import {recordPilotLevel} from './progress';
const point=(d:typeof STORIES[number]['details'][number])=>({x:(d.x+d.w/2)*WIDTH,y:(d.y+d.h/2)*HEIGHT});
describe('illustration content',()=>{
  it('has unique bounded separated visual regions',()=>{
    for(const story of STORIES){expect(new Set(story.details.map(d=>d.id)).size).toBe(story.details.length);
      for(const d of story.details){expect(d.x).toBeGreaterThanOrEqual(0);expect(d.y).toBeGreaterThanOrEqual(0);expect(d.x+d.w).toBeLessThanOrEqual(1);expect(d.y+d.h).toBeLessThanOrEqual(1);
        for(const other of story.details.filter(v=>v!==d)){expect(d.x>=other.x+other.w||other.x>=d.x+d.w||d.y>=other.y+other.h||other.y>=d.y+d.h).toBe(true);}}
    }
  });
  it('hardens exactly one lever per level, preserving minimum hit area',()=>{
    for(let i=1;i<LEVELS.length;i++)expect(harderLevers(LEVELS[i-1].params,LEVELS[i].params,LEVERS)).toHaveLength(1);
    for(const l of LEVELS)for(const d of contentFor(l.n).details){const b=hitBox(d,l.params.padding);expect(b.w).toBeGreaterThanOrEqual(44);expect(b.h).toBeGreaterThanOrEqual(44);}
  });
  it('selects the declared number of regions deterministically',()=>{
    for(const l of LEVELS){const c=contentFor(l.n);expect(c.details).toHaveLength(l.params.count);expect(c).toEqual(contentFor(l.n));}
    expect(levelAt(NaN).n).toBe(1);expect(levelAt(0).n).toBe(1);expect(levelAt(20).n).toBe(15);
  });
  it('every level is completable through actual hits with gold and bounded score',()=>{
    for(const l of LEVELS){const s=createRound(l.n);for(const d of s.details){const p=point(d);expect(tap(s,p.x,p.y)).toBe('hit');advance(s,16);}
      expect(s.ended).toBe('win');expect(s.found).toHaveLength(l.params.count);expect(s.score).toBeLessThanOrEqual(MAX_SCORE);expect(starsFor(l.goals,s.mistakes+s.hintsUsed)).toBe(3);}
  });
});
describe('rules',()=>{
  it('never counts the same target twice',()=>{const s=createRound(),p=point(s.details[0]);expect(tap(s,p.x,p.y)).toBe('hit');const score=s.score;expect(tap(s,p.x,p.y)).toBe('repeat');expect(s.score).toBe(score);expect(s.mistakes).toBe(0);});
  it('ignores invalid, outside and paused input',()=>{const s=createRound(),p=point(s.details[0]);expect(tap(s,NaN,0)).toBe('ignored');expect(tap(s,-1,0)).toBe('ignored');expect(tap(s,0,HEIGHT+1)).toBe('ignored');s.paused=true;expect(tap(s,p.x,p.y)).toBe('ignored');expect(hint(s)).toBeNull();});
  it('throttles misses without taking lives or ending the level',()=>{const s=createRound();expect(tap(s,WIDTH/2,HEIGHT/2)).toBe('miss');expect(tap(s,WIDTH/2,HEIGHT/2)).toBe('ignored');expect(s.mistakes).toBe(1);advance(s,100);advance(s,100);advance(s,100);advance(s,100);advance(s,100);expect(tap(s,WIDTH/2,HEIGHT/2)).toBe('miss');expect(s.ended).toBeNull();expect(s.score).toBe(0);});
  it('hint only reveals an unfound target, respects budget and is not an automatic hit',()=>{
    const s=createRound(5),d=hint(s)!;expect(d).toBeDefined();expect(s.found).toHaveLength(0);expect(s.hintsUsed).toBe(1);expect(hint(s)).toBeNull();
    for(let i=0;i<30;i++)advance(s,100);expect(s.hintId).toBeNull();expect(hint(s)).toBeNull();
  });
  it('hint skips found targets and clears on successful tap',()=>{const s=createRound(),p=point(s.details[0]);tap(s,p.x,p.y);const d=hint(s)!;expect(d.id).not.toBe(s.details[0].id);const q=point(d);tap(s,q.x,q.y);expect(s.hintId).toBeNull();});
  it('pauses elapsed time and all feedback timers',()=>{const s=createRound();hint(s);advance(s,100);s.paused=true;const before=structuredClone(s);advance(s,100);expect(s).toEqual(before);});
  it('training does not advance clock/count misses and cannot be saved',()=>{const s=createRound(1,true);advance(s,90);tap(s,WIDTH/2,HEIGHT/2);expect(s.mistakes).toBe(0);const p=point(s.details[0]);tap(s,p.x,p.y);expect(s.trainingComplete).toBe(true);expect(s.elapsedMs).toBe(0);expect(s.ended).toBeNull();expect(recordPilotLevel(s)).toBe(0);});
  it('finished rounds reject taps and hints while celebration time winds down',()=>{const s=createRound();s.details.forEach(d=>{const p=point(d);tap(s,p.x,p.y);});expect(s.settleMs).toBe(650);const elapsed=s.elapsedMs;expect(tap(s,100,100)).toBe('ignored');expect(hint(s)).toBeNull();advance(s,100);expect(s.settleMs).toBe(550);expect(s.elapsedMs).toBe(elapsed);});
});
describe('pilot storage',()=>{
  beforeEach(()=>localStorage.clear());
  it('only writes stars/ladder, not wallet, missions or global stats',()=>{
    localStorage.setItem('wingo:bonus','{"balance":777}');localStorage.setItem('wingo:day','unchanged');const s=createRound();
    expect(recordPilotLevel(s)).toBe(0);expect(loadProgress('differences').stars).toEqual([]);
    for(const d of s.details){const p=point(d);tap(s,p.x,p.y);}expect(recordPilotLevel(s)).toBe(3);expect(loadProgress('differences').stars).toEqual([3]);
    expect(localStorage.getItem('wingo:bonus')).toBe('{"balance":777}');expect(localStorage.getItem('wingo:day')).toBe('unchanged');expect(localStorage.getItem('wingo:stats')).toBeNull();
  });
  it('abandoned and training rounds do not unlock anything',()=>{for(const training of [false,true]){const s=createRound(1,training);s.ended='abandoned';expect(recordPilotLevel(s)).toBe(0);}expect(loadProgress('differences').stars).toEqual([]);});
});
