import {resolve} from 'node:path';
import {writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {startQaGame,stopQaGame,launchQaBrowser,qaBrowserPath} from './qa-runtime.mjs';
const port=8840,server=startQaGame(resolve('.'),'food-burger',port),qa=await launchQaBrowser(qaBrowserPath());
const out=process.env.QA_OUT||'output/food-truck-2026-11-30';mkdirSync(out,{recursive:true});
// Два клиента одновременно открываются с 11-го уровня лестницы; в нём ровно шесть заказов.
const twoGuests=async page=>{await page.evaluate(()=>{const g=window.__foodBurger;g.registry.set('level',11);g.scene.getScenes(true)[0].scene.start('Game')});await page.waitForFunction(()=>window.__foodBurger.scene.isActive('Game')&&window.__foodBurger.scene.getScene('Game').shift)};
try{
 for(let i=0;i<50;i++){try{if((await fetch('http://127.0.0.1:'+port)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
 const context=await qa.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+port+'/?lang=ru');await page.waitForFunction(()=>window.__foodBurger?.scene.isActive('MainMenu'));
 async function tap(x,y){const {h}=await state(),b=await page.locator('canvas').boundingBox();await page.touchscreen.tap(b.x+x*b.width/400,b.y+y*b.height/h)}
 const state=()=>page.evaluate(()=>{const s=window.__foodBurger.scene.getScene('Game');return{h:window.__foodBurger.scale.height,selected:s.shift?.selected,completed:s.shift?.completed,ended:window.__foodBurger.scene.isActive('GameOver')||s.ended,paused:s.paused,tickets:s.shift?.tickets.map(t=>t?{index:t.index,slot:t.slot,phase:t.phase,busy:t.busy,recipe:t.dish.recipeId,added:[...t.dish.added],status:t.dish.status,tray:[...t.tray.items],products:t.order.products.map(p=>p.recipeId)}:null)}});
 const grill=()=>page.evaluate(()=>window.__foodBurger.scene.getScene('Game').kit.grill.readySlot());
 const settle=slot=>page.waitForFunction(slot=>{const t=window.__foodBurger.scene.getScene('Game').shift.tickets[slot];return !t||!t.busy},slot);
 await twoGuests(page);await settle(0);await settle(1);await page.evaluate(()=>{window.__persistentUI=window.__foodBurger.scene.getScene('Game').ui});
 let s=await state();await tap(120,s.h-99);if((await state()).tickets[0].added.length)throw Error('Filling before base');
 await tap(40,s.h-99);await tap(352,33);const position=await page.evaluate(()=>{const s=window.__foodBurger.scene.getScene('Game'),f=s.ui.getByName('flight');return f&&[f.x,f.y]});await page.waitForTimeout(320);
 const frozen=await page.evaluate(()=>{const s=window.__foodBurger.scene.getScene('Game'),f=s.ui.getByName('flight');return f&&[f.x,f.y]});if(JSON.stringify(position)!==JSON.stringify(frozen))throw Error('Pause did not freeze flight');await tap(200,460);await settle(0);
 await tap(298,128);await tap(40,s.h-99);await tap(102,128);await settle(1);
 s=await state();if(s.selected!==0||s.tickets.some(t=>t.added.join(',')!=='bun_bottom'))throw Error('Switched draft ownership');
 await page.screenshot({path:out+'/burger-v2-two-orders.png'});
 const ids=['bun_bottom','tomato_sauce','beef_patty','cheese_slice','lettuce','tomato','bun_top','mayo','cucumber'];
 const recipes={burger_classic:['bun_bottom','tomato_sauce','beef_patty','lettuce','tomato','bun_top'],burger_cheese:['bun_bottom','tomato_sauce','beef_patty','cheese_slice','lettuce','tomato','bun_top'],burger_double:['bun_bottom','mayo','beef_patty','cheese_slice','beef_patty','cheese_slice','lettuce','bun_top'],burger_vegetable:['bun_bottom','mayo','lettuce','tomato','cucumber','bun_top']};
 const completed=[];
 while(!(await state()).ended){
  s=await state();const urgent=await page.evaluate(()=>{const k=window.__foodBurger.scene.getScene('Game');return k.shift.tickets.map(t=>t&&!t.lost&&!t.order.delivered?t.patience/t.patienceMax:9)});const ticket=s.tickets.filter(Boolean).sort((a,b)=>urgent[a.slot]-urgent[b.slot])[0];await settle(ticket.slot);await tap(102+ticket.slot*196,128);s=await state();const current=s.tickets[ticket.slot],have=[...current.added];
  for(const id of recipes[current.recipe]){const index=have.indexOf(id);if(index>=0){have.splice(index,1);continue}const i=ids.indexOf(id);
   if(id==='beef_patty'){if(await grill()<0)await tap(40+i%5*80,s.h-99);await page.waitForFunction(()=>window.__foodBurger.scene.getScene('Game').kit.grill.readySlot()>=0,null,{timeout:15000});await tap((await grill())?236:164,s.h-163)}
   else await tap(40+i%5*80,i<5?s.h-99:s.h-35);
   await settle(ticket.slot)}
  if((await state()).tickets[ticket.slot].status!=='ready')throw Error('Recipe not ready');
  await page.screenshot({path:out+'/burger-v2-ready.png'});
  await tap(200,s.h-520);await settle(ticket.slot);
  if((await state()).tickets[ticket.slot].status!=='served')throw Error('Dish tap failed');
  // Гарнир готовится на оборудовании: запустить, дождаться и забрать на поднос.
  for(const product of current.products.slice(1)){const key=product==='burger_fries'?'fryer':'cola',x=key==='fryer'?62:338;
   await tap(x,s.h-163);await page.waitForFunction(key=>window.__foodBurger.scene.getScene('Game').kit[key].slots[0].state==='ready',key,{timeout:15000});
   await tap(x,s.h-163);await settle(ticket.slot)}
  await tap(200,s.h-304);await page.waitForFunction(index=>{const s=window.__foodBurger.scene.getScene('Game');return !s.shift.tickets.some(t=>t?.index===index)},current.index);completed.push(current.index);
 }
 await page.waitForFunction(()=>window.__foodBurger.scene.isActive('GameOver'));
 const lost=await page.evaluate(()=>window.__foodBurger.scene.getScene('Game').shift.lost);if(lost||completed.length!==6||new Set(completed).size!==6)throw Error('Completion mismatch '+JSON.stringify({completed,lost:await page.evaluate(()=>window.__foodBurger.scene.getScene('Game').shift.lost),elapsed:await page.evaluate(()=>window.__foodBurger.scene.getScene('Game').elapsed)}));
 if(!(await page.evaluate(()=>window.__persistentUI===window.__foodBurger.scene.getScene('Game').ui)))throw Error('Recreated UI');
 if(errors.length)throw Error(errors.join('\n'));await page.screenshot({path:out+'/burger-v2-result.png'});
 await page.setViewportSize({width:320,height:740});await page.goto('http://127.0.0.1:'+port+'/?lang=uz');await page.waitForFunction(()=>window.__foodBurger?.scene.isActive('MainMenu'));await twoGuests(page);await settle(0);await settle(1);
 const b=await page.locator('canvas').boundingBox();if(b.x<-.5||b.x+b.width>320.5||b.height>740.5)throw Error('Viewport overflow');
 if(60*b.width/400<47.9)throw Error('Small touch targets');await page.screenshot({path:out+'/burger-v2-320-uz.png'});
 writeFileSync(out+'/burger-v2-qa.json',JSON.stringify({passed:true,completedOrder:completed,errors,checks:['two independent orders','grill/fryer/cola cooking','switch while other draft animates','pause mid-flight','base-first','full six-customer shift, most impatient first, nobody leaves','direct dish/tray taps','persistent scene identity within a shift','320px targets >=48 CSS px','RU/UZ']},null,2));console.log('PASS: persistent Phaser scene, two orders, full shift, pause, 320px.');
}finally{await qa.close();await stopQaGame(server)}
