import {describe,it,expect,vi,beforeEach} from 'vitest';
vi.mock('@gamewingo/game-ui',async importOriginal=>({...await importOriginal<typeof import('@gamewingo/game-ui')>(),playSound:vi.fn(),motionAllowed:()=>true}));
import {playSound} from '@gamewingo/game-ui';
import {create,engine,rock} from './world';
import {feedback} from './feedback';
describe('combat feedback',()=>{
 it('shows the final damage effect before the defeat screen',()=>{const s=create();s.lives=1;s.invincible=0;s.rocks=[rock(s,180,400,0,0)];engine.step(s,.001);expect(s.lives).toBe(0);expect(s.ended).toBe(null);engine.step(s,.4);expect(s.ended).toBe(null);engine.step(s,.5);expect(s.ended).toBe('lose')});
 beforeEach(()=>vi.mocked(playSound).mockClear());
 it('plays nonlethal impacts and rate limits rapid hits',()=>{const s=create();s.hits=1;feedback(s);expect(playSound).toHaveBeenCalledWith('tap');s.hits++;s.clockMs=20;feedback(s);expect(playSound).toHaveBeenCalledTimes(1);s.clockMs=100;s.hits++;feedback(s);expect(playSound).toHaveBeenCalledTimes(2)});
 it('emits pickup sound only once',()=>{const s=create();s.drops=[{x:180,y:400,kind:1}];engine.step(s,.01);feedback(s);feedback(s);expect(playSound).toHaveBeenCalledTimes(1);expect(playSound).toHaveBeenCalledWith('coin');expect(s.powerKind).toBe(1);expect(s.powerFx).toBeGreaterThan(1)});
 it('distinguishes lost life from shield absorption',()=>{for(const shield of [0,1]){const s=create();s.invincible=0;s.shield=shield;s.rocks=[rock(s,180,400,0,0)];engine.step(s,.001);expect(s.damageFx>0).toBe(!shield);expect(s.shieldFx>0).toBe(!!shield);expect(s.lives).toBe(shield?3:2);s.rocks=[];engine.step(s,1);expect(s.damageFx+s.shieldFx).toBe(0)}});
 it('counts bullet contact without requiring destruction',()=>{const s=create();s.fire=1;s.spawn=10;s.rocks=[rock(s,180,200,2,0)];s.bullets=[{x:180,y:220}];engine.step(s,.01);expect(s.hits).toBe(1);expect(s.kills).toBe(0)});
});
