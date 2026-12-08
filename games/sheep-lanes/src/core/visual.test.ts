import {describe,it,expect} from 'vitest';
import type {GameObjects} from 'phaser';
import {create,type Sheep} from './world';
import {draw} from './painter';
import {sheepPose} from './visual';

const unit=(weight=1):Sheep=>({id:7,x:170,lane:1,team:0,weight,vx:58,age:1,contact:false});
function graphics(){
 const calls:unknown[][]=[];
 const g=new Proxy({}, {get:(_,name)=> (...args:unknown[])=>{calls.push([name,...args]);return g}}) as GameObjects.Graphics;
 return {g,calls};
}
describe('visual-only sheep polish',()=>{
 it('uses deterministic active-time poses and never modifies a sheep',()=>{
  const q=unit(),before=JSON.stringify(q);
  expect(sheepPose(q,2300)).toEqual(sheepPose(q,2300));
  expect(sheepPose(q,2300)).not.toEqual(sheepPose(q,2400));
  expect(JSON.stringify(q)).toBe(before);
 });
 it('removes gait, bounce, blinking, scarf motion and spawn scaling in reduced motion',()=>{
  for(const weight of [1,2,3]){
   const q=unit(weight);q.age=.01;
   expect(sheepPose(q,100,false)).toEqual(sheepPose(q,9600,false));
   expect(sheepPose(q,100,false)).toMatchObject({lift:0,stride:0,blink:false,ear:0,scarf:0,spawn:1});
  }
 });
 it('shows stronger ram bracing without changing speed or position',()=>{
  const a=unit(),b=unit(3);a.contact=b.contact=true;
  expect(sheepPose(b,0,false).sx).toBeGreaterThan(sheepPose(a,0,false).sx);
  expect(b.x).toBe(170);expect(b.vx).toBe(58);
 });
 it('all 15 levels draw finite geometry without changing economy, AI, entities or clocks',()=>{
  for(let level=1;level<=15;level++){
   const s=create(level);s.clockMs=2400;
   s.sheep=Array.from({length:18},(_,i)=>({...unit(1+i%3),id:i,x:50+(i%6)*48,lane:i%3,team:i%2 as 0|1,contact:i%3===0}));
   s.coinFx=[{x:200,y:140,age:.2,amount:5}];s.effects=[{x:338,lane:1,age:.2,team:0}];
   const before=JSON.stringify(s),{g,calls}=graphics();draw(g,s);
   expect(JSON.stringify(s)).toBe(before);
   expect(calls.length).toBeLessThan(5000);
   for(const call of calls)for(const arg of call.slice(1))if(typeof arg==='number')expect(Number.isFinite(arg)).toBe(true);
   expect(calls.filter(c=>c[0]==='save').length).toBe(calls.filter(c=>c[0]==='restore').length);
  }
 });
});
