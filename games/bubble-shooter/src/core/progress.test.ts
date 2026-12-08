import { beforeEach,it,expect } from 'vitest';
import { createBoard } from './board';import { recordPilotLevel } from './progress';
beforeEach(()=>localStorage.clear());
it('only a cleared non-training level writes the ladder, with no wallet/day mutation',()=>{
  localStorage.setItem('wingo:bonus','{"balance":123}');localStorage.setItem('wingo:day','unchanged');
  const s=createBoard();expect(recordPilotLevel(s)).toBe(0);s.ended='shots';expect(recordPilotLevel(s)).toBe(0);expect(localStorage.getItem('bubble-shooter:ladder')).toBeNull();
  s.ended='win';s.training=true;expect(recordPilotLevel(s)).toBe(0);s.training=false;expect(recordPilotLevel(s)).toBe(3);
  expect(JSON.parse(localStorage.getItem('bubble-shooter:ladder')!).stars).toEqual([3]);expect(localStorage.getItem('wingo:bonus')).toBe('{"balance":123}');expect(localStorage.getItem('wingo:day')).toBe('unchanged');expect(localStorage.getItem('wingo:stats')).toBeNull();
});
