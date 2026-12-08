import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {launchQaBrowser,startQaGame,stopQaGame} from './qa-runtime.mjs';
const ids=['shadow-match','animal-homes'],servers=ids.map((id,i)=>startQaGame(process.cwd(),id,8877+i)),qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe'),out='output/playwright/kids-sprites';mkdirSync(out,{recursive:true});
try{
 const context=await qa.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 const report=[];
 for(let i=0;i<ids.length;i++){
  const id=ids[i],key='__'+id;for(let t=0;t<50;t++){try{await page.goto(`http://127.0.0.1:${8877+i}/?lang=ru`);break}catch{await new Promise(r=>setTimeout(r,100))}}
  await page.waitForFunction(key=>window[key]?.scene.isActive('Menu')&&window[key].textures.exists('discovery-dog')&&window[key].scene.getScene('Menu').children.list.length>0,key);
  const result=await page.evaluate(async({key,path})=>{
   const g=window[key],s=g.scene.getScene('Menu'),{ensureArt}=await import(path+'/art.ts'),data=[];
   for(const kind of ['dog','rabbit','bird','fish','bee','frog']){
    const tex=s.textures.get('discovery-'+kind),im=tex.getSourceImage();if(im instanceof HTMLCanvasElement||!['ImageBitmap','HTMLImageElement'].includes(im.constructor.name))throw Error(kind+' was not loaded from the sprite asset: '+im.constructor.name);
    const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');ctx.drawImage(im,0,0,512,512);const rgba=ctx.getImageData(0,0,512,512).data;
    const shadow=s.textures.get(ensureArt(s,kind,true)).getSourceImage(),sc=document.createElement('canvas');sc.width=sc.height=512;const st=sc.getContext('2d');st.drawImage(shadow,0,0);const sr=st.getImageData(0,0,512,512).data;
    let occupied=0,different=0,edge=0;for(let y=0;y<512;y++)for(let x=0;x<512;x++){const n=(y*512+x)*4;if(rgba[n+3]>0)occupied++;if(Math.abs(rgba[n+3]-sr[n+3])>1)different++;if((x<12||x>=500||y<12||y>=500)&&rgba[n+3]>0)edge++}
    data.push({kind,width:im.width,height:im.height,occupied,different,edge});
   }
   return data;
  },{key,path:'/@fs/'+process.cwd().replaceAll('\\','/')+'/packages/kids-discovery/src'});
  for(const r of result){assert.equal(r.width,512);assert.equal(r.height,512);assert.ok(r.occupied>20000);assert.equal(r.different,0,'shadow alpha mismatch '+r.kind);assert.equal(r.edge,0,'sprite clipped '+r.kind)}report.push({id,sprites:result});
  // Show an actual animal-based task rather than a procedural object.
  await page.evaluate(async({key,path})=>{const g=window[key],mode=key.includes('shadow')?'shadow':'homes',{levelAt}=await import(path+'/core.ts');const n=Array.from({length:60},(_,i)=>i+1).find(n=>levelAt(mode,n).queue[0]==='rabbit')||2;g.registry.set('level',n);g.scene.getScenes(true)[0].scene.start('Play')},{key,path:'/@fs/'+process.cwd().replaceAll('\\','/')+'/packages/kids-discovery/src'});
  await page.waitForTimeout(200);await page.screenshot({path:`${out}/${id}-rabbit.png`});console.log('PASS',id,'six loaded sprites, clean alpha, exact matching shadow alpha');
 }
 assert.deepEqual(errors,[]);writeFileSync(out+'/report.json',JSON.stringify({passed:true,report,errors},null,2));await context.close();
}finally{await qa.close();await Promise.all(servers.map(stopQaGame))}
