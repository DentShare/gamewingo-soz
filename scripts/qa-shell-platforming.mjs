import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launchQaBrowser} from './qa-runtime.mjs';
const output=fileURLToPath(new URL('../output/playwright/shell-jump/',import.meta.url));mkdirSync(output,{recursive:true});
const run=await launchQaBrowser(process.env.CHROMIUM_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe');
try{
 const context=await run.browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4197/',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__shellJump?.scene.isActive('MainMenu'));
 const client=await context.newCDPSession(page);
 const tap=async(x,y,hold=false)=>{const p=await page.evaluate(({x,y})=>{const g=window.__shellJump,s=g.scene.getScene('Game'),cam=s.cameras.main,r=g.canvas.getBoundingClientRect();return{x:r.left+(x+20-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(y+142-cam.worldView.y)*cam.zoom/g.scale.displayScale.y};},{x,y});if(hold){await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});await page.waitForFunction(()=>window.__shellJump.scene.getScene('Game').world.ended==='win',null,{timeout:3000});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}else await page.touchscreen.tap(p.x,p.y);};
 for(const level of [1,6,11,15]){
  await page.evaluate(level=>{const g=window.__shellJump;g.registry.set('pilotTaught',true);g.registry.set('level',level);g.scene.getScenes(true)[0].scene.start('Game');},level);await page.waitForFunction(()=>window.__shellJump.scene.isActive('Game'));
  const deadline=Date.now()+20000;let captured=false,maxShells=0;
  while(Date.now()<deadline){
   const s=await page.evaluate(()=>JSON.parse(JSON.stringify(window.__shellJump.scene.getScene('Game').world)));maxShells=Math.max(maxShells,s.shells.length);if(s.ended)break;
   if(s.landed===s.platforms.length-1)await tap(132,435,true);
   else{
    const p=s.platforms[s.landed+1],disc=390*390+1800*(p.y-14-s.y),flight=disc>=0?(390+Math.sqrt(disc))/900:-1,landing=s.x+190*flight;
    if(s.onGround||(s.jumps===1&&flight>0&&landing>=p.x+12&&landing<=p.x+p.w-12))await tap(291,435);
   }
   if(!captured&&s.jumps===2&&s.shells.length){await page.screenshot({path:output+'shell-level'+level+'.png'});captured=true;}
   await page.waitForTimeout(20);
  }
  const s=await page.evaluate(()=>window.__shellJump.scene.getScene('Game').world);
  assert.equal(s.ended,'win',JSON.stringify({level,x:s.x,y:s.y,landed:s.landed,errors:s.errors}));assert.ok(maxShells>0);await page.waitForFunction(()=>window.__shellJump.scene.isActive('GameOver'));await page.screenshot({path:output+'win-level'+level+'.png'});console.log('PASS real-touch course',level,'errors',s.errors);
 }
 assert.deepEqual(errors,[]);await context.close();
}finally{await run.close();}
