import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launchQaBrowser,startQaGame,stopQaGame} from './qa-runtime.mjs';
const server=startQaGame(process.cwd(),'sheep-lanes',8778);
const output=fileURLToPath(new URL('../output/playwright/sheep-lanes/',import.meta.url));mkdirSync(output,{recursive:true});
const run=await launchQaBrowser(process.env.CHROMIUM_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe');
try{
 const context=await run.browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(let i=0;i<50;i++){try{await page.goto('http://127.0.0.1:8778/',{waitUntil:'networkidle'});break}catch{await new Promise(r=>setTimeout(r,200))}}await page.waitForFunction(()=>window.__sheepLanes?.scene.isActive('MainMenu'));
 const start=level=>page.evaluate(level=>{const g=window.__sheepLanes;g.registry.set('pilotTaught',true);g.registry.set('level',level);g.scene.getScenes(true)[0].scene.start('Game');},level);
 const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(window.__sheepLanes.scene.getScene('Game').world)));
 const tap=async(x,y)=>{const p=await page.evaluate(({x,y})=>{const g=window.__sheepLanes,s=g.scene.getScene('Game'),cam=s.cameras.main,r=g.canvas.getBoundingClientRect();return{x:r.left+(x+20-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(y+142-cam.worldView.y)*cam.zoom/g.scale.displayScale.y};},{x,y});await page.touchscreen.tap(p.x,p.y);};
 await start(1);await page.waitForFunction(()=>window.__sheepLanes.scene.isActive('Game'));
 await tap(300,435);await tap(90,140);assert.equal((await state()).sheep.length,0);assert.equal((await state()).coins,0);
 await page.screenshot({path:output+'coins-empty.png'});await tap(60,435);
 const deadline=Date.now()+45000;let purchased=false;
 while(Date.now()<deadline){const s=await state();if(s.ended)break;
  if(s.freeCooldown<=0){const ranked=[0,1,2].map(lane=>({lane,risk:s.sheep.filter(q=>q.lane===lane).reduce((v,q)=>v+(q.team===1?[1,2,4][q.weight-1]*2:-.3),0)+(s.nextLane===lane?1:0)})).sort((a,b)=>a.risk-b.risk);
   const lane=ranked.find(v=>!s.sheep.some(q=>q.lane===v.lane&&Math.abs(q.x-24)<36))?.lane;
   if(lane!==undefined){
    if(!purchased&&s.coins>=3&&s.cooldown<=0&&s.celebrate===0){
     await tap(180,435);await tap(90,140+lane*95);
     purchased=(await state()).spent>=3;await tap(60,435);
    }else await tap(90,140+lane*95);
   }
  }await page.waitForTimeout(250);
 }
 assert.equal((await state()).ended,'win');assert.equal(purchased,true);await page.waitForFunction(()=>window.__sheepLanes.scene.isActive('GameOver'));
 await page.screenshot({path:output+'win-real-touch.png'});assert.deepEqual(errors,[]);
 assert.ok((await state()).earned>=15);
 await page.evaluate(()=>localStorage.setItem('wingo:sheep-lanes:coins:v1','9999'));
 await start(15);await page.waitForFunction(()=>window.__sheepLanes.scene.isActive('Game'));
 assert.equal((await state()).coins,0);
 // Visual/contact fixture only; normal touch victory above earned rewards without injection.
 await page.evaluate(()=>window.__sheepLanes.scene.getScene('Game').world.coins=5);
 await tap(300,435);await tap(90,330);
 assert.equal((await state()).sheep[0].weight,3);assert.equal((await state()).coins,0);
 await tap(90,330);assert.equal((await state()).coins,0);
 await page.waitForFunction(()=>window.__sheepLanes.scene.getScene('Game').world.sheep.some(q=>q.contact),null,{timeout:15000});
 await page.screenshot({path:output+'coins-contact.png'});
 await page.reload();await page.waitForFunction(()=>window.__sheepLanes?.scene.isActive('MainMenu'));await start(1);await page.waitForFunction(()=>window.__sheepLanes.scene.isActive('Game'));assert.equal((await state()).coins,0);
 await page.goto('http://127.0.0.1:8778/?lang=uz');await page.waitForFunction(()=>window.__sheepLanes?.scene.isActive('MainMenu'));await start(1);await page.waitForFunction(()=>window.__sheepLanes.scene.isActive('Game'));await page.screenshot({path:output+'coins-uz.png'});
 assert.deepEqual(errors,[]);console.log('PASS: zero-balance free-sheep win, earned coins, paid ram fixture, blocked purchase, reset and legacy savings ignored, UZ');await context.close();
}finally{await run.close();await stopQaGame(server);}
