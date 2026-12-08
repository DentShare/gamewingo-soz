import assert from 'node:assert/strict';import {mkdirSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {launchQaBrowser} from './qa-runtime.mjs';
const root=fileURLToPath(new URL('../output/playwright/visual-polish/',import.meta.url));mkdirSync(root,{recursive:true});
const run=await launchQaBrowser(process.env.CHROMIUM_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'),errors=[];
try{
 for(const slug of ['paths','penalties']){
  const context=await run.browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}),page=await context.newPage(),handle='__'+slug;
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(`http://127.0.0.1:${(slug==='paths'?4190:4191)+Number(process.env.WINGO_QA_PORT_OFFSET||0)}/`,{waitUntil:'networkidle'});await page.waitForFunction(h=>window[h]?.scene.isActive('MainMenu'),handle);
  await page.evaluate(({h,slug})=>{const g=window[h];g.registry.set(slug==='paths'?'pathsTaught':'penaltiesTaught',true);g.scene.getScenes(true)[0].scene.start('Game');},{h:handle,slug});await page.waitForTimeout(150);
  const state=()=>page.evaluate(h=>JSON.parse(JSON.stringify(window[h].scene.getScene('Game').world)),handle);
  const point=async(x,y)=>page.evaluate(({h,x,y})=>{const g=window[h],s=g.scene.getScenes(true)[0],cam=s.cameras.main,r=g.canvas.getBoundingClientRect();return{x:r.left+(x-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(y-cam.worldView.y)*cam.zoom/g.scale.displayScale.y};},{h:handle,x,y});
  const tap=async(x,y)=>{const p=await point(x,y);await page.touchscreen.tap(p.x,p.y);};
  if(slug==='paths'){
   const s=await state(),cells=s.pairs[0].solution,client=await context.newCDPSession(page),touch=async(type,p)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{...p,id:1}]:[]});
   for(let i=0;i<cells.length;i++){const c=cells[i],p=await point(24+(c.x+.5)*352/s.size,144+(c.y+.5)*352/s.size);await touch(i?'touchMove':'touchStart',p);await page.waitForTimeout(24);}
   await touch('touchEnd');await page.waitForTimeout(220);await page.screenshot({path:root+'/paths-rounded-connected.png'});
   assert.equal((await state()).moves,1);await tap(200,615);
   const ink=()=>page.evaluate(h=>JSON.parse(JSON.stringify(window[h].scene.getScene('Game').ink.lines)),handle);
   const first=await ink();await page.waitForTimeout(40);const second=await ink();assert.ok(second[1].length>first[1].length);assert.ok(second[1].length<second[1].targetLength);await page.screenshot({path:root+'/paths-hint-reveal.png'});
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.waitForTimeout(80);const frozen=await ink();await page.waitForTimeout(200);assert.deepEqual(await ink(),frozen);console.log('PASS rounded real path, progressive hint reveal, presentation clock freezes on pause');
  }else{
   // Deterministic visual fixture only; shooting and goalkeeper movement still use touch/core.
   await page.evaluate(async h=>{const core=await import('/src/core/match.ts');window[h].scene.getScene('Game').world=core.createMatch(0);},handle);
   await page.waitForTimeout(60);await page.screenshot({path:root+'/football-players.png'});
   await page.evaluate(h=>{window[h].scene.getScene('Game').world.phaseMs=125;},handle);await tap(330,170);await page.waitForTimeout(155);assert.equal((await state()).phase,'playerFlight');await page.screenshot({path:root+'/football-kick.png'});
   await page.waitForTimeout(410);await page.screenshot({path:root+'/football-dive.png'});assert.ok((await state()).botKeeper.x<160);
   await page.waitForFunction(h=>window[h].scene.getScene('Game').world.phase==='defend',handle);const s=await state();await tap(s.botShot.x,s.botShot.y);await page.waitForTimeout(500);await page.screenshot({path:root+'/football-defense.png'});assert.ok(Math.hypot((await state()).keeper.x-200,(await state()).keeper.y-288)>20);console.log('PASS redrawn rear-view striker, real kick, diving goalkeeper, touch defense');
  }
  await context.close();
 }
 assert.deepEqual(errors,[]);console.log('Visual polish verified, no page errors');
}finally{await run.close();}
