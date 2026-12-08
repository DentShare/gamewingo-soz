import {afterEach,it,expect,vi} from 'vitest';import {createSession} from './session';import {createRound} from '../core/round';
afterEach(()=>vi.restoreAllMocks());
it('reports a result once, with no API or reward calls',()=>{
  const s=createSession('ru'),post=vi.spyOn(window.parent,'postMessage'),fetch=vi.spyOn(globalThis,'fetch'),w=createRound();w.ended='win';w.score=200;w.elapsedMs=4000;
  s.finish(w);expect(post).not.toHaveBeenCalled();s.beginRound();s.start();s.start();s.finish(w);s.finish(w);
  expect(post.mock.calls.map(c=>c[0].type)).toEqual(['GAME_START','GAME_OVER','GAME_EVENT']);expect(post.mock.calls[1][0]).toMatchObject({score:200,durationMs:4000});expect(fetch).not.toHaveBeenCalled();s.destroy();
});
it('accepts host locale and excludes tutorial results',()=>{const s=createSession('ru'),post=vi.spyOn(window.parent,'postMessage');s.applyInit({type:'INIT',locale:'uz',sessionId:'host',authToken:'unused',apiBaseUrl:'unused'});expect(s.locale).toBe('uz');const w=createRound(1,true);w.ended='win';s.start();s.finish(w);expect(post).toHaveBeenCalledTimes(1);s.destroy();});
