import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launchQaBrowser} from './qa-runtime.mjs';
const output=fileURLToPath(new URL('../output/playwright/rope-swing/',import.meta.url));
mkdirSync(output,{recursive:true});
const run=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
try {
 const context=await run.browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(`http://127.0.0.1:${4194+Number(process.env.WINGO_QA_PORT_OFFSET||0)}/`,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>window.__ropeSwing?.scene.isActive('MainMenu'));
 const client=await context.newCDPSession(page);
 const point=await page.evaluate(()=>{const g=window.__ropeSwing,s=g.scene.getScenes(true)[0],cam=s.cameras.main,r=g.canvas.getBoundingClientRect();return{x:r.left+(200-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(435-cam.worldView.y)*cam.zoom/g.scale.displayScale.y};});
 const touch=type=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchStart'?[{...point,id:1}]:[]});
 const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(window.__ropeSwing.scene.getScene('Game').world)));
 for(const level of [16,21,26,30]) {
  await page.goto(`http://127.0.0.1:${4194+Number(process.env.WINGO_QA_PORT_OFFSET||0)}/?previewLevel=${level}`,{waitUntil:'networkidle'});
  await page.waitForFunction(()=>window.__ropeSwing?.scene.isActive('MainMenu'));
  const saved=await page.evaluate(()=>localStorage.getItem('rope-swing:ladder'));
  assert.equal(await page.evaluate(()=>window.__ropeSwing.registry.get('ropePreview')),true);
  if(level===30)await page.screenshot({path:output+'preview-menu-30.png'});
  const play=await page.evaluate(()=>{const g=window.__ropeSwing,s=g.scene.getScenes(true)[0],cam=s.cameras.main,r=g.canvas.getBoundingClientRect();return{x:r.left+(200-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(642-cam.worldView.y)*cam.zoom/g.scale.displayScale.y};});
  await page.touchscreen.tap(play.x,play.y);
  await page.waitForFunction(()=>window.__ropeSwing.scene.isActive('Game'));
  await page.waitForTimeout(120);
  const initial=await state();await page.waitForTimeout(120);assert.deepEqual(await state(),initial);
  let held=false,notBefore=0,shot=false;
  for(let i=0;i<1800;i++){
   if(await page.evaluate(()=>window.__ropeSwing.scene.isActive('GameOver')))break;
   const s=await state();
   if(s.ended){await page.waitForTimeout(30);continue;}
   if(held&&(!s.rope||s.x>s.anchors[s.rope.id].x+s.rope.length*.4)){
    await touch('touchEnd');held=false;notBefore=Date.now()+200;
   }else if(!held&&Date.now()>=notBefore&&s.anchors.some(a=>!a.spent&&a.x>=s.x-28&&a.y<s.y-35&&Math.hypot(a.x-s.x,a.y-s.y)<=300)){
    await touch('touchStart');held=true;
   }
   if(!shot&&s.passed>=2&&s.rope){await page.screenshot({path:output+`chapter-${level}.png`});shot=true;}
   await page.waitForTimeout(14);
  }
  if(held)await touch('touchEnd');
  await page.waitForFunction(()=>window.__ropeSwing.scene.isActive('GameOver'),undefined,{timeout:5000});
  const result=await state();assert.equal(result.ended,'win',JSON.stringify({level,errors:result.errors,passed:result.passed}));assert.equal(result.errors,0);
  assert.ok(result.grabs>1);assert.ok(result.score<=1000);assert.ok(result.elapsedMs>0&&result.elapsedMs<=120000);
  assert.equal(await page.evaluate(()=>localStorage.getItem('rope-swing:ladder')),saved,'Preview must not write progress');
  console.log(`PASS level ${level}: real touch completion; no falls; ${result.grabs} grabs`);
 }
 assert.deepEqual(errors,[]);
 await context.close();
} finally {await run.close();}
