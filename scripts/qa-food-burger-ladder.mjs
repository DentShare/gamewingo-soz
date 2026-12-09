// Браузерная проверка лестницы бургерной настоящими touch-событиями:
// пошаговая подсказка, один клиент на первых уровнях, звёзды по ошибкам,
// сохранение прогресса, «Следующий уровень», продолжение после перезагрузки, звук в паузе,
// гриль (котлета жарится и пригорает), терпение клиентов с 4-го уровня.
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
 const load=async()=>{await page.goto('http://127.0.0.1:'+port+'/?lang=ru');await page.waitForFunction(()=>window.__foodBurger?.scene.isActive('MainMenu'))};
 await load();await page.evaluate(()=>localStorage.clear());await load();
 const state=()=>page.evaluate(()=>{const g=window.__foodBurger,on=k=>g.scene.isActive(k),s=g.scene.getScene('Game'),screen=['MainMenu','GameOver'].find(on),sc=screen&&g.scene.getScene(screen);
  // Меню и итоги — отдельные сцены; пауза — шит внутри смены.
  const body=sc?sc.texts.map(([t])=>t).filter(t=>!sc.labels.includes(t)).slice(1).map(t=>t.text).join('\n'):s.introLabel?.text;
  const game=on('Game');return{h:g.scale.height,scene:screen||'Game',level:s.level,ended:on('GameOver')||!!s.ended,paused:game&&s.paused,started:game&&s.started,hint:game?s.hint.text:'',intro:body,overlay:!!screen||(game&&s.paused),button:sc?sc.labels[0].text:s.overlayButton?.text.text,sound:game&&s.soundButton.box.visible?s.soundButton.text.text:null,active:s.shift?.active,mistakes:s.shift?.mistakes,cardX:game?s.cards[0].box.x:0,tickets:s.shift?.tickets.map(t=>t?{slot:t.slot,busy:t.busy,recipe:t.dish.recipeId,added:[...t.dish.added],status:t.dish.status,products:t.order.products.map(p=>p.recipeId)}:null)}});
 const tap=async(x,y)=>{const {h}=await state(),b=await page.locator('canvas').boundingBox();await page.touchscreen.tap(b.x+x*b.width/400,b.y+y*b.height/h)};
 const idle=()=>page.waitForFunction(()=>{const g=window.__foodBurger;if(g.scene.isActive('GameOver'))return true;if(!g.scene.isActive('Game'))return false;const s=window.__foodBurger.scene.getScene('Game');return s.ended||s.shift.tickets.every(t=>!t||(!t.busy&&t.phase==='waiting'))});
 /** Смена запущена заново: старая сцена итогов/меню уже уступила место Game. */
 const playing=()=>page.waitForFunction(()=>{const g=window.__foodBurger;return g.scene.isActive('Game')&&!g.scene.isActive('GameOver')&&!g.scene.isActive('MainMenu')&&g.scene.getScene('Game').started&&!g.scene.getScene('Game').ended});
 const station=async id=>{const {h}=await state(),i=ids.indexOf(id);await tap(40+i%5*80,i<5?h-99:h-35)};
 const recipes={burger_classic:['bun_bottom','tomato_sauce','beef_patty','lettuce','tomato','bun_top'],burger_cheese:['bun_bottom','tomato_sauce','beef_patty','cheese_slice','lettuce','tomato','bun_top']};
 const names={bun_bottom:'Низ',tomato_sauce:'Соус',beef_patty:'котлету на гриль',cheese_slice:'Сыр',lettuce:'Салат',tomato:'Томат',bun_top:'Верх'};
 const grillReady=()=>page.waitForFunction(()=>window.__foodBurger.scene.getScene('Game').kit.grill.readySlot()>=0,null,{timeout:15000});
 const tapGrill=async()=>{const {h}=await state(),i=await page.evaluate(()=>window.__foodBurger.scene.getScene('Game').kit.grill.readySlot());await tap(i?236:164,h-163)};
 /** Обслужить текущий заказ по рецепту, проверяя пошаговую подсказку перед каждым касанием. */
 async function serveOne(checkHints){
  await idle();let s=await state();const t=s.tickets[0];
  for(const id of recipes[t.recipe]){
   if(checkHints){s=await state();check(s.hint==='Теперь: '+names[id],'step hint names '+id+' (got "'+s.hint+'")')}
   if(id!=='beef_patty'){await station(id);await idle();continue}
   // Котлета: сырую на гриль, ждём, пока прожарится, и только потом — в бургер.
   if(!(await page.evaluate(()=>window.__foodBurger.scene.getScene('Game').kit.grill.readySlot()>=0))){await station(id);if(checkHints){await page.waitForTimeout(400);check((await state()).hint==='Жарится… подожди','cooking hint while the patty grills')}}
   await grillReady();if(checkHints)check((await state()).hint==='Теперь: котлету с гриля','grill-ready hint');await tapGrill();await idle();
  }
  if(checkHints)check((await state()).hint.startsWith('Готово'),'ready prompt after closing bun');
  await tap(200,(await state()).h-520);await idle();
  if(checkHints)check((await state()).hint==='Теперь: Отдать заказ','step hint points to serving');
  const before=await page.evaluate(()=>window.__foodBurger.scene.getScene('Game').shift.completed);
  await tap(200,(await state()).h-304);
  await page.waitForFunction(n=>window.__foodBurger.scene.getScene('Game').shift.completed>n,before,{timeout:15000});
 }

 let s=await state();
 check(s.overlay&&s.intro.startsWith('Уровень 1 / 20'),'fresh player starts at level 1');
 await tap(200,460);await playing();await idle();s=await state();
 check(s.active===1&&s.tickets[1]===null,'level 1 has one guest at the counter');
 check(Math.abs(s.cardX-200)<1,'single order card is centred');
 await page.screenshot({path:out+'/burger-ladder-level1.png'});
 while(!(await state()).ended)await serveOne(true);
 await page.waitForFunction(()=>window.__foodBurger.scene.isActive('GameOver'));s=await state();
 check(s.intro.includes('★★★')&&s.intro.includes('Ошибок: 0')&&s.intro.includes('Сердечки: 6 / 6'),'clean level gives three stars and all hearts');
 check(s.button==='Следующий уровень','result offers the next level');
 const saved=await page.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.includes('food-burger')));
 check(saved.length===1&&JSON.parse(saved[0][1]).stars?.[0]===3,'level 1 stars saved through game-progress ('+(saved[0]?.[0])+')');
 await page.screenshot({path:out+'/burger-ladder-result.png'});

 await tap(200,460);await playing();await idle();s=await state();
 check(s.level===2&&!s.ended&&s.active===1,'next level starts level 2');
 await station('beef_patty');await grillReady();
 for(let i=0;i<3;i++){await tapGrill();await page.waitForTimeout(60)}
 s=await state();const kept=await page.evaluate(()=>window.__foodBurger.scene.getScene('Game').kit.grill.readySlot()>=0);
 check(s.mistakes===3&&s.tickets[0].added.length===0&&kept,'patty before base rejected, counted, and stays on the grill');
 check(s.hint==='Сначала положи нижнюю булочку','base-first hint shown');
 while(!(await state()).ended)await serveOne(false);
 await page.waitForFunction(()=>window.__foodBurger.scene.isActive('GameOver'));s=await state();check(s.intro.includes('★☆☆')&&s.intro.includes('Ошибок: 3'),'three mistakes give one star');

 await load();s=await state();
 check(s.intro.startsWith('Уровень 3 / 20'),'reload continues from the next unplayed level');
 await tap(200,460);await playing();await idle();
 await tap(352,33);s=await state();
 check(s.paused&&s.sound==='Звук: включён','pause sheet shows sound toggle');
 await tap(200,540);s=await state();
 const muted=await page.evaluate(()=>Object.values(localStorage).includes('off'));
 check(s.sound==='Звук: выключен'&&muted,'sound toggle mutes and persists');
 await tap(200,540);await tap(200,460);s=await state();check(!s.paused&&!s.overlay,'resume from pause');

 // Пригорание (с 4-го уровня): котлета ждёт на гриле дольше окна — чернеет, её выбрасывают тапом.
 await page.evaluate(()=>{const g=window.__foodBurger;g.registry.set('level',4);g.scene.getScenes(true)[0].scene.start('Game')});await idle();
 s=await state();const p=await page.evaluate(()=>{const s=window.__foodBurger.scene.getScene('Game'),t=s.shift.tickets[0];return{max:t.patienceMax,burn:s.kit.grill.spec.burnMs}});
 check(Number.isFinite(p.max)&&Number.isFinite(p.burn),'level 4 turns on patience and burning');
 await station('beef_patty');await grillReady();
 await page.evaluate(()=>{const g=window.__foodBurger.scene.getScene('Game').kit.grill,i=g.readySlot();g.slots[i].t=g.spec.burnMs-30});
 await page.waitForFunction(()=>window.__foodBurger.scene.getScene('Game').kit.grill.burnt===1);
 check((await state()).hint==='Подгорело! Нажми, чтобы выбросить','burnt patty announced');
 await page.screenshot({path:out+'/burger-grill-burnt.png'});
 const burntSlot=await page.evaluate(()=>window.__foodBurger.scene.getScene('Game').kit.grill.slots.findIndex(x=>x.state==='burnt'));
 await tap(burntSlot?236:164,(await state()).h-163);
 check(await page.evaluate(()=>window.__foodBurger.scene.getScene('Game').kit.grill.slots.every(x=>x.state==='empty')),'tap throws the burnt patty away');
 // Терпение: у клиента кончается время — он сердится и уходит, место занимает следующий.
 await page.evaluate(()=>{const t=window.__foodBurger.scene.getScene('Game').shift.tickets[0];t.patience=t.patienceMax*.2});
 await page.waitForTimeout(150);await page.screenshot({path:out+'/burger-patience-angry.png'});
 await page.evaluate(()=>{window.__foodBurger.scene.getScene('Game').shift.tickets[0].patience=1});
 await page.waitForFunction(()=>window.__foodBurger.scene.getScene('Game').shift.lost===1);
 check((await state()).hint==='Клиент ушёл, не дождавшись','lost customer announced');
 await page.waitForFunction(()=>{const s=window.__foodBurger.scene.getScene('Game');return s.shift.completed===1&&s.shift.tickets[0]&&!s.shift.tickets[0].lost});
 check(true,'next customer takes the place of the one who left');

 await page.goto('http://127.0.0.1:'+port+'/?lang=uz');await page.waitForFunction(()=>window.__foodBurger?.scene.isActive('MainMenu'));
 s=await state();check(s.intro.startsWith('Daraja 3 / 20')&&s.intro.includes('Kotletlar grilda'),'UZ menu localized');
 check(errors.length===0,'no page errors'+(errors.length?': '+errors.join('; '):''));
 writeFileSync(out+'/burger-ladder-qa.json',JSON.stringify({passed:true,viewport:'390x844 touch',checks},null,2));
 console.log('PASS '+checks.length+' checks');for(const c of checks)console.log(' ✓ '+c);
}finally{await qa.close();await stopQaGame(server)}
