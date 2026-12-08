import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {launchQaBrowser,startQaGame,stopQaGame} from './qa-runtime.mjs';
const server=startQaGame(process.cwd(),'token-football',8777),run=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
const out=resolve('output/playwright/token-football');mkdirSync(out,{recursive:true});
try{
 const context=await run.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(let i=0;i<50;i++){try{await page.goto('http://127.0.0.1:8777/');break}catch{await new Promise(r=>setTimeout(r,200))}}
 await page.waitForFunction(()=>window.__tokenFootball?.scene.isActive('MainMenu'));
 const click=async(label)=>{const p=await page.evaluate(label=>{const g=window.__tokenFootball,s=g.scene.getScenes(true)[0];function find(list){for(const o of list){if(o.list?.some(c=>c.text===label)){const m=o.getWorldTransformMatrix(),r=g.canvas.getBoundingClientRect(),cam=s.cameras.main;return{x:r.left+(m.tx-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(m.ty-cam.worldView.y)*cam.zoom/g.scale.displayScale.y}}if(o.list){const p=find(o.list);if(p)return p}}}return find(s.children.list)},label);assert.ok(p,label);await page.touchscreen.tap(p.x,p.y)};
 await page.screenshot({path:out+'/local-menu.png'});
 await click('Вдвоём на одном телефоне');await page.waitForFunction(()=>window.__tokenFootball.scene.isActive('Game'));
 assert.equal(await page.evaluate(()=>window.__tokenFootball.scene.getScene('Game').world.local),true);
 assert.equal(await page.evaluate(()=>window.__tokenFootball.scene.getScene('Game').world.durationLimitMs),300000);
 await page.screenshot({path:out+'/local-start.png'});
 const client=await context.newCDPSession(page);
 const touch=async(type,x,y)=>{const p=x===undefined?null:await page.evaluate(({x,y})=>{const g=window.__tokenFootball,s=g.scene.getScene('Game'),r=g.canvas.getBoundingClientRect(),cam=s.cameras.main;return{x:r.left+(x+20-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(y+142-cam.worldView.y)*cam.zoom/g.scale.displayScale.y}},{x,y});await client.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{...p,id:1}]:[]})};
 await touch('touchStart',112,305);await touch('touchMove',112,335);await touch('touchEnd');
 await page.waitForFunction(()=>{const w=window.__tokenFootball.scene.getScene('Game').world;return w.phase==='player'&&w.turn===1},{},{timeout:10000});
 assert.equal(await page.evaluate(()=>window.__tokenFootball.scene.getScene('Game').world.botShots),0);
 await page.screenshot({path:out+'/local-player2.png'});
 const b=await page.evaluate(()=>window.__tokenFootball.scene.getScene('Game').world.bodies[4]);
 await touch('touchStart',b.x,b.y);await touch('touchMove',b.x,b.y-25);await touch('touchEnd');
 assert.equal(await page.evaluate(()=>window.__tokenFootball.scene.getScene('Game').world.lastTeam),1);
 await page.keyboard.press('Escape');const elapsed=await page.evaluate(()=>window.__tokenFootball.scene.getScene('Game').world.elapsedMs);await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>window.__tokenFootball.scene.getScene('Game').world.elapsedMs),elapsed);await click('Продолжить');
 // Explicit fixtures isolate goal handoff and result persistence; shots above use real touch.
 await page.evaluate(()=>{const w=window.__tokenFootball.scene.getScene('Game').world;w.phase='goal';w.goals=1;w.against=0;w.goalTeam=0;w.shotTime=1;w.aim=null});
 await page.waitForFunction(()=>{const w=window.__tokenFootball.scene.getScene('Game').world;return w.phase==='player'&&w.turn===1&&w.kickoff});
 await page.evaluate(()=>{const w=window.__tokenFootball.scene.getScene('Game').world;w.phase='goal';w.against=3;w.goalTeam=1;w.shotTime=1});
 await page.waitForFunction(()=>window.__tokenFootball.scene.isActive('GameOver'));
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('wingo:football:local-coins:v1'))),[10,20]);
 await page.screenshot({path:out+'/local-result.png'});
 await page.evaluate(()=>{const s=window.__tokenFootball.scene.getScene('GameOver');s.scene.restart(s.sys.settings.data)});
 await page.waitForTimeout(200);assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('wingo:football:local-coins:v1'))),[10,20]);
 await click('К уровням');await page.waitForFunction(()=>window.__tokenFootball.scene.isActive('MainMenu'));await click('Играть');await page.waitForFunction(()=>window.__tokenFootball.scene.isActive('Game'));
 assert.equal(await page.evaluate(()=>window.__tokenFootball.scene.getScene('Game').world.local),false);
 await page.reload();await page.waitForFunction(()=>window.__tokenFootball.scene.isActive('MainMenu'));
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('wingo:football:local-coins:v1'))),[10,20]);
 await page.goto('http://127.0.0.1:8777/?lang=uz');await page.waitForFunction(()=>window.__tokenFootball?.scene.isActive('MainMenu'));await click('Bir telefonda ikki kishi');await page.screenshot({path:out+'/local-uz.png'});
 assert.deepEqual(errors,[]);console.log('PASS: local menu, two human touch turns, no AI, pause, goal handoff, both-player coins once, reload persistence, return to solo, UZ, no page errors');
 await context.close();
}finally{await run.close();await stopQaGame(server)}
