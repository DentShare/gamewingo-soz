import {beforeEach,describe,it,expect} from 'vitest';
import {create,engine,deploy,moveSheep,TYPES} from './world';
beforeEach(()=>localStorage.clear());
describe('match-only coins',()=>{
 it('allows either paid role after the first crossing, before victory',()=>{
  for(const weight of [2,3]){
   const s=create();deploy(s,0,0);s.sheep[0].x=355;engine.step(s,.2);
   expect(s.goals).toBe(1);expect(s.celebrate).toBe(0);
   expect(deploy(s,1,0,weight)).toBe(true);
   expect(s.coins).toBe(5-TYPES[weight-1].cost);
  }
 });
 it('makes a scout affordable from a single successful defence',()=>{
  const s=create();deploy(s,0,1);s.sheep[0].x=355;engine.step(s,.01);
  expect(deploy(s,1,0,2)).toBe(true);expect(s.coins).toBe(0);
 });
 it('gives the scout a clear speed advantage and the ram a winning push against three basic enemies',()=>{
  const free=create(),scout=create();scout.coins=3;
  deploy(free,0,0);deploy(scout,0,0,2);
  for(let i=0;i<120;i++){moveSheep(free,1/120);moveSheep(scout,1/120);}
  expect(scout.sheep[0].x-24).toBeGreaterThan((free.sheep[0].x-24)*1.5);
  const s=create();s.coins=5;deploy(s,0,0,3);s.sheep[0].x=140;
  for(let i=0;i<3;i++){deploy(s,0,1);s.sheep[s.sheep.length-1].x=176+i*36;}
  moveSheep(s,1/120);
  expect(s.sheep).toHaveLength(4);
  expect(s.sheep.every(q=>q.contact&&q.vx>0)).toBe(true);
 });
 it('ignores legacy savings without touching any wallet',()=>{
  localStorage.setItem('wingo:sheep-lanes:coins:v1','9999');
  localStorage.setItem('platform-wallet','500');
  for(let n=1;n<=15;n++)expect(create(n).coins).toBe(0);
  expect(localStorage.getItem('wingo:sheep-lanes:coins:v1')).toBe('9999');
  expect(localStorage.getItem('platform-wallet')).toBe('500');
 });
 it('keeps a free sheep available after cooldown',()=>{
  const s=create();expect(deploy(s,0,0)).toBe(true);expect(deploy(s,1,0)).toBe(false);
  engine.step(s,1.51);expect(deploy(s,1,0)).toBe(true);expect(s.coins).toBe(0);
 });
 it('charges successful purchases only',()=>{
  const s=create();s.coins=8;expect(deploy(s,0,0,2)).toBe(true);expect(s.coins).toBe(5);
  expect(deploy(s,0,0,2)).toBe(false);expect(s.coins).toBe(5);
  s.cooldown=0;expect(deploy(s,1,0,3)).toBe(true);expect(s.spent).toBe(8);
  s.cooldown=0;expect(deploy(s,2,0,2)).toBe(false);expect(s.coins).toBe(0);
 });
 it('rewards a crossing once, resets on retry and next level',()=>{
  const s=create();s.goals=2;deploy(s,0,0);s.sheep[0].x=355;engine.step(s,.01);
  expect(s.coins).toBe(5);engine.step(s,1);engine.step(s,1);expect(s.earned).toBe(5);
  expect(create(1).coins).toBe(0);expect(create(2).coins).toBe(0);expect(localStorage.length).toBe(0);
 });
 it('rewards pushing out an enemy without a false goal',()=>{
  const s=create();deploy(s,0,1);s.sheep[0].x=355;engine.step(s,.01);
  expect(s.coins).toBe(3);expect(s.goals).toBe(0);
 });
});
