import {afterEach,expect,it,vi} from 'vitest';
import {createArena} from '../core/arena';import {createSession} from './session';
afterEach(()=>vi.restoreAllMocks());
it('sends once per run with no reward or score API request',()=>{
  const s=createSession('ru'),post=vi.spyOn(window.parent,'postMessage'),fetch=vi.spyOn(globalThis,'fetch');
  const world=createArena();world.ended='time';world.score=200;world.elapsedMs=1500;
  s.finish(world);expect(post).not.toHaveBeenCalled();s.beginRound();s.start();s.start();s.finish(world);s.finish(world);
  expect(post.mock.calls.map(c=>c[0].type)).toEqual(['GAME_START','GAME_OVER','GAME_EVENT']);
  expect(post.mock.calls[1][0]).toMatchObject({score:200,durationMs:1500});expect(fetch).not.toHaveBeenCalled();s.destroy();
});
it('supports a new run and host locale without sending training scores',()=>{
  const s=createSession('ru'),post=vi.spyOn(window.parent,'postMessage');
  s.applyInit({type:'INIT',locale:'uz',sessionId:'host',authToken:'unused',apiBaseUrl:'unused'});expect(s.locale).toBe('uz');
  s.beginRound();s.start();const world=createArena(1,true);world.ended='time';s.finish(world);expect(post).toHaveBeenCalledTimes(1);
  s.beginRound();s.start();expect(post).toHaveBeenCalledTimes(2);s.destroy();
});
