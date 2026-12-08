import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launchQaBrowser} from './qa-runtime.mjs';
const output=fileURLToPath(new URL('../output/playwright/review/',import.meta.url));mkdirSync(output,{recursive:true});
const run=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
try{
 const context=await run.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await context.addInitScript(()=>{window.__events=[];window.addEventListener('wingo:bridge-event',e=>window.__events.push(e.detail));});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const games=[['token-football',4195,'__tokenFootball'],['sheep-lanes',4202,'__sheepLanes'],['hill-drive',4201,'__hillDrive'],['shell-jump',4197,'__shellJump']];
 for(const [slug,port,handle] of games){
  await page.goto(`http://127.0.0.1:${port}/?previewLevel=15`,{waitUntil:'networkidle'});await page.waitForFunction(h=>window[h]?.scene.isActive('Game'),handle);
  const before=await page.evaluate(slug=>localStorage.getItem(slug+':ladder'),slug);
  assert.equal(await page.evaluate(h=>window[h].scene.getScene('Game').world.level,handle),15);
  assert.equal(await page.evaluate(h=>window[h].scene.getScene('Game').world.training,handle),false);
  assert.ok(await page.evaluate(h=>window[h].scene.getScene('Game').children.list.some(o=>o.text?.includes('без сохранения')),handle));
  await page.evaluate(h=>window[h].scene.getScene('Game').endGame(),handle);await page.waitForFunction(h=>window[h].scene.isActive('GameOver'),handle);
  assert.equal(await page.evaluate(slug=>localStorage.getItem(slug+':ladder'),slug),before);
  assert.equal(await page.evaluate(()=>window.__events.filter(e=>['GAME_START','GAME_OVER'].includes(e.type)).length),0);
  await page.evaluate(()=>history.back());await page.waitForFunction(h=>window[h].scene.isActive('MainMenu'),handle);
  const six=await page.evaluate(h=>{const g=window[h],s=g.scene.getScene('MainMenu');const find=list=>{for(const o of list){if(o.type==='Text'&&o.text==='6')return o;const found=o.list&&find(o.list);if(found)return found;}};const obj=find(s.children.list),b=obj.getBounds(),r=g.canvas.getBoundingClientRect(),cam=s.cameras.main;return{x:r.left+(b.centerX-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(b.centerY-cam.worldView.y)*cam.zoom/g.scale.displayScale.y};},handle);
  await page.touchscreen.tap(six.x,six.y);await page.waitForFunction(h=>window[h].scene.isActive('Game')&&window[h].scene.getScene('Game').world.level===6,handle);
  console.log('PASS review level, notice, no progress writes or match events, menu',slug);
 }
 // A real preview victory must also leave existing progress untouched.
 await page.goto('http://127.0.0.1:4195/?previewLevel=1',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__tokenFootball?.scene.isActive('Game'));
 await page.evaluate(()=>localStorage.setItem('token-football:ladder','{"stars":[2],"best":[100]}'));
 const before=await page.evaluate(()=>localStorage.getItem('token-football:ladder'));
 const client=await context.newCDPSession(page),point=(x,y)=>page.evaluate(({x,y})=>{const g=window.__tokenFootball,s=g.scene.getScene('Game'),c=s.cameras.main,r=g.canvas.getBoundingClientRect();return{x:r.left+(x+20-c.worldView.x)*c.zoom/g.scale.displayScale.x,y:r.top+(y+142-c.worldView.y)*c.zoom/g.scale.displayScale.y};},{x,y});
 for(let goal=1;goal<=2;goal++){
  await page.waitForFunction(()=>window.__tokenFootball.scene.getScene('Game').world.phase==='player');const b=await page.evaluate(()=>window.__tokenFootball.scene.getScene('Game').world.bodies[2]);
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...await point(b.x,b.y),id:1}]});await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...await point(b.x,b.y+130),id:1}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForFunction(n=>window.__tokenFootball.scene.getScene('Game').world.goals===n,goal);
 }
 await page.waitForFunction(()=>window.__tokenFootball.scene.isActive('GameOver'));assert.equal(await page.evaluate(()=>localStorage.getItem('token-football:ladder')),before);assert.equal(await page.evaluate(()=>window.__tokenFootball.scene.getScene('Game').world.ended),'win');
 assert.equal(await page.evaluate(()=>window.__events.filter(e=>['GAME_START','GAME_OVER'].includes(e.type)).length),0);console.log('PASS real preview win does not save or send match events');
 await page.screenshot({path:output+'preview-win.png'});
 for(const raw of ['0','16','NaN','1.5']){await page.goto('http://127.0.0.1:4195/?previewLevel='+raw,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__tokenFootball?.scene.isActive('MainMenu'));}console.log('PASS invalid review levels remain normal menu');
 await page.goto('http://127.0.0.1:4203/#playtest',{waitUntil:'networkidle'});assert.equal(await page.locator('#playtest a').count(),15);await page.locator('#playtest').screenshot({path:output+'five-games-mobile.png'});assert.deepEqual(errors,[]);await context.close();
}finally{await run.close();}
