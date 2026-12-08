import {describe,it,expect} from 'vitest';
import {createBoard,begin,extend,commit} from '../core/board';
import {InkAnimation,gesturePoints,roundedPath,pathLength,trimPath,ribbon} from './ink';
describe('presentation-only flowing ink',()=>{
 it('builds a single ribbon with rounded caps and finite coordinates',()=>{const p=ribbon([{x:0,y:0},{x:70,y:0}],10);expect(p.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y))).toBe(true);expect(Math.min(...p.map(q=>q.x))).toBeCloseTo(-5);expect(Math.max(...p.map(q=>q.x))).toBeCloseTo(75);expect(Math.max(...p.map(q=>q.y))).toBe(5);});
 it('rounds elbows inside occupied cell bounds',()=>{const p=roundedPath([{x:0,y:0},{x:70,y:0},{x:70,y:70}],14);expect(p.length).toBeGreaterThan(3);expect(p.every(q=>q.x>=0&&q.x<=70&&q.y>=0&&q.y<=70)).toBe(true);expect(p.some(q=>q.x<70&&q.x>56&&q.y>0&&q.y<14)).toBe(true);});
 it('reveals an exact fractional length',()=>{expect(trimPath([{x:0,y:0},{x:70,y:0},{x:70,y:70}],90)).toEqual([{x:0,y:0},{x:70,y:0},{x:70,y:20}]);});
 it('moves within a cell without changing logic',()=>{const s=createBoard();s.pairs[0].solution=[{x:0,y:0},{x:4,y:0}];begin(s,{x:0,y:0});const before=JSON.stringify(s),p=gesturePoints(s,{x:.8,y:.5});expect(p[p.length-1].x).toBeCloseTo(.8*352/5);expect(JSON.stringify(s)).toBe(before);expect(s.moves).toBe(0);});
 it('blocks cosmetic ink towards a foreign endpoint',()=>{const s=createBoard();s.pairs[0].solution=[{x:0,y:0},{x:4,y:0}];s.pairs[1].solution=[{x:1,y:0},{x:4,y:4}];begin(s,{x:0,y:0});expect(gesturePoints(s,{x:.9,y:.5})).toHaveLength(1);});
 it('settles without changing score, paths or clocks',()=>{const s=createBoard(),p=s.pairs[0].solution;begin(s,p[0]);p.slice(1).forEach(c=>extend(s,c));commit(s);const before=JSON.stringify(s),ink=new InkAnimation();ink.sync(s,null);ink.advance(16);expect(ink.lines[0].length).toBeGreaterThan(0);expect(ink.lines[0].length).toBeLessThan(pathLength(ink.lines[0].points));for(let i=0;i<40;i++)ink.advance(16);expect(ink.settled).toBe(true);expect(JSON.stringify(s)).toBe(before);});
 it('reduced motion and cancellation reset are immediate',()=>{const s=createBoard();s.paths[0]=s.pairs[0].solution;const ink=new InkAnimation();ink.sync(s,null);ink.advance(0,true);expect(ink.settled).toBe(true);expect(ink.lines[0].pulse).toBe(0);s.paths[0]=[];ink.reset(s);expect(ink.lines[0].alpha).toBe(0);});
});
