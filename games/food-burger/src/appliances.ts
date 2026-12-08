/**
 * Кухонное оборудование бургерной: гриль, фритюр, автомат колы.
 * Чистая модель без Phaser — время идёт только через tick(dt), поэтому пауза сцены
 * останавливает готовку автоматически, а тесты проверяют тайминги без ожидания.
 *
 * Состояния слота: empty → cooking → ready → (burnt, если у оборудования есть пригорание).
 */
export type SlotState='empty'|'cooking'|'ready'|'burnt';
export interface Slot{state:SlotState;/** мс в текущем состоянии */t:number}
export interface ApplianceSpec{
 /** Что получается на выходе: id ингредиента каталога. */
 output:'beef_patty'|'fries_ready'|'cola_ready';
 slots:number;
 cookMs:number;
 /** Сколько готовое ждёт до пригорания; Infinity — не пригорает. */
 burnMs:number;
}
export class Appliance{
 slots:Slot[];burnt=0;
 constructor(readonly spec:ApplianceSpec){this.slots=Array.from({length:spec.slots},()=>({state:'empty',t:0}))}
 /** Загрузить сырьё в свободный слот; -1, если всё занято. */
 load(){const i=this.slots.findIndex(s=>s.state==='empty');if(i>=0)this.slots[i]={state:'cooking',t:0};return i}
 /** Готовый слот, который заберёт следующий тап; приоритет — тому, кто ближе к пригоранию. */
 readySlot(){let best=-1;this.slots.forEach((s,i)=>{if(s.state==='ready'&&(best<0||s.t>this.slots[best].t))best=i});return best}
 take(i:number){const s=this.slots[i];if(!s||s.state!=='ready')return false;this.slots[i]={state:'empty',t:0};return true}
 /** Выбросить пригоревшее — слот освобождается. */
 discard(i:number){const s=this.slots[i];if(!s||s.state!=='burnt')return false;this.slots[i]={state:'empty',t:0};return true}
 /** Доля прогресса текущего состояния 0..1 — для колец и шкал на экране. */
 progress(i:number){const s=this.slots[i];return s.state==='cooking'?Math.min(1,s.t/this.spec.cookMs):s.state==='ready'&&Number.isFinite(this.spec.burnMs)?Math.min(1,s.t/this.spec.burnMs):0}
 /** Сдвинуть время; возвращает события, на которые сцене нужно отреагировать. */
 tick(dt:number){
  const events:Array<{slot:number;to:SlotState}>=[];
  this.slots.forEach((s,i)=>{
   if(s.state==='empty'||s.state==='burnt')return;
   s.t+=dt;
   if(s.state==='cooking'&&s.t>=this.spec.cookMs){s.state='ready';s.t-=this.spec.cookMs;events.push({slot:i,to:'ready'})}
   if(s.state==='ready'&&s.t>=this.spec.burnMs){s.state='burnt';s.t=0;this.burnt++;events.push({slot:i,to:'burnt'})}
  });
  return events;
 }
 get busy(){return this.slots.some(s=>s.state==='cooking')}
 get full(){return this.slots.every(s=>s.state!=='empty')}
}
export interface KitchenTiming{grillCook:number;grillBurn:number;fryCook:number;fryBurn:number;pour:number}
export function createAppliances(t:KitchenTiming){
 return{
  grill:new Appliance({output:'beef_patty',slots:2,cookMs:t.grillCook,burnMs:t.grillBurn}),
  fryer:new Appliance({output:'fries_ready',slots:1,cookMs:t.fryCook,burnMs:t.fryBurn}),
  cola:new Appliance({output:'cola_ready',slots:1,cookMs:t.pour,burnMs:Infinity}),
 };
}
export type Appliances=ReturnType<typeof createAppliances>;
