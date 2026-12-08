import {writeFileSync} from 'node:fs';
import {launchQaBrowser,startQaGame,stopQaGame} from './qa-runtime.mjs';
const onlyHomes=process.argv.includes('--homes-only'),onlyBuilder=process.argv.includes('--builder-only'),sceneKey=onlyHomes?'__animal-homes':'__shadow-match',server=startQaGame(process.cwd(),onlyHomes?'animal-homes':'shadow-match',8898),qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
try{const page=await qa.browser.newPage();for(let i=0;i<50;i++){try{await page.goto('http://127.0.0.1:8898/');break}catch{await new Promise(r=>setTimeout(r,100))}}await page.waitForFunction(key=>window[key]?.scene.isActive('Menu')&&window[key].scene.getScene('Menu').children.list.length>0,sceneKey);
 for(const [slug,mode] of [['shadow-match','shadow'],['animal-homes','homes'],['shape-builder','builder']].filter(([slug])=>(!onlyHomes||slug==='animal-homes')&&(!onlyBuilder||slug==='shape-builder'))){
  const data=await page.evaluate(async({path,mode,sceneKey})=>{
   const {ensureArt,shapeArt,PALETTE}=await import(path+'/art.ts'),{levelAt}=await import(path+'/core.ts'),s=window[sceneKey].scene.getScene('Menu'),c=document.createElement('canvas');c.width=480;c.height=360;const ctx=c.getContext('2d'),bg=ctx.createLinearGradient(0,0,480,360);bg.addColorStop(0,'#fff3d8');bg.addColorStop(1,'#dcf2ec');ctx.fillStyle=bg;ctx.fillRect(0,0,480,360);
   ctx.fillStyle='#ffffff66';for(const [x,y,r] of [[40,35,80],[450,300,100],[370,30,35]]){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
   const image=(kind,x,y,size,shadow=false)=>{ctx.drawImage(s.textures.get(ensureArt(s,kind,shadow)).getSourceImage(),x-size/2,y-size/2,size,size)};
   const card=(x,y,w,h)=>{ctx.shadowColor='#32695b22';ctx.shadowBlur=18;ctx.shadowOffsetY=8;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,24);ctx.fill();ctx.shadowColor='transparent';ctx.shadowOffsetY=0};
   if(mode==='shadow'){card(347,180,200,240);image('rabbit',150,185,250);image('rabbit',347,180,170,true)}
   else if(mode==='homes'){card(330,184,235,245);image('nest',330,210,205);image('bird',128,170,235)}
   else{card(240,180,270,286);const g=s.make.graphics({},false);g.scaleCanvas(3,3);g.translateCanvas(-100,-200);for(const p of levelAt('builder',31).parts){g.save().translateCanvas(p.x,p.y);shapeArt(g,p.kind,p.size,PALETTE[p.colour]);g.restore()}const key='cover-model';g.generateTexture(key,600,720);g.destroy();ctx.drawImage(s.textures.get(key).getSourceImage(),145,68,190,228);
    ctx.fillStyle='#f76624';ctx.beginPath();ctx.roundRect(30,238,73,73,12);ctx.fill();ctx.fillStyle='#4e9b90';ctx.beginPath();ctx.moveTo(379,111);ctx.lineTo(428,30);ctx.lineTo(473,111);ctx.fill();
   }
   return c.toDataURL('image/webp',.94).split(',')[1];
  },{path:'/@fs/'+process.cwd().replaceAll('\\','/')+'/packages/kids-discovery/src',mode,sceneKey});
  writeFileSync('hub/covers/'+slug+'.webp',Buffer.from(data,'base64'));console.log('Prepared',slug,'480×360');
 }await page.close();}finally{await qa.close();await stopQaGame(server)}
