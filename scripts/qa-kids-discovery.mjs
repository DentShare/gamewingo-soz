import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {launchQaBrowser,startQaGame,stopQaGame} from './qa-runtime.mjs';
const slugs=['shadow-match','animal-homes','shape-builder','jigsaw'],servers=slugs.map((s,i)=>startQaGame(process.cwd(),s,8891+i)),qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
const out='output/playwright/kids-discovery';mkdirSync(out,{recursive:true});
try{
 const context=await qa.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(let g=0;g<3;g++){
  const slug=slugs[g],key='__'+slug;
  for(let i=0;i<50;i++){try{await page.goto(`http://127.0.0.1:${8891+g}/?lang=ru`);break}catch{await new Promise(r=>setTimeout(r,100))}}
  await page.waitForFunction(key=>window[key]?.scene.isActive('Menu'),key);
  await page.evaluate(()=>{window.__events=[];addEventListener('wingo:bridge-event',e=>window.__events.push(e.detail));localStorage.setItem('wingo:bonus',JSON.stringify({balance:123,keys:[],checkin:{last:0,run:0}}))});
  await page.screenshot({path:`${out}/${slug}-menu.png`});
  const point=async(x,y)=>page.evaluate(({key,x,y})=>{const game=window[key],s=game.scene.getScenes(true)[0],c=s.cameras.main,r=game.canvas.getBoundingClientRect();return {x:r.left+(x-c.worldView.x)*c.zoom/game.scale.displayScale.x,y:r.top+(y-c.worldView.y)*c.zoom/game.scale.displayScale.y}},{key,x,y});
  const tap=async(x,y)=>{const p=await point(x,y);await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(50)};
  await tap(200,550);await page.waitForFunction(key=>window[key].scene.isActive('Play'),key);
  await page.screenshot({path:`${out}/${slug}-play.png`});
  await page.evaluate(key=>window[key].scene.getScene('Play').answer('invalid'),key);
  assert.ok(await page.evaluate(key=>window[key].scene.getScene('Play').world.hint,key));
  // Real touch transfer, not a call into the answer function.
  const target=await page.evaluate(key=>{const s=window[key].scene.getScene('Play'),w=s.world,id=w.level.mode==='homes'?({dog:'kennel',bird:'nest',bee:'hive',fish:'aquarium',frog:'pond',rabbit:'burrow'})[w.level.queue[w.index]]:w.level.queue[w.index];return s.targets.find(t=>t.id===id)},key);
  const from=await point(200,562),to=await point(target.x,target.y),client=await context.newCDPSession(page);
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...from,id:1}]});
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x,y:from.y-30,id:1}]});await page.waitForTimeout(60);
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...to,id:1}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(100);
  assert.equal(await page.evaluate(key=>window[key].scene.getScene('Play').world.index,key),1,slug+' one transfer');
  await page.keyboard.press('Escape');assert.equal(await page.evaluate(key=>window[key].scene.getScene('Play').paused,key),true);
  await page.evaluate(key=>{const s=window[key].scene.getScene('Play');s.sheet.close();s.sheet=null;s.paused=false},key);
  for(let i=0;i<8;i++){
   const next=await page.evaluate(key=>{const s=window[key].scene.getScene('Play');if(!s.scene.isActive())return null;const w=s.world,id=w.level.mode==='homes'?({dog:'kennel',bird:'nest',bee:'hive',fish:'aquarium',frog:'pond',rabbit:'burrow'})[w.level.queue[w.index]]:w.level.queue[w.index];return s.targets.find(t=>t.id===id)},key);if(!next)break;await tap(next.x,next.y);
  }
  await page.waitForFunction(key=>window[key].scene.isActive('Result'),key);await page.screenshot({path:`${out}/${slug}-result.png`});
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('wingo:bonus')).balance),123,'no currency mutation');
  assert.equal(await page.evaluate(()=>window.__events.filter(e=>e.type==='GAME_START').length),1);
  assert.equal(await page.evaluate(()=>window.__events.filter(e=>e.type==='GAME_OVER').length),1);
  await page.reload();await page.waitForFunction(key=>window[key]?.scene.isActive('Menu'),key);assert.equal(await page.evaluate(slug=>JSON.parse(localStorage.getItem(slug+':ladder')).stars[0],slug),3,'saved progress');
  // End-game content must remain playable with larger boards.
  await page.evaluate(key=>{const g=window[key];g.registry.set('level',60);g.scene.getScenes(true)[0].scene.start('Play')},key);await page.waitForTimeout(150);
  await page.screenshot({path:`${out}/${slug}-60.png`});
  await page.evaluate(()=>window.postMessage({type:'PAUSE'},'*'));await page.waitForTimeout(50);assert.equal(await page.evaluate(key=>window[key].scene.getScene('Play').paused,key),true);
  await page.evaluate(()=>window.postMessage({type:'RESUME'},'*'));await page.waitForTimeout(50);await page.evaluate(key=>{const s=window[key].scene.getScene('Play');s.sheet.close();s.sheet=null;s.paused=false},key);
  for(let i=0;i<8;i++){const next=await page.evaluate(key=>{const s=window[key].scene.getScene('Play');if(!s.scene.isActive())return null;const w=s.world,id=w.level.mode==='homes'?({dog:'kennel',bird:'nest',bee:'hive',fish:'aquarium',frog:'pond',rabbit:'burrow'})[w.level.queue[w.index]]:w.level.queue[w.index];return s.targets.find(t=>t.id===id)},key);if(!next)break;await tap(next.x,next.y)}
  await page.waitForFunction(key=>window[key].scene.isActive('Result'),key);
  await tap(200,550);await page.waitForTimeout(70);assert.equal(await page.evaluate(key=>window[key].scene.getScene('Play').world.level.n,key),1,'last task replay');
  await client.detach();console.log('PASS',slug,'real drag, completion, pause, saved progress, no wallet changes, final task and replay');
 }
 await page.goto('http://127.0.0.1:8894/');await page.waitForFunction(()=>window.__jigsaw?.scene.isActive('MainMenu'));
 for(const id of ['sunny-day','apple-tree','little-boat','snowman','aquarium']){
  await page.evaluate(id=>{const g=window.__jigsaw;g.registry.set('learnPicture',id);g.scene.getScenes(true)[0].scene.start('Learn')},id);await page.waitForTimeout(160);
  const targets=await page.evaluate(async id=>(await import('/src/core/stories.ts')).STORIES[id].targets,id);
  for(const q of targets){const p=await page.evaluate(q=>{const g=window.__jigsaw,s=g.scene.getScene('Learn'),c=s.cameras.main,r=g.canvas.getBoundingClientRect();return {x:r.left+(40+q.x*3.2-c.worldView.x)*c.zoom/g.scale.displayScale.x,y:r.top+(130+q.y*3.2-c.worldView.y)*c.zoom/g.scale.displayScale.y}},q);await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(70)}
  assert.equal(await page.evaluate(()=>window.__jigsaw.scene.getScene('Learn').finished),true,id);await page.screenshot({path:`${out}/story-${id}.png`});
 }
 assert.deepEqual(errors,[]);console.log('PASS five jigsaw educational stories, no browser errors');
 writeFileSync(`${out}/report.json`,JSON.stringify({games:slugs,errors,passed:true},null,2));await context.close();
}finally{await qa.close();await Promise.all(servers.map(stopQaGame))}
