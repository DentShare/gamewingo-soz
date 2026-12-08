import {beforeEach,expect,it} from 'vitest';
import {recordPilotRound} from './progress';
import {CHALLENGES} from './challenges';
beforeEach(()=>localStorage.clear());
it('saves only personal practice results and never a wallet or daily mission',()=>{
  localStorage.setItem('wingo:bonus','{"balance":123}');
  const r=recordPilotRound({slug:'brick-breaker',defs:CHALLENGES,metrics:{bricks:630,waves:15,bestRally:630,powerups:30},score:14_100});
  expect(r.closed).toHaveLength(15);expect(Object.keys(localStorage).sort()).toEqual(['brick-breaker:ladder','wingo:best:brick-breaker','wingo:bonus']);
  expect(localStorage.getItem('wingo:bonus')).toBe('{"balance":123}');
});
it('does not skip an unmet earlier challenge',()=>{
  const r=recordPilotRound({slug:'brick-breaker',defs:CHALLENGES,metrics:{bricks:5,waves:15,bestRally:630,powerups:30},score:100});
  expect(r.closed).toHaveLength(1);
});
