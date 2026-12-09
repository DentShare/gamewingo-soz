import {describe,it,expect} from 'vitest';
import {Shift,moodOf} from './shift';
import {getRecipe} from '@gamewingo/food-truck/catalog';
describe('two customer shift',()=>{
 it('keeps two independent drafts while changing selection',()=>{const s=new Shift(),a=s.tickets[0]!,b=s.tickets[1]!;s.settle(a);s.settle(b);s.add(a,'bun_bottom');s.select(1);s.add(b,'bun_bottom');s.settle(a);expect(a.dish.added).toEqual(['bun_bottom']);expect(b.dish.added).toEqual(['bun_bottom']);expect(a.order.id).not.toBe(b.order.id)});
 it('rejects filling before base and closing before filling',()=>{const s=new Shift(),t=s.current!;s.settle(t);expect(s.add(t,'beef_patty')).toEqual({ok:false,reason:'base-first'});s.add(t,'bun_bottom');s.settle(t);expect(s.add(t,'bun_top')).toEqual({ok:false,reason:'filling-first'})});
 it('reserves one portion against repeated taps',()=>{const s=new Shift(),t=s.current!;s.settle(t);s.add(t,'bun_bottom');expect(s.add(t,'bun_bottom')).toEqual({ok:false,reason:'busy'});s.settle(t);expect(s.add(t,'bun_bottom')).toEqual({ok:false,reason:'enough'})});
 it('routes sides only to their order and cannot deliver incomplete tray',()=>{const s=new Shift();s.fill(0);const t=s.current!;s.settle(t);expect(s.add(t,'fries_ready').ok).toBe(true);s.settle(t);expect(t.tray.items).toEqual(['burger_fries']);expect(s.tickets[1]!.tray.items).toEqual([]);expect(s.serve(t)).toBe(false)});
 it('finishes exactly once even if departure callback repeats',()=>{const s=new Shift(),t=s.current!;s.settle(t);for(const id of getRecipe(t.dish.recipeId).layers){s.add(t,id);s.settle(t)}expect(s.put(t)).toBe(true);s.settle(t);expect(s.put(t)).toBe(false);expect(s.serve(t)).toBe(true);expect(s.finish(t)).toBe(true);expect(s.finish(t)).toBe(false);expect(s.completed).toBe(1)});
 it('requires both patties and cheese portions for a double burger',()=>{const s=new Shift();s.next=4;const t=s.fill(0)!;s.settle(t);for(const id of ['bun_bottom','mayo','beef_patty','cheese_slice','lettuce']){s.add(t,id);s.settle(t)}expect(s.add(t,'bun_top').ok).toBe(false);for(const id of ['beef_patty','cheese_slice','bun_top']){expect(s.add(t,id).ok).toBe(true);s.settle(t)}expect(t.dish.status).toBe('ready')});
});
describe('customer patience',()=>{
 const build=(s:Shift,t=s.current!)=>{for(const id of getRecipe(t.dish.recipeId).layers){s.add(t,id);s.settle(t)}s.put(t);s.settle(t)};
 it('stays calm and gives full hearts without a patience rule',()=>{const s=new Shift([['burger_classic']],1),t=s.current!;s.settle(t);expect(s.tick(1e9)).toEqual([]);build(s);expect(s.serve(t)).toBe(true);expect(t.hearts).toBe(3);expect(s.score()).toBe(3)});
 it('melts only while the customer waits and moods follow the bar',()=>{
  const s=new Shift([['burger_classic']],1,()=>1000),t=s.current!;
  s.tick(500);expect(t.patience).toBe(1000);// ещё подходит к стойке
  s.settle(t);expect(moodOf(t)).toBe('happy');s.tick(500);expect(moodOf(t)).toBe('calm');s.tick(300);expect(moodOf(t)).toBe('impatient');s.tick(150);expect(moodOf(t)).toBe('angry');
 });
 it('gives fewer hearts to a customer who waited long',()=>{const s=new Shift([['burger_classic']],1,()=>1000),t=s.current!;s.settle(t);s.tick(500);build(s);s.serve(t);expect(t.hearts).toBe(2);expect(s.hearts).toBe(2)});
 it('lets an out-of-patience customer leave, but never mid-animation',()=>{
  const s=new Shift([['burger_classic'],['burger_classic']],1,()=>1000),t=s.current!;s.settle(t);s.add(t,'bun_bottom');
  expect(s.tick(2000)).toEqual([]);expect(t.lost).toBe(false);
  s.settle(t);const left=s.tick(1);expect(left).toEqual([t]);expect(t.lost).toBe(true);expect(s.lost).toBe(1);
  expect(s.add(t,'beef_patty')).toEqual({ok:false,reason:'busy'});expect(s.serve(t)).toBe(false);
  expect(s.finish(t)).toBe(true);expect(s.current!.index).toBe(1);expect(s.score()).toBe(0);
 });
 it('check() is a dry run and miss() counts only real mistakes',()=>{
  const s=new Shift([['burger_classic']],1),t=s.current!;s.settle(t);
  expect(s.check(t,'beef_patty')).toBe('base-first');expect(t.dish.added).toEqual([]);expect(s.mistakes).toBe(0);
  s.miss('base-first');s.miss('enough');expect(s.mistakes).toBe(1);
  expect(s.check(t,'fries_ready')).toBe('wrong');
 });
 it('score subtracts mistakes and burnt food but never goes negative',()=>{const s=new Shift([['burger_classic']],1),t=s.current!;s.settle(t);build(s);s.serve(t);s.miss('wrong');expect(s.score(1)).toBe(1);expect(s.score(9)).toBe(0)});
});
