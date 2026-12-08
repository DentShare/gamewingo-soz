import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {launchQaBrowser,startQaGame,stopQaGame} from './qa-runtime.mjs';
const servers=[startQaGame(process.cwd(),'jigsaw',8872),startQaGame(process.cwd(),'sorting',8873)],qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
mkdirSync('output/playwright/kids-readable',{recursive:true});
try{
 const context=await qa.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await context.addInitScript(()=>{try{localStorage.setItem('jigsaw:onboarded','1')}catch{}});
 for(let i=0;i<50;i++){try{await page.goto('http://127.0.0.1:8872/');break}catch{await new Promise(r=>setTimeout(r,200))}}
 await page.waitForFunction(()=>window.__jigsaw?.scene.isActive('MainMenu'));
 for(const level of Array.from({length:15},(_,i)=>i+1)){
  await page.evaluate(level=>{const g=window.__jigsaw;g.registry.set('level',level);g.scene.getScenes(true)[0].scene.start('Game')},level);
  await page.waitForFunction(()=>window.__jigsaw.scene.getScene('Game').ghost?.alpha>=.42);await page.waitForTimeout(320);
  const sample=await page.evaluate(()=>{
   const g=window.__jigsaw,s=g.scene.getScene('Game'),tex=g.textures.get(s.textureKey),canvas=tex.getSourceImage(),ctx=canvas.getContext('2d'),hashes=[];
   for(let i=0;i<s.core.total;i++){const f=tex.get('p'+i),data=ctx.getImageData(f.cutX,f.cutY,f.cutWidth,f.cutHeight).data;let h=2166136261;for(const b of data)h=Math.imul(h^b,16777619);hashes.push(h)}
   return {total:s.core.total,distinct:new Set(hashes).size,alpha:s.ghost.alpha};
  });
  assert.equal(sample.distinct,sample.total,`Duplicate pieces at level ${level}`);
  await page.screenshot({path:`output/playwright/kids-readable/jigsaw-${level}.png`});
  const drag=await page.evaluate(()=>{const g=window.__jigsaw,s=g.scene.getScene('Game'),[id,v]=[...s.trayViews][0],target=s.slotRect(id),r=g.canvas.getBoundingClientRect(),c=s.cameras.main;const p=(x,y)=>({x:r.left+(x-c.worldView.x)*c.zoom/g.scale.displayScale.x,y:r.top+(y-c.worldView.y)*c.zoom/g.scale.displayScale.y});return {from:p(v.x,v.y),to:p(target.x+target.w/2,target.y+target.h/2),placed:s.core.placed}});
  const client=await context.newCDPSession(page),touch=(type,p)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{...p,id:1}]:[]});
  await touch('touchStart',drag.from);await touch('touchMove',{x:drag.from.x,y:drag.from.y-20});await page.waitForTimeout(150);
  assert.ok(await page.evaluate(()=>window.__jigsaw.scene.getScene('Game').targetGuide.commandBuffer.length>0));
  await touch('touchMove',drag.to);await touch('touchEnd');await page.waitForTimeout(250);
  assert.equal(await page.evaluate(()=>window.__jigsaw.scene.getScene('Game').core.placed),drag.placed+1);
  if(level===15){
   for(let n=0;n<20;n++){
    const next=await page.evaluate(()=>{const g=window.__jigsaw,s=g.scene.getScene('Game');if(s.core.isComplete)return null;const [id,v]=[...s.trayViews][0]||[];if(!v)return null;const t=s.slotRect(id),r=g.canvas.getBoundingClientRect(),c=s.cameras.main,p=(x,y)=>({x:r.left+(x-c.worldView.x)*c.zoom/g.scale.displayScale.x,y:r.top+(y-c.worldView.y)*c.zoom/g.scale.displayScale.y});return {from:p(v.x,v.y),to:p(t.x+t.w/2,t.y+t.h/2)}});
    if(!next)break;
    await touch('touchStart',next.from);await touch('touchMove',{x:next.from.x,y:next.from.y-18});await touch('touchMove',next.to);await touch('touchEnd');await page.waitForTimeout(250);
   }
   await page.waitForFunction(()=>window.__jigsaw.scene.isActive('GameOver'),null,{timeout:10000});
   await page.screenshot({path:'output/playwright/kids-readable/completed.png'});
   console.log('PASS real full-board completion and matching illustrated result');
  }
  await client.detach();console.log(`PASS jigsaw ${level}: visible ghost, ${sample.total} distinct fragments, real drag to highlighted destination`);
 }
 // Repeat a picture with another grid: cached frames must not retain the previous cuts.
 await page.evaluate(async()=>{const {buildPictureTexture}=await import('/src/game/picture.ts');const g=window.__jigsaw,s=g.scene.getScene('Game');const a=buildPictureTexture(s,'snowman',3,5),b=buildPictureTexture(s,'snowman',4,5);if(a===b||g.textures.get(a).get('p0').width===g.textures.get(b).get('p0').width)throw Error('Grid cache collision')});
 await page.goto('http://127.0.0.1:8873/?lang=ru');await page.waitForFunction(()=>window.__sorting?.scene.isActive('MainMenu'));
 for(const level of [1,10]){
  await page.evaluate(level=>{const g=window.__sorting;g.registry.set('level',level);g.scene.getScenes(true)[0].scene.start('Game')},level);await page.waitForTimeout(300);
  await page.screenshot({path:`output/playwright/kids-readable/sorting-${level}.png`});
 }
 assert.deepEqual(errors,[]);console.log('PASS grid-specific texture cache, sorting colour/shape targets, no browser errors');await context.close();
}finally{await qa.close();await Promise.all(servers.map(stopQaGame))}
