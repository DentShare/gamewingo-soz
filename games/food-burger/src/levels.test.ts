import {describe,it,expect} from 'vitest';
import {LEVELS,TOTAL,PATIENCE_FROM,shiftFor,levelDef,patienceBudget} from './levels';
import {starsFor} from '@gamewingo/game-progress';
import {getRecipe} from '@gamewingo/food-truck/catalog';
import {createOrder} from '@gamewingo/food-truck/core';
import {Shift} from './shift';

describe('burger ladder',()=>{
 it('has 20 deterministic levels whose orders are valid burger orders',()=>{
  expect(LEVELS).toHaveLength(TOTAL);
  for(const l of LEVELS){
   expect(shiftFor(l.n)).toEqual(l.params.orders);
   l.params.orders.forEach((o,i)=>{
    expect(o.length).toBeGreaterThanOrEqual(1);expect(o.length).toBeLessThanOrEqual(3);
    expect(getRecipe(o[0]).assembly).toBe('stack');
    expect(o.slice(1).every(id=>getRecipe(id).assembly==='ready')).toBe(true);
    expect(new Set(o).size).toBe(o.length);
    expect(()=>createOrder('t'+i,'burger',o.map(recipeId=>({recipeId,quantity:1})))).not.toThrow();
   });
  }
 });
 it('never serves a recipe before its catalog unlock and introduces it on that level',()=>{
  for(const l of LEVELS){
   for(const id of l.params.orders.flat())expect(getRecipe(id).unlock).toBeLessThanOrEqual(l.n);
   const fresh=l.params.orders.flat().filter(id=>getRecipe(id).unlock===l.n);
   for(const id of ['burger_cheese','burger_fries','burger_cola','burger_double','burger_vegetable'])
    if(getRecipe(id).unlock===l.n)expect(fresh).toContain(id);
  }
 });
 it('follows the design ladder: one guest and hints first, two guests from 11, two recipes from 7',()=>{
  expect(LEVELS.slice(0,10).every(l=>l.params.active===1)).toBe(true);
  expect(LEVELS.slice(10).every(l=>l.params.active===2)).toBe(true);
  expect(LEVELS.slice(0,3).every(l=>l.params.hint==='steps')).toBe(true);
  expect(LEVELS.slice(6).every(l=>l.params.hint==='none')).toBe(true);
  expect(LEVELS.slice(0,4).every(l=>l.params.orders.every(o=>o.length===1))).toBe(true);
  for(const l of LEVELS.slice(6))expect(new Set(l.params.orders.map(o=>o[0])).size).toBeGreaterThanOrEqual(2);
  const sizes=LEVELS.map(l=>l.params.orders.length);
  expect(sizes).toEqual([...sizes].sort((a,b)=>a-b));
 });
 it('clamps out-of-range level numbers',()=>{expect(levelDef(0).n).toBe(1);expect(levelDef(99).n).toBe(TOTAL)});
});

describe('shift from a level',()=>{
 it('one-guest level keeps the second place empty and refills the first',()=>{
  const s=new Shift([['burger_classic'],['burger_classic']],1),t=s.tickets[0]!;
  expect(s.tickets[1]).toBeNull();s.settle(t);
  for(const id of getRecipe('burger_classic').layers){s.add(t,id);s.settle(t)}
  s.put(t);s.settle(t);s.serve(t);s.finish(t);
  expect(s.tickets[0]!.index).toBe(1);expect(s.tickets[1]).toBeNull();expect(s.done).toBe(false);
 });
 it('counts assembly mistakes but not busy or repeated taps',()=>{
  const s=new Shift([['burger_classic']],1),t=s.current!;s.settle(t);
  s.add(t,'beef_patty');s.add(t,'cucumber');s.add(t,'bun_bottom');s.add(t,'bun_bottom');s.settle(t);s.add(t,'bun_bottom');s.add(t,'bun_top');
  expect(s.mistakes).toBe(3);
 });
 it('suggests the next canonical step, then transfer, sides and serving',()=>{
  const s=new Shift([['burger_classic','burger_fries']],1),t=s.current!;s.settle(t);
  const layers=getRecipe('burger_classic').layers;
  for(const id of layers){expect(s.nextStep(t)).toBe(id);s.add(t,id);expect(s.nextStep(t)).toBeNull();s.settle(t)}
  expect(s.nextStep(t)).toBe('put');s.put(t);s.settle(t);
  expect(s.nextStep(t)).toBe('fries_ready');s.add(t,'fries_ready');s.settle(t);
  expect(s.nextStep(t)).toBe('serve');
 });
});

describe('kitchen timing and patience',()=>{
 it('teaches without burning or patience on levels 1–3',()=>{
  for(const n of [1,2,3]){const p=levelDef(n).params;expect(p.patience).toBe(false);expect(p.timing.grillBurn).toBe(Infinity);expect(p.timing.fryBurn).toBe(Infinity)}
  expect(levelDef(PATIENCE_FROM).params.patience).toBe(true);
 });
 it('tightens burn windows and patience along the ladder',()=>{
  const a=levelDef(4).params,b=levelDef(TOTAL).params;
  expect(b.timing.grillBurn).toBeLessThan(a.timing.grillBurn);expect(b.patienceFactor).toBeLessThan(a.patienceFactor);
  expect(b.timing.grillBurn).toBeGreaterThan(b.timing.grillCook/2);
 });
 it('gives every order enough patience for a careful beginner',()=>{
  for(const d of LEVELS)for(const o of d.params.orders){
   const budget=patienceBudget(o,d.params);
   // Новичок: секунда на тап по каждому шагу + ожидание гриля; терпения должно хватать с запасом.
   expect(budget).toBeGreaterThan((o.length+6)*1000+d.params.timing.grillCook);
  }
 });
 it('scores stars by hearts: perfect shift is gold, calm levels forgive one slip',()=>{
  for(const d of LEVELS){const max=3*d.params.orders.length;expect(starsFor(d.goals,max)).toBe(3);expect(d.goals.higherIsBetter).toBe(true)}
  expect(starsFor(levelDef(1).goals,3*levelDef(1).params.orders.length-1)).toBe(2);
 });
});
