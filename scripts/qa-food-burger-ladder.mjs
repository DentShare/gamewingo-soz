// Браузерная проверка лестницы бургерной настоящими touch-событиями:
// пошаговая подсказка, один клиент на первых уровнях, звёзды по ошибкам,
// сохранение прогресса, «Следующий уровень», продолжение после перезагрузки, звук в паузе.
import {resolve} from 'node:path';
import {writeFileSync,mkdirSync} from 'node:fs';
import {startQaGame,stopQaGame,launchQaBrowser,qaBrowserPath} from './qa-runtime.mjs';

const port=8841,server=startQaGame(resolve('.'),'food-burger',port),qa=await launchQaBrowser(qaBrowserPath());
const out=process.env.QA_OUT||'output/food-truck-2026-12-09';mkdirSync(out,{recursive:true});
const ids=['bun_bottom','tomato_sauce','beef_patty','cheese_slice','lettuce','tomato','bun_top','mayo','cucumber'];
const checks=[];const check=(ok,label)=>{if(!ok)throw Error('FAIL: '+label);checks.push(label)};
try{
 for(let i=0;i<50;i++){try{if((await fetch('http://127.0.0.1:'+port)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
 const context=await qa.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const load=async()=>{await page.goto('http://127.0.0.1:'+port+'/?lang=ru');await page.waitForFunction(()=>window.__foodBurger?.scene.getScene('Kitchen')?.ui)};
 await load();await page.evaluate(()=>localStorage.clear());await load();
 const state=()=>page.evaluate(()=>{const s=window.__foodBurger.scene.getScene('Kitchen');return{h:s.h,level:s.level,ended:s.ended,paused:s.paused,started:s.started,hint:s.hint.text,intro:s.introLabel.text,overlay:s.overlay.visible,button:s.overlayButton.text.text,sound:s.soundButton.box.visible?s.soundButton.text.text:null,active:s.shift?.active,mistakes:s.shift?.mistakes,cardX:s.cards[0].box.x,tickets:s.shift?.tickets.map(t=>t?{slot:t.slot,busy:t.busy,recipe:t.dish.recipeId,added:[...t.dish.added],status:t.dish.status,products:t.order.products.map(p=>p.recipeId)}:null)}});
 const tap=async(x,y)=>{const {h}=await state(),b=await page.locator('canvas').boundingBox();await page.touchscreen.tap(b.x+x*b.width/400,b.y+y*b.height/h)};
 const idle=()=>page.waitForFunction(()=>{const s=window.__foodBurger.scene.getScene('Kitchen');return s.ended||s.shift.tickets.every(t=>!t||(!t.busy&&t.phase==='waiting'))});
 const station=async id=>{const {h}=await state(),i=ids.indexOf(id);await tap(40+i%5*80,i<5?h-99:h-35)};
 const recipes={burger_classic:['bun_bottom','tomato_sauce','beef_patty','lettuce','tomato','bun_top'],burger_cheese:['bun_bottom','tomato_sauce','beef_patty','cheese_slice','lettuce','tomato','bun_top']};
 const names={bun_bottom:'Низ',tomato_sauce:'Соус',beef_patty:'Котлета',cheese_slice:'Сыр',lettuce:'Салат',tomato:'Томат',bun_top:'Верх'};
 /** Обслужить текущий заказ по рецепту, проверяя пошаговую подсказку перед каждым касанием. */
 async function serveOne(checkHints){
  await idle();let s=await state();const t=s.tickets[0];
  for(const id of recipes[t.recipe]){if(checkHints){s=await state();check(s.hint==='Теперь: '+names[id],'step hint names '+id+' (got "'+s.hint+'")')}await station(id);await idle()}
  if(checkHints)check((await state()).hint.startsWith('Готово'),'ready prompt after closing bun');
  await tap(200,(await state()).h-520);await idle();
  if(checkHints)check((await state()).hint==='Теперь: Отдать заказ','step hint points to serving');
  const before=await page.evaluate(()=>window.__foodBurger.scene.getScene('Kitchen').shift.completed);
  await tap(200,(await state()).h-304);
  await page.waitForFunction(n=>window.__foodBurger.scene.getScene('Kitchen').shift.completed>n,before,{timeout:15000});
 }

 let s=await state();
 check(s.overlay&&s.intro.startsWith('Уровень 1 / 20'),'fresh player starts at level 1');
 await tap(200,460);await idle();s=await state();
 check(s.active===1&&s.tickets[1]===null,'level 1 has one guest at the counter');
 check(Math.abs(s.cardX-200)<1,'single order card is centred');
 await page.screenshot({path:out+'/burger-ladder-level1.png'});
 while(!(await state()).ended)await serveOne(true);
 s=await state();
 check(s.intro.includes('★★★')&&s.intro.includes('Ошибок: 0'),'clean level gives three stars');
 check(s.button==='Следующий уровень','result offers the next level');
 const saved=await page.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.includes('food-burger')));
 check(saved.length===1&&JSON.parse(saved[0][1]).stars?.[0]===3,'level 1 stars saved through game-progress ('+(saved[0]?.[0])+')');
 await page.screenshot({path:out+'/burger-ladder-result.png'});

 await tap(200,460);await idle();s=await state();
 check(s.level===2&&!s.ended&&s.active===1,'next level starts level 2');
 for(let i=0;i<3;i++){await station('beef_patty');await page.waitForTimeout(60)}
 s=await state();check(s.mistakes===3&&s.tickets[0].added.length===0,'filling before base rejected and counted');
 check(s.hint==='Сначала положи нижнюю булочку','base-first hint shown');
 while(!(await state()).ended)await serveOne(false);
 s=await state();check(s.intro.includes('★☆☆')&&s.intro.includes('Ошибок: 3'),'three mistakes give one star');

 await load();s=await state();
 check(s.intro.startsWith('Уровень 3 / 20'),'reload continues from the next unplayed level');
 await tap(200,460);await idle();
 await tap(352,33);s=await state();
 check(s.paused&&s.sound==='Звук: включён','pause sheet shows sound toggle');
 await tap(200,540);s=await state();
 const muted=await page.evaluate(()=>Object.values(localStorage).includes('off'));
 check(s.sound==='Звук: выключен'&&muted,'sound toggle mutes and persists');
 await tap(200,540);await tap(200,460);s=await state();check(!s.paused&&!s.overlay,'resume from pause');

 await page.goto('http://127.0.0.1:'+port+'/?lang=uz');await page.waitForFunction(()=>window.__foodBurger?.scene.getScene('Kitchen')?.ui);
 s=await state();check(s.intro.startsWith('Daraja 3 / 20'),'UZ menu localized');
 check(errors.length===0,'no page errors'+(errors.length?': '+errors.join('; '):''));
 writeFileSync(out+'/burger-ladder-qa.json',JSON.stringify({passed:true,viewport:'390x844 touch',checks},null,2));
 console.log('PASS '+checks.length+' checks');for(const c of checks)console.log(' ✓ '+c);
}finally{await qa.close();await stopQaGame(server)}
