import {describe,it,expect} from 'vitest';
import {advance,send} from '@gamewingo/game-pilot/core';
import {create,engine,ground,height,LEVELS} from './world';

describe('hill driving',()=>{
 it('has 15 different continuous tracks and in-range fuel',()=>{
  expect(new Set(LEVELS.map(c=>JSON.stringify(c.profile))).size).toBe(15);
  for(let level=1;level<=15;level++){
   const s=create(level);for(let x=0;x<s.finish;x+=2){expect(height(s,x)).toBeGreaterThan(185);expect(Math.abs(height(s,x+1)-height(s,x))).toBeLessThan(2);}
   expect(s.coins.every(x=>x>55&&x<s.finish)).toBe(true);
  }
 });
 it('starts only on a pedal; move is not a new action; cancel releases',()=>{
  const s=create();send(engine,s,{phase:'down',x:280,y:200});expect(s.activated).toBe(false);
  send(engine,s,{phase:'down',x:280,y:435});send(engine,s,{phase:'move',x:285,y:435});expect(s.actions).toBe(1);
  send(engine,s,{phase:'move',x:180,y:435});expect(s.throttle).toBe(0);engine.cancel(s);expect(s.throttle).toBe(0);
 });
 it('braking reduces speed and releasing gas coasts',()=>{
  const s=create();send(engine,s,{phase:'down',x:280,y:435});for(let i=0;i<50;i++)advance(engine,s,20);
  const speed=s.vx;engine.cancel(s);advance(engine,s,100);expect(s.vx).toBeGreaterThan(0);expect(s.vx).toBeLessThan(speed);
  send(engine,s,{phase:'down',x:86,y:435});advance(engine,s,100);expect(s.vx).toBeLessThan(speed-20);
 });
 it('level 3 has an actual airborne interval and landing',()=>{
  const s=create(3);send(engine,s,{phase:'down',x:280,y:435});let air=0;
  for(let i=0;i<1500&&!s.ended;i++){advance(engine,s,10);if(!s.grounded)air+=.01;}
  expect(s.jumps).toBeGreaterThan(0);expect(s.landings).toBeGreaterThan(0);expect(air).toBeGreaterThan(.15);expect(s.ended).toBe('win');
 });
 it('pedals rotate in opposite directions in air',()=>{
  const a=create(),b=create();for(const s of [a,b]){s.grounded=false;s.y-=100;}
  send(engine,a,{phase:'down',x:280,y:435});send(engine,b,{phase:'down',x:86,y:435});advance(engine,a,100);advance(engine,b,100);expect(a.angle).toBeLessThan(b.angle);
 });
 it('bad landing uses one life, clears pedals and restores checkpoint without restoring pickups',()=>{
  const s=create(8);s.activated=true;s.checkpoint=400;s.x=560;s.y=ground(s,s.x).y-1;s.grounded=false;s.vy=100;s.angle=Math.PI;s.taken=[0];s.score=25;s.throttle=1;
  advance(engine,s,20);expect(s.errors).toBe(1);expect(s.lives).toBe(2);expect(s.x).toBe(400);expect(s.throttle).toBe(0);expect(s.recovery).toBeGreaterThan(0);expect(s.taken).toEqual([0]);expect(s.score).toBe(25);
  s.paused=true;const state=JSON.stringify(s);advance(engine,s,100);expect(JSON.stringify(s)).toBe(state);
 });
 it('fuel pickup is counted only once',()=>{
  const s=create();s.activated=true;s.x=s.coins[0];s.y=ground(s,s.x).y;advance(engine,s,10);expect(s.score).toBe(25);advance(engine,s,100);expect(s.score).toBe(25);expect(s.taken).toEqual([0]);
 });
 it('fuel exhaustion consumes one life then waits before restarting',()=>{
  const s=create();s.activated=true;s.fuel=.001;advance(engine,s,20);expect(s.lives).toBe(2);advance(engine,s,100);expect(s.lives).toBe(2);expect(s.fuel).toBe(70);
 });
});
