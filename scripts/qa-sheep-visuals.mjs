import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {startQaGame,stopQaGame,launchQaBrowser} from './qa-runtime.mjs';
const server=startQaGame(process.cwd(),'sheep-lanes',8779),out='output/playwright/sheep-visuals';mkdirSync(out,{recursive:true});
const qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
try{
 const context=await qa.browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(let i=0;i<50;i++){try{await page.goto('http://127.0.0.1:8779/');break}catch{await new Promise(r=>setTimeout(r,200))}}
 await page.waitForFunction(()=>window.__sheepLanes?.scene.isActive('MainMenu'));
 // Visual fixture, not a fake gameplay result: all roles and both team colors.
 await page.evaluate(()=>{
  const g=window.__sheepLanes;g.registry.set('pilotTaught',true);g.registry.set('level',8);g.scene.getScenes(true)[0].scene.start('Game');
 });
 await page.waitForFunction(()=>window.__sheepLanes.scene.isActive('Game'));
 await page.evaluate(()=>{
  const w=window.__sheepLanes.scene.getScene('Game').world;
  w.paused=true;w.clockMs=2300;w.coins=8;w.nextLane=2;w.enemyTimer=1.6;
  w.sheep=Array.from({length:6},(_,i)=>({id:i,x:i%2?228:140,lane:Math.floor(i/2),team:i%2,weight:Math.floor(i/2)+1,vx:i%2?-58:58,age:1,contact:false}));
 });
 await page.waitForTimeout(250);await page.screenshot({path:out+'/roles.png'});
 const before=await page.evaluate(()=>JSON.stringify(window.__sheepLanes.scene.getScene('Game').world));
 await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>JSON.stringify(window.__sheepLanes.scene.getScene('Game').world)),before);
 await page.evaluate(()=>{const w=window.__sheepLanes.scene.getScene('Game').world;for(const q of w.sheep){q.x=q.team?208:170;q.contact=true}w.clockMs=2450});
 await page.waitForTimeout(100);await page.screenshot({path:out+'/contact.png'});
 for(const width of [320,390]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)}
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(100);await page.screenshot({path:out+'/reduced.png'});
 await page.goto('http://127.0.0.1:8779/?lang=uz');await page.waitForFunction(()=>window.__sheepLanes?.scene.isActive('MainMenu'));
 await page.screenshot({path:out+'/menu-uz.png'});
 assert.deepEqual(errors,[]);console.log('PASS: six role/team silhouettes, contacts, frozen active time, reduced-motion, 320/390, UZ, no page errors');
 await context.close();
}finally{await qa.close();await stopQaGame(server)}
