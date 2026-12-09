import {describe,expect,it} from 'vitest';
import {Appliance,createAppliances} from './appliances';

describe('Appliance',()=>{
 it('cooks, waits ready and burns by time only',()=>{
  const a=new Appliance({output:'beef_patty',slots:2,cookMs:1000,burnMs:500});
  expect(a.load()).toBe(0);expect(a.load()).toBe(1);expect(a.load()).toBe(-1);expect(a.full).toBe(true);
  expect(a.tick(999)).toEqual([]);expect(a.busy).toBe(true);
  expect(a.tick(1)).toEqual([{slot:0,to:'ready'},{slot:1,to:'ready'}]);
  expect(a.progress(0)).toBe(0);
  a.tick(250);expect(a.progress(0)).toBeCloseTo(.5);
  expect(a.take(a.readySlot())).toBe(true);
  expect(a.tick(250)).toEqual([{slot:1,to:'burnt'}]);expect(a.burnt).toBe(1);
  expect(a.take(1)).toBe(false);expect(a.discard(1)).toBe(true);expect(a.slots.every(s=>s.state==='empty')).toBe(true);
 });
 it('carries overflow time from cooking into the ready state',()=>{
  const a=new Appliance({output:'fries_ready',slots:1,cookMs:100,burnMs:50});a.load();
  expect(a.tick(160)).toEqual([{slot:0,to:'ready'},{slot:0,to:'burnt'}]);
 });
 it('picks the patty closest to burning first',()=>{
  const a=new Appliance({output:'beef_patty',slots:2,cookMs:100,burnMs:1000});a.load();a.tick(50);a.load();a.tick(60);a.tick(50);
  expect(a.readySlot()).toBe(0);
 });
 it('never burns cola and on teaching timings',()=>{
  const k=createAppliances({grillCook:10,grillBurn:Infinity,fryCook:10,fryBurn:Infinity,pour:10});
  for(const a of [k.grill,k.fryer,k.cola]){a.load();a.tick(1e9);expect(a.slots[0].state).toBe('ready');expect(a.progress(0)).toBe(0)}
 });
});
