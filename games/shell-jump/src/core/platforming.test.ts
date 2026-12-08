import {describe,it,expect} from 'vitest';
import {advance,send} from '@gamewingo/game-pilot/core';
import {create,jump,engine} from './world';

describe('shell platforming',()=>{
 it('builds 15 distinct short courses with safe starts and exits',()=>{
  const layouts=new Set<string>();for(let level=1;level<=15;level++){
   const s=create(level);layouts.add(JSON.stringify(s.platforms));expect(s.platforms.length).toBeLessThanOrEqual(8);
   expect(s.platforms[0].kind).toBe('solid');expect(s.platforms[s.platforms.length-1].kind).toBe('solid');
   for(let i=1;i<s.platforms.length;i++){expect(s.platforms[i-1].y-s.platforms[i].y).toBeLessThan(90);expect(s.platforms[i].x-s.platforms[i-1].x).toBeLessThan(150);}
  }expect(layouts.size).toBe(15);
 });
 it('ignores the scenery and counts only successful jumps',()=>{
  const s=create();send(engine,s,{phase:'down',x:290,y:200});expect(s.activated).toBe(false);
  expect(jump(s)).toBe(true);expect(jump(s)).toBe(true);expect(jump(s)).toBe(false);expect(s.actions).toBe(2);expect(s.shells).toHaveLength(1);expect(s.shells[0].kind).toBe('shell');
 });
 it('allows a late jump just after walking off the edge',()=>{
  const s=create();s.x=140;s.vx=190;s.activated=true;advance(engine,s,20);expect(s.onGround).toBe(false);expect(s.grace).toBeGreaterThan(0);expect(jump(s)).toBe(true);expect(s.jumps).toBe(1);
 });
 it('can land on its shell and restores two jumps',()=>{
  const s=create();jump(s);advance(engine,s,100);jump(s);const p=s.shells[0];s.x=p.x+15;s.y=p.y-20;s.vx=0;s.vy=120;s.grace=0;
  for(let i=0;i<10&&!s.onGround;i++)advance(engine,s,10);
  expect(s.onGround).toBe(true);expect(s.support).toBe(p.index);expect(s.jumps).toBe(0);expect(s.landed).toBe(0);
 });
 it('expires abandoned shells and cancel clears buffered input',()=>{
  const s=create();jump(s);jump(s);s.shells[0].age=6.99;advance(engine,s,20);expect(s.shells).toHaveLength(0);
  s.buffer=.1;s.direction=1;engine.cancel(s);expect(s.buffer).toBe(0);expect(s.direction).toBe(0);
 });
 it('buffers a press shortly before landing without allowing a third air jump',()=>{
  const s=create();s.activated=true;s.x=80;s.y=341;s.vy=180;s.jumps=2;s.onGround=false;s.grace=0;
  send(engine,s,{phase:'down',x:291,y:435});expect(s.buffer).toBeGreaterThan(0);expect(s.jumps).toBe(2);
  for(let i=0;i<5;i++)advance(engine,s,10);
  expect(s.jumps).toBe(1);expect(s.vy).toBeLessThan(0);expect(s.actions).toBe(1);expect(s.buffer).toBe(0);
 });
 it('carries a grounded rider with a moving platform',()=>{
  const s=create(6),p=s.platforms[2];s.activated=true;s.x=p.x+35;s.y=p.y-14;s.support=2;s.landed=2;
  const relative=s.x-p.x;advance(engine,s,50);expect(s.x-p.x).toBeCloseTo(relative);expect(p.x).not.toBe(p.baseX);expect(s.onGround).toBe(true);
 });
 it('fragile platforms break after warning and recover later',()=>{
  const s=create(11),p=s.platforms[3];s.activated=true;p.trigger=0;
  for(let i=0;i<130;i++)advance(engine,s,10);expect(p.gone).toBeGreaterThan(0);
  for(let i=0;i<270;i++)advance(engine,s,10);expect(p.gone).toBe(0);expect(p.trigger).toBe(-1);
 });
 it('falling restores a stable checkpoint and clears held direction',()=>{
  const s=create(11);s.activated=true;s.checkpoint=1;s.landed=3;s.y=s.platforms[1].y+240;s.x=s.platforms[1].x;s.direction=1;s.score=225;
  advance(engine,s,10);expect(s.errors).toBe(1);expect(s.lives).toBe(2);expect(s.direction).toBe(0);expect(s.support).toBe(1);expect(s.score).toBe(225);expect(s.recovery).toBeGreaterThan(0);
  s.paused=true;const saved=JSON.stringify(s);advance(engine,s,100);expect(JSON.stringify(s)).toBe(saved);
 });
 it('does not win merely by reaching door x while on an unrelated shell',()=>{
  const s=create();s.activated=true;const p=s.platforms[s.platforms.length-1];s.x=s.finishX;s.y=p.y+55;s.vy=20;s.onGround=false;
  s.shells.push({x:s.x-15,y:s.y+14,w:30,index:-1,baseX:s.x-15,kind:'shell',age:0,trigger:-1,gone:0});advance(engine,s,10);expect(s.onGround).toBe(true);expect(s.ended).toBeNull();
 });
});
