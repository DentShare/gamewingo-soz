import {describe,it,expect} from 'vitest';
import {Shift} from './shift';
import {getRecipe} from '@gamewingo/food-truck/catalog';
describe('two customer shift',()=>{
 it('keeps two independent drafts while changing selection',()=>{const s=new Shift(),a=s.tickets[0]!,b=s.tickets[1]!;s.settle(a);s.settle(b);s.add(a,'bun_bottom');s.select(1);s.add(b,'bun_bottom');s.settle(a);expect(a.dish.added).toEqual(['bun_bottom']);expect(b.dish.added).toEqual(['bun_bottom']);expect(a.order.id).not.toBe(b.order.id)});
 it('rejects filling before base and closing before filling',()=>{const s=new Shift(),t=s.current!;s.settle(t);expect(s.add(t,'beef_patty')).toEqual({ok:false,reason:'base-first'});s.add(t,'bun_bottom');s.settle(t);expect(s.add(t,'bun_top')).toEqual({ok:false,reason:'filling-first'})});
 it('reserves one portion against repeated taps',()=>{const s=new Shift(),t=s.current!;s.settle(t);s.add(t,'bun_bottom');expect(s.add(t,'bun_bottom')).toEqual({ok:false,reason:'busy'});s.settle(t);expect(s.add(t,'bun_bottom')).toEqual({ok:false,reason:'enough'})});
 it('routes sides only to their order and cannot deliver incomplete tray',()=>{const s=new Shift();s.fill(0);const t=s.current!;s.settle(t);expect(s.add(t,'fries_ready').ok).toBe(true);s.settle(t);expect(t.tray.items).toEqual(['burger_fries']);expect(s.tickets[1]!.tray.items).toEqual([]);expect(s.serve(t)).toBe(false)});
 it('finishes exactly once even if departure callback repeats',()=>{const s=new Shift(),t=s.current!;s.settle(t);for(const id of getRecipe(t.dish.recipeId).layers){s.add(t,id);s.settle(t)}expect(s.put(t)).toBe(true);s.settle(t);expect(s.put(t)).toBe(false);expect(s.serve(t)).toBe(true);expect(s.finish(t)).toBe(true);expect(s.finish(t)).toBe(false);expect(s.completed).toBe(1)});
 it('requires both patties and cheese portions for a double burger',()=>{const s=new Shift();s.next=4;const t=s.fill(0)!;s.settle(t);for(const id of ['bun_bottom','mayo','beef_patty','cheese_slice','lettuce']){s.add(t,id);s.settle(t)}expect(s.add(t,'bun_top').ok).toBe(false);for(const id of ['beef_patty','cheese_slice','bun_top']){expect(s.add(t,id).ok).toBe(true);s.settle(t)}expect(t.dish.status).toBe('ready')});
});
