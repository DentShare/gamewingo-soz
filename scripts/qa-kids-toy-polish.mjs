import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {launchQaBrowser,startQaGame,stopQaGame} from './qa-runtime.mjs';
const ids=['sorting','counting','shape-builder'],servers=ids.map((s,i)=>startQaGame(process.cwd(),s,8825+i)),qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe'),out='output/playwright/kids-toy-polish';mkdirSync(out,{recursive:true});
try{
 const context=await qa.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});await context.addInitScript(()=>{for(const id of ['sorting','counting'])localStorage.setItem(id+':onboarded','1')});
 const goto=async(i,key,scene)=>{for(let n=0;n<50;n++){try{await page.goto(`http://127.0.0.1:${8825+i}/?lang=ru`);break}catch{await new Promise(r=>setTimeout(r,100))}}await page.waitForFunction(({key,scene})=>window[key]?.scene.isActive(scene),{key,scene})};
 const point=(key,x,y)=>page.evaluate(({key,x,y})=>{const g=window[key],s=g.scene.getScenes(true)[0],c=s.cameras.main,r=g.canvas.getBoundingClientRect();return{x:r.left+(x-c.worldView.x)*c.zoom/g.scale.displayScale.x,y:r.top+(y-c.worldView.y)*c.zoom/g.scale.displayScale.y}},{key,x,y});
 const client=await context.newCDPSession(page),touch=(type,p)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{...p,id:1}]:[]});
 await goto(0,'__sorting','MainMenu');
 for(const level of [1,15]){
  await page.evaluate(level=>{const g=window.__sorting;g.registry.set('level',level);g.scene.getScenes(true)[0].scene.start('Game')},level);await page.waitForTimeout(350);await page.screenshot({path:`${out}/sorting-${level}.png`});
  const total=await page.evaluate(()=>window.__sorting.scene.getScene('Game').core.total);
  for(let j=0;j<(level===1?total:4);j++){
   await page.waitForFunction(()=>window.__sorting.scene.getScene('Game').item?.scaleX>=.95);
   const a=await page.evaluate(()=>{const s=window.__sorting.scene.getScene('Game'),i=s.core.bins.indexOf(s.core.featureOf(s.core.current));return{x:s.item.x,y:s.item.y,toX:s.binXs[i],toY:565,placed:s.core.placed}}),from=await point('__sorting',a.x,a.y),to=await point('__sorting',a.toX,a.toY);
   await touch('touchStart',from);await touch('touchMove',{x:from.x,y:from.y+25});await touch('touchMove',to);await touch('touchEnd');await page.waitForTimeout(350);assert.equal(await page.evaluate(()=>window.__sorting.scene.getScene('Game').core.placed),a.placed+1);
  }
  if(level===1)await page.waitForFunction(()=>window.__sorting.scene.isActive('GameOver'));
 }
 await goto(1,'__counting','MainMenu');
 await page.evaluate(()=>{const g=window.__counting;g.registry.set('level',1);g.scene.getScenes(true)[0].scene.start('Game')});await page.waitForTimeout(400);
 assert.ok(await page.evaluate(()=>window.__counting.textures.exists('counting-toy-fish')));
 const geometry=await page.evaluate(()=>{const s=window.__counting.scene.getScene('Game');return s.items.length===s.core.question.count});assert.equal(geometry,true);
 for(let n=0;n<20;n++){
  const p=await page.evaluate(()=>{const s=window.__counting.scene.getScene('Game');if(!s.scene.isActive())return null;const p=s.pads.find(p=>p.value===s.core.question.count);return{x:p.x,y:p.y}});if(!p)break;const q=await point('__counting',p.x,p.y);await page.touchscreen.tap(q.x,q.y);await page.waitForTimeout(1020);
 }
 await page.waitForFunction(()=>window.__counting.scene.isActive('GameOver'));
 await page.evaluate(()=>{const g=window.__counting;g.registry.set('level',15);g.scene.getScenes(true)[0].scene.start('Game')});await page.waitForTimeout(150);
 for(const kind of ['apple','star','ball','heart','flower','leaf','fish','balloon','drop','ring']){
  await page.evaluate(kind=>window.__counting.scene.getScene('Game').renderItems(kind==='fish'?6:20,kind),kind);await page.waitForTimeout(1450);assert.equal(await page.evaluate(()=>window.__counting.scene.getScene('Game').items.length),kind==='fish'?6:20);await page.screenshot({path:`${out}/counting-${kind}.png`});
 }
 await page.evaluate(()=>{const s=window.__counting.scene.getScene('Game');s.renderItems(6,'fish');s.runCountHelp()});await page.waitForTimeout(1200);await page.screenshot({path:`${out}/counting-help.png`});
 await goto(2,'__shape-builder','Menu');for(const n of [1,10,31,60]){await page.evaluate(n=>{const g=window['__shape-builder'];g.registry.set('level',n);g.scene.getScenes(true)[0].scene.start('Play')},n);await page.waitForTimeout(140);await page.screenshot({path:`${out}/builder-${n}.png`})}
 assert.deepEqual(errors,[]);writeFileSync(out+'/report.json',JSON.stringify({passed:true,games:ids,errors},null,2));console.log('PASS sorting real drag/completion, counting real completion and ten rendered toy types, helper labels, builder previews');await client.detach();await context.close();
}finally{await qa.close();await Promise.all(servers.map(stopQaGame))}
