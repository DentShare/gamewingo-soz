import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {launchQaBrowser} from './qa-runtime.mjs';

// Crop/pack the imagegen alpha masters; never colour-key the original Kling art.
const root='output/food-truck-2026-11-30';
const batch=JSON.parse(readFileSync(join(root,'next-batch.json'),'utf8'));
const burger=JSON.parse(readFileSync('output/food-truck-burger-2026-11-29/request.json','utf8'));
const sheets=[
 {id:'burger',path:'output/food-truck-burger-2026-11-29/burger-cutout.png',ids:burger.assetOrder,cols:3,rows:[0,315,625,915,1254]},
 {id:'pizza',path:root+'/pizza-cutout.png',ids:batch.sheets[0].assetOrder,cols:2,rows:[0,330,590,895,1254]},
 {id:'plov',path:root+'/plov-cutout.png',ids:['plov_rice','plov_meat','chickpeas','onion','basil','salad_bowl','tea_ready','lemon'],cols:2,rows:[0,340,610,940,1254]},
 {id:'lagman',path:root+'/lagman-cutout.png',ids:batch.sheets[2].assetOrder,cols:2,rows:[0,420,810,1254]},
 {id:'finished',path:root+'/finished-dishes-cutout.png',ids:['pizza_cheese','pizza_mushroom','pizza_chicken','pizza_vegetable','lagman_classic','lagman_herbs'],cols:2,rows:[0,400,780,1254]},
];
const out=resolve(root+'/sprites'),assets=resolve('packages/food-truck/assets/food');
mkdirSync(out,{recursive:true});mkdirSync(assets,{recursive:true});
const qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
const report={status:'prepared_for_assembly_review',missing:['herbs','uzbek_plate'],sprites:[]};
try{
 const page=await qa.browser.newPage();
 for(const sheet of sheets){
  const data='data:image/png;base64,'+readFileSync(sheet.path).toString('base64');
  const sprites=await page.evaluate(async({data,sheet})=>{
   const im=new Image();im.src=data;await im.decode();
   const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
   const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
   const results=[];
   for(let i=0;i<sheet.ids.length;i++){
    const col=i%sheet.cols,row=Math.floor(i/sheet.cols),x=Math.round(col*im.width/sheet.cols),right=Math.round((col+1)*im.width/sheet.cols);
    const y=Math.round(sheet.rows[row]*im.height/1254),bottom=Math.round(sheet.rows[row+1]*im.height/1254),w=right-x,h=bottom-y;
    const rgba=ctx.getImageData(x,y,w,h),seen=new Uint8Array(w*h),groups=[];
    let largest=0;
    for(let start=0;start<w*h;start++){
     if(seen[start]||rgba.data[start*4+3]<12)continue;
     const q=[start];seen[start]=1;
     for(let k=0;k<q.length;k++){
      const n=q[k],cx=n%w,cy=Math.floor(n/w);
      for(const v of [cx>0?n-1:-1,cx<w-1?n+1:-1,cy>0?n-w:-1,cy<h-1?n+w:-1])
       if(v>=0&&!seen[v]&&rgba.data[v*4+3]>=12){seen[v]=1;q.push(v)}
     }
     largest=Math.max(largest,q.length);groups.push(q);
    }
    if(largest<1000)throw Error('Missing subject '+sheet.ids[i]);
    const keep=new Uint8Array(w*h);let l=w,t=h,r=0,b=0,pixels=0;
    // Retain substantial disconnected food pieces, not only the biggest mushroom.
    for(const group of groups)if(group.length>=Math.max(60,largest*.003))for(const n of group){
     keep[n]=1;pixels++;const cx=n%w,cy=Math.floor(n/w);l=Math.min(l,cx);t=Math.min(t,cy);r=Math.max(r,cx);b=Math.max(b,cy);
    }
    for(let n=0;n<w*h;n++)if(!keep[n])rgba.data[n*4+3]=0;
    const cell=document.createElement('canvas');cell.width=w;cell.height=h;cell.getContext('2d').putImageData(rgba,0,0);
    const packed=document.createElement('canvas');packed.width=packed.height=512;
    const pc=packed.getContext('2d'),bw=r-l+1,bh=b-t+1,scale=464/Math.max(bw,bh);
    pc.imageSmoothingQuality='high';pc.drawImage(cell,l,t,bw,bh,(512-bw*scale)/2,(512-bh*scale)/2,bw*scale,bh*scale);
    const alpha=pc.getImageData(0,0,512,512).data;
    let opaque=0,transparent=0;for(let k=3;k<alpha.length;k+=4){if(alpha[k]===0)transparent++;if(alpha[k]>240)opaque++}
    if(transparent<512*512*.15||opaque<1000)throw Error('Invalid alpha '+sheet.ids[i]);
    results.push({id:sheet.ids[i],bounds:{x:x+l,y:y+t,width:bw,height:bh},pixels,opaque,transparent,png:packed.toDataURL('image/png').split(',')[1],webp:packed.toDataURL('image/webp',.88).split(',')[1]});
   }
   return results;
  },{data,sheet});
  for(const s of sprites){
   const png=Buffer.from(s.png,'base64'),webp=Buffer.from(s.webp,'base64');
   writeFileSync(join(out,s.id+'.png'),png);writeFileSync(join(assets,s.id+'.webp'),webp);
   const {png:ignoredPng,webp:ignoredWebp,...meta}=s;
   report.sprites.push({...meta,sheet:sheet.id,size:512,pngBytes:png.length,webpBytes:webp.length});
  }
 }
 writeFileSync(join(out,'manifest.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({count:report.sprites.length,webpBytes:report.sprites.reduce((a,s)=>a+s.webpBytes,0),missing:report.missing}));
}finally{await qa.close()}
