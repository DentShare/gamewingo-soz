import {createDish,createOrder,createTray,addIngredient,undoIngredient,putOnTray,serveOrder,type Dish,type Order,type Tray} from '@gamewingo/food-truck/core';
import {getRecipe,requirements} from '@gamewingo/food-truck/catalog';
export const ORDERS=[['burger_classic'],['burger_cheese'],['burger_cheese','burger_fries'],['burger_classic','burger_cola'],['burger_double','burger_fries'],['burger_vegetable','burger_fries','burger_cola']];
export type Phase='arriving'|'ordering'|'waiting'|'adding'|'transferring'|'delivering'|'thanking'|'leaving';
/** Настроение клиента у стойки — из доли оставшегося терпения. */
export type Mood='happy'|'calm'|'impatient'|'angry';
export interface Ticket{
 index:number;slot:number;order:Order;tray:Tray;dish:Dish;phase:Phase;busy:boolean;
 /** Оставшееся и полное терпение, мс; Infinity — спокойный уровень без ожидания. */
 patience:number;patienceMax:number;
 /** Ушёл, не дождавшись заказа. */
 lost:boolean;
 /** Сердечки за обслуживание: 1–3 по оставшемуся терпению, 0 — ушёл. */
 hearts:number;
}
export type Failure='busy'|'base-first'|'filling-first'|'wrong'|'enough'|'incomplete';
export type Result={ok:true;kind:'layer'|'side';id:string}|{ok:false;reason:Failure};
/** Ошибки сборки, которые идут в звёзды; повторный тап по полной станции — не ошибка. */
const MISTAKES:readonly Failure[]=['wrong','base-first','filling-first'];
/** Сколько мс терпения дать заказу; null — терпения нет (обучение, спокойный режим). */
export type PatienceRule=((products:readonly string[])=>number)|null;
export function moodOf(t:Pick<Ticket,'patience'|'patienceMax'>):Mood{
 if(!Number.isFinite(t.patienceMax))return 'happy';
 const r=t.patience/t.patienceMax;return r>.6?'happy':r>.3?'calm':r>.12?'impatient':'angry';
}
export function heartsFor(t:Pick<Ticket,'patience'|'patienceMax'>){
 if(!Number.isFinite(t.patienceMax))return 3;const r=t.patience/t.patienceMax;return r>.6?3:r>.3?2:1;
}
/** Терпение тает, пока клиент ждёт у стойки; при приходе, выдаче и уходе — нет. */
const COUNTING:readonly Phase[]=['ordering','waiting','adding','transferring'];
export class Shift{
 tickets:Array<Ticket|null>=[null,null];selected=0;next=0;completed=0;mistakes=0;served=0;lost=0;hearts=0;
 constructor(readonly orders:readonly (readonly string[])[]=ORDERS,readonly active:1|2=2,readonly patience:PatienceRule=null){if(!orders.length)throw Error('Empty shift');for(let slot=0;slot<active;slot++)this.fill(slot)}
 get done(){return this.completed===this.orders.length}
 get current(){return this.tickets[this.selected]}
 fill(slot:number){
  if(this.next>=this.orders.length){this.tickets[slot]=null;return null}
  const index=this.next++,products=this.orders[index],order=createOrder('food-'+index,'burger',products.map(recipeId=>({recipeId,quantity:1})));
  const max=this.patience?this.patience(products):Infinity;
  const t:Ticket={index,slot,order,tray:createTray(order),dish:createDish(products[0]),phase:'arriving',busy:true,patience:max,patienceMax:max,lost:false,hearts:0};this.tickets[slot]=t;return t;
 }
 select(slot:number){const t=this.tickets[slot];if(!t||t.order.delivered||t.lost)return false;this.selected=slot;return true}
 add(t:Ticket,id:string):Result{const r=this.attempt(t,id);if(!r.ok&&MISTAKES.includes(r.reason))this.mistakes++;return r}
 /** Можно ли сейчас добавить ингредиент — без изменения состояния (котлету берут с гриля только если её примут). */
 check(t:Ticket,id:string):Failure|null{
  if(t.busy||t.order.delivered||t.lost)return 'busy';
  const side=id==='fries_ready'?'burger_fries':id==='cola_ready'?'burger_cola':null;
  if(side)return !t.order.products.some(p=>p.recipeId===side)?'wrong':t.tray.items.includes(side)?'enough':null;
  if(t.dish.status==='served')return 'enough';
  const needed=requirements(getRecipe(t.dish.recipeId));
  if(!needed[id])return 'wrong';
  if(id!=='bun_bottom'&&!t.dish.added.includes('bun_bottom'))return 'base-first';
  if(id==='bun_top'&&t.dish.added.length<getRecipe(t.dish.recipeId).layers.length-1)return 'filling-first';
  if(t.dish.added.filter(v=>v===id).length>=needed[id])return 'enough';
  return null;
 }
 /** Записать ошибку, найденную через check() (неверный тап по оборудованию). */
 miss(reason:Failure){if(MISTAKES.includes(reason))this.mistakes++}
 /** Следующий нужный шаг по каноническому порядку рецепта — для пошаговой подсказки. */
 nextStep(t:Ticket):string|null{
  if(t.busy||t.order.delivered||t.lost)return null;
  if(t.dish.status!=='served'){const have=[...t.dish.added];for(const id of getRecipe(t.dish.recipeId).layers){const i=have.indexOf(id);if(i<0)return id;have.splice(i,1)}return 'put'}
  const side=t.order.products.find(p=>!t.tray.items.includes(p.recipeId));return side?side.recipeId==='burger_fries'?'fries_ready':'cola_ready':'serve';
 }
 attempt(t:Ticket,id:string):Result{
  const failure=this.check(t,id);if(failure)return{ok:false,reason:failure};
  const side=id==='fries_ready'?'burger_fries':id==='cola_ready'?'burger_cola':null;
  if(side){
   const d=createDish(side);addIngredient(d,id);const r=putOnTray(t.order,t.tray,d);if(!r.ok)return{ok:false,reason:'wrong'};
   t.busy=true;t.phase='adding';return{ok:true,kind:'side',id};
  }
  const r=addIngredient(t.dish,id);if(!r.ok)return{ok:false,reason:r.reason==='limit'?'enough':'wrong'};
  t.busy=true;t.phase='adding';return{ok:true,kind:'layer',id};
 }
 settle(t:Ticket){if(!t.order.delivered&&!t.lost){t.busy=false;t.phase='waiting'}}
 undo(t:Ticket){if(t.busy||t.order.delivered||t.lost)return false;const r=undoIngredient(t.dish);if(r.ok){t.busy=true;t.phase='adding'}return r.ok}
 put(t:Ticket){if(t.busy||t.order.delivered||t.lost)return false;const r=putOnTray(t.order,t.tray,t.dish);if(r.ok){t.busy=true;t.phase='transferring'}return r.ok}
 serve(t:Ticket){
  if(t.busy||t.lost)return false;const r=serveOrder(t.order,t.tray);
  if(r.ok){t.busy=true;t.phase='delivering';t.hearts=heartsFor(t);this.hearts+=t.hearts;this.served++}
  return r.ok;
 }
 /**
  * Время у стойки. Возвращает клиентов, у которых только что кончилось терпение.
  * Пока над заказом идёт короткая анимация, клиент не уходит: уход посреди полёта
  * ингредиента оставил бы порцию без адресата.
  */
 tick(dt:number){
  const left:Ticket[]=[];
  for(const t of this.tickets){
   if(!t||t.lost||t.order.delivered||!Number.isFinite(t.patienceMax)||!COUNTING.includes(t.phase))continue;
   t.patience=Math.max(0,t.patience-dt);
   if(t.patience===0&&!t.busy){t.lost=true;t.busy=true;t.phase='leaving';this.lost++;left.push(t)}
  }
  return left;
 }
 finish(t:Ticket){
  if(this.tickets[t.slot]!==t||(!t.order.delivered&&!t.lost))return false;
  this.completed++;this.fill(t.slot);
  const cur=this.current;if(!cur||cur.order.delivered||cur.lost){const other=this.tickets.findIndex(x=>x&&!x.order.delivered&&!x.lost);this.selected=other>=0?other:this.tickets[0]?0:1}
  return true;
 }
 /** Итог смены для звёзд: сердечки минус ошибки и сожжённое. */
 score(burnt=0){return Math.max(0,this.hearts-this.mistakes-burnt)}
}
