import {createDish,createOrder,createTray,addIngredient,undoIngredient,putOnTray,serveOrder,type Dish,type Order,type Tray} from '@gamewingo/food-truck/core';
import {getRecipe,requirements} from '@gamewingo/food-truck/catalog';
export const ORDERS=[['burger_classic'],['burger_cheese'],['burger_cheese','burger_fries'],['burger_classic','burger_cola'],['burger_double','burger_fries'],['burger_vegetable','burger_fries','burger_cola']];
export type Phase='arriving'|'ordering'|'waiting'|'adding'|'transferring'|'delivering'|'thanking'|'leaving';
export interface Ticket{index:number;slot:number;order:Order;tray:Tray;dish:Dish;phase:Phase;busy:boolean}
export type Failure='busy'|'base-first'|'filling-first'|'wrong'|'enough'|'incomplete';
export type Result={ok:true;kind:'layer'|'side';id:string}|{ok:false;reason:Failure};
export class Shift{
 tickets:Array<Ticket|null>=[null,null];selected=0;next=0;completed=0;
 constructor(){this.fill(0);this.fill(1)}
 get current(){return this.tickets[this.selected]}
 fill(slot:number){
  if(this.next>=ORDERS.length){this.tickets[slot]=null;return null}
  const index=this.next++,order=createOrder('food-'+index,'burger',ORDERS[index].map(recipeId=>({recipeId,quantity:1})));
  const t:Ticket={index,slot,order,tray:createTray(order),dish:createDish(ORDERS[index][0]),phase:'arriving',busy:true};this.tickets[slot]=t;return t;
 }
 select(slot:number){if(!this.tickets[slot]||this.tickets[slot]!.order.delivered)return false;this.selected=slot;return true}
 add(t:Ticket,id:string):Result{
  if(t.busy||t.order.delivered)return{ok:false,reason:'busy'};
  const side=id==='fries_ready'?'burger_fries':id==='cola_ready'?'burger_cola':null;
  if(side){
   if(!t.order.products.some(p=>p.recipeId===side))return{ok:false,reason:'wrong'};
   if(t.tray.items.includes(side))return{ok:false,reason:'enough'};
   const d=createDish(side);addIngredient(d,id);const r=putOnTray(t.order,t.tray,d);if(!r.ok)return{ok:false,reason:'wrong'};
   t.busy=true;t.phase='adding';return{ok:true,kind:'side',id};
  }
  if(t.dish.status==='served')return{ok:false,reason:'enough'};
  const needed=requirements(getRecipe(t.dish.recipeId));
  if(!needed[id])return{ok:false,reason:'wrong'};
  if(id!=='bun_bottom'&&!t.dish.added.includes('bun_bottom'))return{ok:false,reason:'base-first'};
  if(id==='bun_top'&&t.dish.added.length<getRecipe(t.dish.recipeId).layers.length-1)return{ok:false,reason:'filling-first'};
  const r=addIngredient(t.dish,id);if(!r.ok)return{ok:false,reason:r.reason==='limit'?'enough':'wrong'};
  t.busy=true;t.phase='adding';return{ok:true,kind:'layer',id};
 }
 settle(t:Ticket){if(!t.order.delivered){t.busy=false;t.phase='waiting'}}
 undo(t:Ticket){if(t.busy||t.order.delivered)return false;const r=undoIngredient(t.dish);if(r.ok){t.busy=true;t.phase='adding'}return r.ok}
 put(t:Ticket){if(t.busy||t.order.delivered)return false;const r=putOnTray(t.order,t.tray,t.dish);if(r.ok){t.busy=true;t.phase='transferring'}return r.ok}
 serve(t:Ticket){if(t.busy)return false;const r=serveOrder(t.order,t.tray);if(r.ok){t.busy=true;t.phase='delivering'}return r.ok}
 finish(t:Ticket){
  if(this.tickets[t.slot]!==t||!t.order.delivered)return false;
  this.completed++;this.fill(t.slot);if(!this.current||this.current.order.delivered)this.selected=this.tickets[0]?0:1;return true;
 }
}
