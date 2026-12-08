import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {launchQaBrowser,startQaGame,stopQaGame} from './qa-runtime.mjs';
const server=startQaGame(process.cwd(),'animal-homes',8868),qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe'),out='output/playwright/animal-homes-art',modulePath='/@fs/'+process.cwd().replaceAll('\\','/')+'/packages/kids-discovery/src';mkdirSync(out,{recursive:true});
try{
 const context=await qa.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 for(let t=0;t<50;t++){try{await page.goto('http://127.0.0.1:8868/?lang=ru');break}catch{await new Promise(r=>setTimeout(r,100))}}
 await page.waitForFunction(()=>window['__animal-homes']?.textures.exists('discovery-burrow')&&window['__animal-homes'].scene.getScene('Menu').children.list.length>0);
 const pixels=await page.evaluate(()=>{
  const g=window['__animal-homes'];return ['kennel','nest','hive','aquarium','pond','burrow'].map(kind=>{const im=g.textures.get('discovery-'+kind).getSourceImage();if(im instanceof HTMLCanvasElement)throw Error('procedural fallback '+kind);const c=document.createElement('canvas');c.width=c.height=384;const x=c.getContext('2d');x.drawImage(im,0,0);const p=x.getImageData(0,0,384,384).data;let edge=0,occupied=0,partial=0;for(let y=0;y<384;y++)for(let k=0;k<384;k++){const a=p[(y*384+k)*4+3];if(a>0)occupied++;if(a>0&&a<250)partial++;if((y<8||y>=376||k<8||k>=376)&&a>0)edge++}return{kind,width:im.width,height:im.height,edge,occupied,partial}});
 });
 for(const p of pixels){assert.equal(p.width,384);assert.equal(p.height,384);assert.equal(p.edge,0,p.kind+' transparent padding');assert.ok(p.occupied>20000,p.kind+' recognizable content')}
 const screen=async(x,y)=>page.evaluate(({x,y})=>{const g=window['__animal-homes'],s=g.scene.getScenes(true)[0],c=s.cameras.main,r=g.canvas.getBoundingClientRect();return{x:r.left+(x-c.worldView.x)*c.zoom/g.scale.displayScale.x,y:r.top+(y-c.worldView.y)*c.zoom/g.scale.displayScale.y}},{x,y});
 const client=await context.newCDPSession(page),touch=(type,p)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{...p,id:1}]:[]});
 const pairs=[];
 for(const animal of ['dog','bird','bee','fish','frog','rabbit']){
  const n=await page.evaluate(async({animal,path})=>{const {levelAt}=await import(path+'/core.ts'),g=window['__animal-homes'],n=Array.from({length:60},(_,i)=>i+1).find(n=>levelAt('homes',n).queue[0]===animal);if(!n)throw Error('no task for '+animal);g.registry.set('level',n);g.scene.getScenes(true)[0].scene.start('Play');return n},{animal,path:modulePath});await page.waitForTimeout(100);
  await page.screenshot({path:`${out}/${animal}.png`});
  const q=await page.evaluate(async path=>{const {targetOf}=await import(path+'/core.ts'),s=window['__animal-homes'].scene.getScene('Play');return s.targets.find(q=>q.id===targetOf(s.world))},modulePath);
  const from=await screen(200,562),to=await screen(q.x,q.y);await touch('touchStart',from);await touch('touchMove',{x:from.x,y:from.y-25});await touch('touchMove',to);await touch('touchEnd');await page.waitForTimeout(80);assert.equal(await page.evaluate(()=>window['__animal-homes'].scene.getScene('Play').world.index),1,animal+' real transfer');
  for(let i=0;i<6;i++){const next=await page.evaluate(async path=>{const {targetOf}=await import(path+'/core.ts'),s=window['__animal-homes'].scene.getScene('Play');return s.scene.isActive()?s.targets.find(q=>q.id===targetOf(s.world)):null},modulePath);if(!next)break;const p=await screen(next.x,next.y);await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(50)}
  await page.waitForFunction(()=>window['__animal-homes'].scene.isActive('Result'));pairs.push({animal,home:q.id,level:n});
 }
 await client.detach();await context.close();
 const uz=await qa.browser.newContext({viewport:{width:320,height:740},isMobile:true,hasTouch:true}),uzPage=await uz.newPage();uzPage.on('pageerror',e=>errors.push(e.message));await uzPage.goto('http://127.0.0.1:8868/?lang=uz');await uzPage.waitForFunction(()=>window['__animal-homes']?.textures.exists('discovery-burrow')&&window['__animal-homes'].scene.getScene('Menu').children.list.length>0);await uzPage.evaluate(()=>{const g=window['__animal-homes'];g.registry.set('level',60);g.scene.getScenes(true)[0].scene.start('Play')});await uzPage.waitForTimeout(120);await uzPage.screenshot({path:out+'/uz-level60-320.png'});assert.equal(await uzPage.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await uz.close();
 assert.deepEqual(errors,[]);writeFileSync(out+'/report.json',JSON.stringify({passed:true,pixels,pairs,errors},null,2));console.log('PASS six transparent home textures, six animal/home real-touch rounds, RU/UZ and narrow final board');
}finally{await qa.close();await stopQaGame(server)}
