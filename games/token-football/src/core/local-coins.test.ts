import {it,expect,beforeEach} from 'vitest';
import {localFootballCoins,settleLocalFootball} from '../../../../packages/game-progress/src/local-football';
beforeEach(()=>localStorage.clear());
it('awards the two local players once without touching campaign or wallet',()=>{
 localStorage.setItem('wallet','unchanged');const match={};expect(settleLocalFootball(match,1)).toEqual([10,20]);expect(settleLocalFootball(match,1)).toEqual([10,20]);expect(localFootballCoins()).toEqual([10,20]);expect(localStorage.getItem('wallet')).toBe('unchanged');expect(localStorage.length).toBe(2);
});
it('does not award unfinished matches and recovers corrupt storage',()=>{localStorage.setItem('wingo:football:local-coins:v1','broken');expect(localFootballCoins()).toEqual([0,0]);settleLocalFootball({},null);expect(localFootballCoins()).toEqual([0,0]);});
