import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {launchQaBrowser} from '../scripts/qa-runtime.mjs';
mkdirSync('output/playwright/sheep-audit',{recursive:true});
const qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe'),report=[];
try{
 for(const [name,base] of [['main','https://gamewingo-soz.vercel.app'],['playtest','https://wingo-playtest.vercel.app']]){
  const context=await qa.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];
  await context.addInitScript(()=>{window.__auditEvents=[];window.addEventListener('wingo:bridge-event',e=>window.__auditEvents.push(e.detail))});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`${base}/sheep-lanes/?lang=ru`,{waitUntil:'networkidle'});await page.locator('canvas').waitFor();await page.waitForTimeout(400);
  const point=(x,y)=>page.evaluate(({x,y})=>{const r=document.querySelector('canvas').getBoundingClientRect(),h=Math.min(1024,Math.max(720,Math.round(400*innerHeight/innerWidth)));return {x:r.left+x/400*r.width,y:r.top+(y-(360-h/2))/h*r.height}},{x,y});
  const tap=async(x,y)=>{const p=await point(x,y);await page.touchscreen.tap(p.x,p.y)};
  await tap(200,677);await page.waitForTimeout(300);
  await tap(110,282); // Real tutorial action on lane 1, no state injection.
  await page.waitForFunction(()=>window.__auditEvents.some(e=>e.type==='GAME_START'),null,{timeout:10000});
  await page.waitForTimeout(300);await page.screenshot({path:`output/playwright/sheep-audit/${name}-start.png`});
  const deadline=Date.now()+40000;
  while(Date.now()<deadline){
   if(await page.evaluate(()=>window.__auditEvents.some(e=>e.type==='GAME_OVER')))break;
   await tap(110,377); // One fixed lane, free sheep only.
   await page.waitForTimeout(1650);
  }
  const events=await page.evaluate(()=>window.__auditEvents);
  assert.equal(events.filter(e=>e.type==='GAME_OVER').length,1);
  const result=events.find(e=>e.type==='GAME_EVENT'&&e.name==='sheep_lanes_prototype_finished');
  assert.equal(result?.payload.cleared,true);
  assert.equal(events.filter(e=>e.type==='REWARD_CLAIM').length,0);
  await page.screenshot({path:`output/playwright/sheep-audit/${name}-result.png`});
  const stored=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.includes('sheep-lanes'))));
  await page.reload();await page.locator('canvas').waitFor();await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.includes('sheep-lanes')))),stored);
  assert.deepEqual(errors,[]);
  const row={name,base,gameOver:events.find(e=>e.type==='GAME_OVER'),result:result.payload,progressSurvivesReload:true,errors};report.push(row);console.log(JSON.stringify(row));
  await context.close();
 }
 writeFileSync('output/sheep-live-audit.json',JSON.stringify(report,null,2));
}finally{await qa.close()}
