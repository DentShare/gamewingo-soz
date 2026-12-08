import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {startQaGame,stopQaGame,launchQaBrowser} from './qa-runtime.mjs';
const server=startQaGame(resolve('.'),'meteor-cannon',8776),qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
try{
 const context=await qa.browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.audioStarts=0;const old=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.audioStarts++;return old.apply(this,args)}});
 for(let i=0;i<50;i++){try{await page.goto('http://127.0.0.1:8776/?previewLevel=1');break}catch{await new Promise(r=>setTimeout(r,200))}}
 await page.waitForFunction(()=>window.__meteorCannon?.scene.isActive('Game'));
 const toggle=async()=>{const p=await page.evaluate(()=>{const g=window.__meteorCannon,s=g.scene.getScene('Game'),o=s.soundControl.root,m=o.getWorldTransformMatrix(),r=g.canvas.getBoundingClientRect(),cam=s.cameras.main;return{x:r.left+(m.tx-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(m.ty-cam.worldView.y)*cam.zoom/g.scale.displayScale.y}});await page.touchscreen.tap(p.x,p.y)};
 await toggle();assert.equal(await page.evaluate(()=>localStorage.getItem('wingo:sound')),'off');
 await page.evaluate(async()=>{window.ui=await import('/@fs/C:/Users/User/.codex/worktrees/tanks-release/GameWingo/packages/game-ui/dist/index.js');window.fx=await import('/src/core/feedback.ts')});
 let before=await page.evaluate(()=>window.audioStarts);
 await page.evaluate(()=>{const s=window.__meteorCannon.scene.getScene('Game');s.world.hits++;window.fx.feedback(s.world)});
 assert.equal(await page.evaluate(()=>window.audioStarts),before);
 await toggle();await page.waitForFunction(()=>window.ui.audioDiagnostics().loaded===8);
 before=await page.evaluate(()=>window.audioStarts);
 await page.evaluate(()=>{const s=window.__meteorCannon.scene.getScene('Game');s.world.hits++;s.world.clockMs+=100;window.fx.feedback(s.world)});
 assert.ok(await page.evaluate(()=>window.audioStarts)>before);
 for(const kind of ['damage','rapid','double','shield','slow']){
  await page.evaluate(kind=>{const s=window.__meteorCannon.scene.getScene('Game'),w=s.world;w.rapid=w.double=w.slow=w.shield=w.damageFx=w.powerFx=0;w.invincible=0;if(kind==='damage')w.damageFx=.65;else{w[kind]=kind==='shield'?1:5;w.powerFx=.8;w.powerKind=['rapid','double','shield','slow'].indexOf(kind)}s.paint()},kind);
  await page.screenshot({path:resolve('output/playwright/meteor-cannon/'+kind+'.png')});
 }
 await page.reload();await page.waitForFunction(()=>window.__meteorCannon?.scene.isActive('Game'));assert.equal(await page.evaluate(()=>localStorage.getItem('wingo:sound')),'on');
 assert.deepEqual(errors,[]);console.log('PASS: visible sound toggle, mute suppression, audible impact sources, persistence, five effect screenshots, no page errors');
 await context.close();
}finally{await qa.close();await stopQaGame(server)}
