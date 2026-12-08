import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {startQaGame,stopQaGame,launchQaBrowser} from './qa-runtime.mjs';
const server=startQaGame(process.cwd(),'sheep-lanes',8780),qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
mkdirSync('output/playwright/sheep-balance',{recursive:true});
try{
 const context=await qa.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(let i=0;i<50;i++){try{await page.goto('http://127.0.0.1:8780/');break}catch{await new Promise(r=>setTimeout(r,200))}}
 await page.waitForFunction(()=>window.__sheepLanes?.scene.isActive('MainMenu'));
 // Open a late level for QA only. No position, money, wave, or result injection.
 await page.evaluate(()=>{const g=window.__sheepLanes;g.registry.set('pilotTaught',true);g.registry.set('level',15);g.scene.getScenes(true)[0].scene.start('Game')});
 await page.waitForFunction(()=>window.__sheepLanes.scene.isActive('Game'));
 const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(window.__sheepLanes.scene.getScene('Game').world)));
 const tap=async(x,y)=>{const p=await page.evaluate(({x,y})=>{const g=window.__sheepLanes,s=g.scene.getScene('Game'),r=g.canvas.getBoundingClientRect(),c=s.cameras.main;return{x:r.left+(x+20-c.worldView.x)*c.zoom/g.scale.displayScale.x,y:r.top+(y+142-c.worldView.y)*c.zoom/g.scale.displayScale.y}},{x,y});await page.touchscreen.tap(p.x,p.y)};
 assert.equal((await state()).coins,0);
 const deadline=Date.now()+50000;let purchased=false,paused=false;
 while(Date.now()<deadline){
  const s=await state();if(s.ended)break;
  if(s.spent>0)purchased=true;
  if(purchased&&!paused){
   await page.keyboard.press('Escape');await page.waitForTimeout(80);const before=await state();assert.equal(before.paused,true);
   await page.waitForTimeout(250);assert.deepEqual(await state(),before);
   const p=await page.evaluate(()=>{const g=window.__sheepLanes,s=g.scene.getScene('Game');function find(list){for(const o of list){if(o.list?.some(c=>c.text==='Продолжить')&&o.list?.some(c=>c.input?.enabled)){const m=o.getWorldTransformMatrix(),r=g.canvas.getBoundingClientRect(),c=s.cameras.main;return{x:r.left+(m.tx-c.worldView.x)*c.zoom/g.scale.displayScale.x,y:r.top+(m.ty-c.worldView.y)*c.zoom/g.scale.displayScale.y}}if(o.list){const p=find(o.list);if(p)return p}}}return find(s.children.list)});
   assert.ok(p);await page.touchscreen.tap(p.x,p.y);paused=true;continue;
  }
  const weight=s.coins>=5?3:s.coins>=3?2:1;
  if(s.cooldown<=0&&(weight!==1||s.freeCooldown<=0)){
   const lanes=[0,1,2].map(lane=>({lane,risk:s.sheep.filter(q=>q.lane===lane).reduce((n,q)=>n+(q.team===1?[1,2,4][q.weight-1]*2:-.3),0)+(s.nextLane===lane?1:0)})).sort((a,b)=>a.risk-b.risk);
   const target=lanes.find(v=>!s.sheep.some(q=>q.lane===v.lane&&Math.abs(q.x-24)<36));
   if(target){await tap(60+(weight-1)*120,435);await tap(90,140+target.lane*95)}
  }
  await page.waitForTimeout(300);
 }
 const result=await state();assert.equal(result.ended,'win');assert.equal(purchased,true);assert.equal(paused,true);
 assert.ok(result.earned>=result.spent);await page.screenshot({path:'output/playwright/sheep-balance/level15-win.png'});
 assert.deepEqual(errors,[]);console.log(`PASS level 15: legal mobile win, earned ${result.earned}, spent ${result.spent}, errors ${result.errors}, ${Math.round(result.elapsedMs/100)/10}s; pause freezes wave/coins/physics`);
 await context.close();
}finally{await qa.close();await stopQaGame(server)}
