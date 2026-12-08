import { afterEach,it,expect,vi } from 'vitest';import { createSession } from './session';import { createBoard } from '../core/board';
afterEach(()=>vi.restoreAllMocks());
it('emits one start/result with facts, never calls the reward API',()=>{
  const s=createSession('ru'),post=vi.spyOn(window.parent,'postMessage'),fetch=vi.spyOn(globalThis,'fetch'),w=createBoard();
  w.ended='win';w.score=500;w.elapsedMs=2000;s.finish(w);expect(post).not.toHaveBeenCalled();s.beginRound();s.start();s.start();s.finish(w);s.finish(w);
  expect(post.mock.calls.map(c=>c[0].type)).toEqual(['GAME_START','GAME_OVER','GAME_EVENT']);expect(post.mock.calls[1][0]).toMatchObject({score:500,durationMs:2000});expect(fetch).not.toHaveBeenCalled();s.destroy();
});
it('accepts host locale and excludes tutorial from results',()=>{
  const s=createSession('ru'),post=vi.spyOn(window.parent,'postMessage');s.applyInit({type:'INIT',locale:'uz',sessionId:'host',authToken:'unused',apiBaseUrl:'unused'});expect(s.locale).toBe('uz');
  const w=createBoard(1,1,true);w.ended='win';s.start();s.finish(w);expect(post).toHaveBeenCalledTimes(1);s.beginRound();s.start();expect(post).toHaveBeenCalledTimes(2);s.destroy();
});
