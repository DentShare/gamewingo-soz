import assert from 'node:assert/strict';import {mkdirSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {launchQaBrowser} from './qa-runtime.mjs';
const root=fileURLToPath(new URL('../output/playwright/spiral-motion-2026-10-17/',import.meta.url));mkdirSync(root,{recursive:true});
const run=await launchQaBrowser(process.env.CHROMIUM_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'),errors=[];
try{
 const context=await run.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(`http://127.0.0.1:${4192+Number(process.env.WINGO_QA_PORT_OFFSET||0)}/`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__spiral?.scene.isActive('MainMenu'));
 const colors=[];
 for(const level of [1,2,3,4,10,15]){
  await page.evaluate(level=>{const g=window.__spiral;g.registry.set('spiralTaught',true);g.registry.set('level',level);g.scene.getScenes(true)[0].scene.start('Game');},level);await page.waitForTimeout(220);
  colors.push(await page.evaluate(async level=>(await import('/src/game/visual.ts')).levelPalette(level).main,level));await page.screenshot({path:root+`/level-${level}.png`});assert.equal(await page.evaluate(()=>window.__spiral.scene.getScene('Game').world.level),level);
 }
 assert.equal(new Set(colors).size,6);console.log('PASS six distinct rendered themes, including dangerous level 15');
 await page.evaluate(()=>window.postMessage({type:'PAUSE'},'*'));await page.waitForTimeout(250);const frozen=await page.evaluate(()=>JSON.stringify(window.__spiral.scene.getScene('Game').visual));await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>JSON.stringify(window.__spiral.scene.getScene('Game').visual)),frozen);console.log('PASS camera velocity, ring fragments and active animation time freeze on pause');
 await context.close();
const reduce=await run.browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),reducedPage=await reduce.newPage();reducedPage.on('pageerror',e=>errors.push(e.message));await reducedPage.goto(`http://127.0.0.1:${4192+Number(process.env.WINGO_QA_PORT_OFFSET||0)}/`,{waitUntil:'networkidle'});await reducedPage.waitForFunction(()=>window.__spiral?.scene.isActive('MainMenu'));
 await reducedPage.evaluate(async()=>{const g=window.__spiral;g.registry.set('spiralTaught',true);g.registry.set('level',3);g.scene.getScenes(true)[0].scene.start('Game');});await reducedPage.waitForTimeout(100);
 await reducedPage.evaluate(async()=>{const s=window.__spiral.scene.getScene('Game'),core=await import('/src/core/world.ts');core.rotate(s.world,core.signed(core.gapRotation(s.world.rings[0])-s.world.targetRotation));});await reducedPage.waitForFunction(()=>window.__spiral.scene.getScene('Game').world.passed>=1);assert.equal(await reducedPage.evaluate(()=>window.__spiral.scene.getScene('Game').visual.effects.length),0);await reducedPage.screenshot({path:root+'/reduced-motion.png'});console.log('PASS reduced-motion omits ring fragments while physics still progresses');await reduce.close();
 assert.deepEqual(errors,[]);console.log('Motion/color QA passed; no page errors');
}finally{await run.close();}
