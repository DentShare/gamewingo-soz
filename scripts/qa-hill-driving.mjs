import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launchQaBrowser} from './qa-runtime.mjs';
const output=fileURLToPath(new URL('../output/playwright/hill-drive/',import.meta.url));mkdirSync(output,{recursive:true});
const run=await launchQaBrowser(process.env.CHROMIUM_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe');
try{
 const context=await run.browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4201/',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__hillDrive?.scene.isActive('MainMenu'));
 await page.evaluate(()=>{const g=window.__hillDrive;g.registry.set('pilotTaught',true);g.registry.set('level',3);g.scene.getScene('MainMenu').scene.start('Game');});
 await page.waitForFunction(()=>window.__hillDrive.scene.isActive('Game'));
 const client=await context.newCDPSession(page),p=await page.evaluate(()=>{const g=window.__hillDrive,s=g.scene.getScene('Game'),cam=s.cameras.main,r=g.canvas.getBoundingClientRect();return{x:r.left+(300-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(577-cam.worldView.y)*cam.zoom/g.scale.displayScale.y};});
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});
 await page.evaluate(async()=>{window.__hillGround=(await import('/src/core/world.ts')).ground;});
 await page.waitForFunction(()=>{const s=window.__hillDrive.scene.getScene('Game').world;return !s.grounded&&window.__hillGround(s,s.x).y-s.y>3;},null,{timeout:12000});
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await page.waitForTimeout(40);
 const capture=await page.evaluate(()=>{const s=window.__hillDrive.scene.getScene('Game').world;return {x:s.x,gap:window.__hillGround(s,s.x).y-s.y,grounded:s.grounded};});assert.equal(capture.grounded,false);assert.ok(capture.gap>3);console.log('Airborne capture',capture);
 await page.screenshot({path:output+'jump-level3-verified.png'});
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});
 await page.waitForFunction(()=>window.__hillDrive.scene.isActive('GameOver'),null,{timeout:12000});
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const s=await page.evaluate(()=>window.__hillDrive.scene.getScene('Game').world);assert.equal(s.ended,'win');assert.ok(s.jumps>0&&s.landings>0);assert.equal(s.errors,0);assert.ok(s.taken.length>0);
 await page.screenshot({path:output+'win-real-touch.png'});assert.deepEqual(errors,[]);console.log('PASS: real-touch level 3 jump >3px, landing, fuel and victory', {jumps:s.jumps,landings:s.landings});await context.close();
}finally{await run.close();}
