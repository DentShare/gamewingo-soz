import {createDish,createOrder,createTray,addIngredient,undoIngredient,putOnTray,serveOrder,type Dish,type Order,type Tray} from '@gamewingo/food-truck/core';
import {getRecipe,requirements} from '@gamewingo/food-truck/catalog';
export const ORDERS=[['burger_classic'],['burger_cheese'],['burger_cheese','burger_fries'],['burger_classic','burger_cola'],['burger_double','burger_fries'],['burger_vegetable','burger_fries','burger_cola']];
export type Phase='arriving'|'ordering'|'waiting'|'adding'|'transferring'|'delivering'|'thanking'|'leaving';
export interface Ticket{index:number;slot:number;order:Order;tray:Tray;dish:Dish;phase:Phase;busy:boolean}
export type Failure='busy'|'base-first'|'filling-first'|'wrong'|'enough'|'incomplete';
export type Result={ok:true;kind:'layer'|'side';id:string}|{ok:false;reason:Failure};
/** Ошибки сборки, которые идут в звёзды; повторный тап по полной станции — не ошибка. */
const MISTAKES:readonly Failure[]=['wrong','base-first','filling-first'];
export class Shift{
 tickets:Array<Ticket|null>=[null,null];selected=0;next=0;completed=0;mistakes=0;
 constructor(readonly orders:readonly (readonly string[])[]=ORDERS,readonly active:1|2=2){if(!orders.length)throw Error('Empty shift');for(let slot=0;slot<active;slot++)this.fill(slot)}
 get done(){return this.completed===this.orders.length}
 get current(){return this.tickets[this.selected]}
 fill(slot:number){
  if(this.next>=this.orders.length){this.tickets[slot]=null;return null}
  const index=this.next++,products=this.orders[index],order=createOrder('food-'+index,'burger',products.map(recipeId=>({recipeId,quantity:1})));
  const t:Ticket={index,slot,order,tray:createTray(order),dish:createDish(products[0]),phase:'arriving',busy:true};this.tickets[slot]=t;return t;
 }
 select(slot:number){if(!this.tickets[slot]||this.tickets[slot]!.order.delivered)return false;this.selected=slot;return true}
 add(t:Ticket,id:string):Result{const r=this.attempt(t,id);if(!r.ok&&MISTAKES.includes(r.reason))this.mistakes++;return r}
 /** Следующий нужный шаг по каноническому порядку рецепта — для пошаговой подсказки. */
 nextStep(t:Ticket):string|null{
  if(t.busy||t.order.delivered)return null;
  if(t.dish.status!=='served'){const have=[...t.dish.added];for(const id of getRecipe(t.dish.recipeId).layers){const i=have.indexOf(id);if(i<0)return id;have.splice(i,1)}return 'put'}
  const side=t.order.products.find(p=>!t.tray.items.includes(p.recipeId));return side?side.recipeId==='burger_fries'?'fries_ready':'cola_ready':'serve';
 }
 attempt(t:Ticket,id:string):Result{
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
