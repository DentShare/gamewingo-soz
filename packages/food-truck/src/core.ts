import {INGREDIENTS,getRecipe,requirements,type Theme} from './catalog';
export interface Dish{recipeId:string;added:string[];status:'assembling'|'ready'|'served'}
export interface Order{id:string;theme:Theme;products:Array<{recipeId:string;quantity:number}>;delivered:boolean}
export interface Tray{orderId:string;items:string[]}
export type Action={ok:true}|{ok:false;reason:'unknown-ingredient'|'not-needed'|'limit'|'served'|'not-ready'|'wrong-order'|'not-ordered'|'extra'|'incomplete'|'delivered'|'empty'};
const count=(ids:readonly string[])=>ids.reduce<Record<string,number>>((a,id)=>{a[id]=(a[id]||0)+1;return a},{});
export function createDish(recipeId:string):Dish{getRecipe(recipeId);return{recipeId,added:[],status:'assembling'}}
export function isReady(dish:Dish){const needs=requirements(getRecipe(dish.recipeId)),have=count(dish.added);return Object.keys(have).every(id=>have[id]===needs[id])&&Object.keys(needs).every(id=>have[id]===needs[id])}
export function addIngredient(dish:Dish,id:string):Action{
 if(dish.status==='served')return{ok:false,reason:'served'};
 if(!INGREDIENTS.some(i=>i.id===id))return{ok:false,reason:'unknown-ingredient'};
 const need=requirements(getRecipe(dish.recipeId))[id]||0;if(!need)return{ok:false,reason:'not-needed'};
 if((count(dish.added)[id]||0)>=need)return{ok:false,reason:'limit'};
 dish.added.push(id);dish.status=isReady(dish)?'ready':'assembling';return{ok:true};
}
export function undoIngredient(dish:Dish):Action{if(dish.status==='served')return{ok:false,reason:'served'};if(!dish.added.length)return{ok:false,reason:'empty'};dish.added.pop();dish.status='assembling';return{ok:true}}
/** Same canonical layers feed order previews and actual assembly, regardless of tap order. */
export function visibleLayers(dish:Dish){const have=count(dish.added);return getRecipe(dish.recipeId).layers.flatMap((id,slot)=>{if(!have[id])return[];have[id]--;return[{ingredientId:id,slot}]})}
export function createOrder(id:string,theme:Theme,products:Order['products']):Order{
 if(!id||products.length===0)throw Error('Empty order');
 for(const p of products)if(getRecipe(p.recipeId).theme!==theme||!Number.isInteger(p.quantity)||p.quantity<1||p.quantity>3)throw Error('Invalid order product');
 return{id,theme,products:products.map(p=>({...p})),delivered:false};
}
export function createTray(order:Order):Tray{return{orderId:order.id,items:[]}}
function ordered(order:Order){const needs:Record<string,number>={};for(const p of order.products)needs[p.recipeId]=(needs[p.recipeId]||0)+p.quantity;return needs}
export function putOnTray(order:Order,tray:Tray,dish:Dish):Action{
 if(order.delivered)return{ok:false,reason:'delivered'};
 if(order.id!==tray.orderId)return{ok:false,reason:'wrong-order'};
 if(dish.status==='served')return{ok:false,reason:'served'};
 if(!isReady(dish))return{ok:false,reason:'not-ready'};
 const need=ordered(order)[dish.recipeId]||0;if(!need)return{ok:false,reason:'not-ordered'};
 if((count(tray.items)[dish.recipeId]||0)>=need)return{ok:false,reason:'extra'};
 tray.items.push(dish.recipeId);dish.status='served';return{ok:true};
}
export function serveOrder(order:Order,tray:Tray):Action{
 if(order.delivered)return{ok:false,reason:'delivered'};
 if(order.id!==tray.orderId)return{ok:false,reason:'wrong-order'};
 const needs=ordered(order),have=count(tray.items);
 if(Object.keys(have).some(id=>!needs[id]||have[id]>needs[id]))return{ok:false,reason:'extra'};
 if(Object.keys(needs).some(id=>have[id]!==needs[id]))return{ok:false,reason:'incomplete'};
 order.delivered=true;return{ok:true};
}
