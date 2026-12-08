import {buildLadder,type LevelDef} from '@gamewingo/game-progress';
import {RECIPES} from '@gamewingo/food-truck/catalog';

/**
 * Лестница бургерной по проектной таблице docs/FOOD-TRUCK-GAMEPLAY-V2.md:
 * сложность растёт решениями (новые рецепты, гарнир, второй клиент), а не длиной жестов.
 * Рецепты открываются по `unlock` из общего каталога — единственный источник правды.
 */
export type Hint='steps'|'needed'|'none';
export interface LevelParams{
 /** Заказы смены: в каждом ровно один бургер первым, затем гарниры (≤3 позиций — слоты подноса). */
 orders:string[][];
 /** Сколько клиентов одновременно у стойки. */
 active:1|2;
 /** steps — подсвечен только следующий шаг; needed — все нужные станции; none — по образцу. */
 hint:Hint;
}
export const SLUG='food-burger';
export const TOTAL=20;

const burgers=RECIPES.filter(r=>r.theme==='burger'&&r.assembly==='stack');
const sides=RECIPES.filter(r=>r.theme==='burger'&&r.assembly==='ready');
const open=(list:typeof RECIPES,n:number)=>list.filter(r=>r.unlock<=n).map(r=>r.id);
/** Рецепт, открытый ровно на этом уровне: его показываем первым заказом смены. */
const fresh=(list:typeof RECIPES,n:number)=>list.find(r=>r.unlock===n)?.id;

/** Детерминированный ГПСЧ: один и тот же уровень всегда даёт ту же смену. */
function rng(seed:number){let a=seed*2654435761>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}

export function orderCount(n:number){return n===1?2:n<=3?3:n<=6?4:n<=10?5:n<=15?6:7}
export function activeFor(n:number):1|2{return n<11?1:2}
export function hintFor(n:number):Hint{return n<=3?'steps':n<=6?'needed':'none'}
/** Вероятность гарнира к бургеру: с открытия фри — заметно, к концу лестницы — почти всегда. */
function sideChance(n:number){return n<5?0:Math.min(.85,.45+(n-5)*.03)}

export function shiftFor(n:number):string[][]{
 const pick=rng(n),one=<T>(xs:readonly T[])=>xs[Math.floor(pick()*xs.length)];
 const menu=open(burgers,n),extras=open(sides,n),count=orderCount(n);
 const orders:string[][]=[];
 for(let i=0;i<count;i++){
  const burger=i===0&&fresh(burgers,n)?fresh(burgers,n)!:one(menu);
  const order=[burger];
  const newSide=fresh(sides,n);
  if(i===0&&newSide)order.push(newSide);
  else for(const side of extras)if(pick()<sideChance(n)/(order.length))order.push(side);
  orders.push(order.slice(0,3));
 }
 // С 7-го уровня в смене обязательно минимум два разных бургера: это и есть новое решение.
 if(n>=7&&menu.length>1&&new Set(orders.map(o=>o[0])).size<2){
  const other=menu.find(id=>id!==orders[0][0])!;orders[orders.length-1][0]=other;
 }
 return orders;
}

/** Звёзды — за аккуратность, не за скорость: спокойный режим без таймера. */
export const LEVELS:LevelDef<LevelParams>[]=buildLadder(TOTAL,n=>({orders:shiftFor(n),active:activeFor(n),hint:hintFor(n)}),()=>({gold:0,silver:2}));
export const levelDef=(n:number)=>LEVELS[Math.min(Math.max(n,1),TOTAL)-1];
