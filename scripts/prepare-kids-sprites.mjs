import {readFileSync,mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {launchQaBrowser} from './qa-runtime.mjs';
const homes=process.argv.includes('--homes'),base=homes?'output/kids-homes-kling-2026-11-28':'output/kids-art-kling-2026-11-28',cutoutName=homes?'homes-cutout.png':'characters-cutout.png';
const input=resolve(process.argv[2]||base+'/'+cutoutName);
const out=resolve(base+'/sprites'),assets=resolve('packages/kids-discovery/assets/'+(homes?'homes':'characters'));
const qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
try{
 const page=await qa.browser.newPage(),data='data:image/png;base64,'+readFileSync(input).toString('base64');
 const result=await page.evaluate(async({data,homes})=>{
  const im=new Image();im.src=data;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);const p=ctx.getImageData(0,0,c.width,c.height).data,h=Array(256).fill(0);for(let i=3;i<p.length;i+=4)h[p[i]]++;
  const specs=homes?[['kennel',0,0,420,630],['nest',420,0,835,630],['hive',835,0,1254,630],['aquarium',0,630,420,1254],['pond',420,630,835,1254],['burrow',835,630,1254,1254]]:[['dog',0,0,430,630],['rabbit',430,0,832,630],['bird',832,0,1254,630],['fish',0,630,430,1254],['bee',430,630,832,1254],['frog',832,630,1254,1254]],sprites=[];
  for(const [kind,l,t,r,b] of specs){
   const x0=Math.round(l*c.width/1254),y0=Math.round(t*c.height/1254),w=Math.round((r-l)*c.width/1254),h=Math.round((b-t)*c.height/1254),rgba=ctx.getImageData(x0,y0,w,h),seen=new Uint8Array(w*h);let largest=[];
   // Discard nearly invisible extraction residue and disconnected alpha specks.
   // The subjects themselves come from imagegen; this only normalizes the matte for packing.
   for(let start=0;start<w*h;start++){if(seen[start]||rgba.data[start*4+3]<12)continue;const q=[start];seen[start]=1;for(let k=0;k<q.length;k++){const n=q[k],x=n%w,y=Math.floor(n/w);for(const v of [x>0?n-1:-1,x<w-1?n+1:-1,y>0?n-w:-1,y<h-1?n+w:-1])if(v>=0&&!seen[v]&&rgba.data[v*4+3]>=12){seen[v]=1;q.push(v)}}if(q.length>largest.length)largest=q}
   if(largest.length<10000)throw Error(kind+' missing subject');const keep=new Uint8Array(w*h);let minX=w,minY=h,maxX=0,maxY=0;
   for(const n of largest){keep[n]=1;const x=n%w,y=Math.floor(n/w);minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}
   for(let n=0;n<w*h;n++)if(!keep[n])rgba.data[n*4+3]=0;
   const cell=document.createElement('canvas');cell.width=w;cell.height=h;cell.getContext('2d').putImageData(rgba,0,0);
   const packed=document.createElement('canvas');packed.width=packed.height=512;const pc=packed.getContext('2d'),bw=maxX-minX+1,bh=maxY-minY+1,scale=464/Math.max(bw,bh);pc.imageSmoothingQuality='high';pc.drawImage(cell,minX,minY,bw,bh,(512-bw*scale)/2,(512-bh*scale)/2,bw*scale,bh*scale);
   const runtime=document.createElement('canvas');runtime.width=runtime.height=homes?384:512;const rc=runtime.getContext('2d');rc.imageSmoothingQuality='high';rc.drawImage(packed,0,0,runtime.width,runtime.height);
   sprites.push({kind,bounds:{x:minX+x0,y:minY+y0,w:bw,h:bh},pixels:largest.length,runtimeSize:runtime.width,png:packed.toDataURL('image/png').split(',')[1],webp:runtime.toDataURL('image/webp',.85).split(',')[1]});
  }
  return {width:c.width,height:c.height,histogram:h,sprites};
 },{data,homes});
 mkdirSync(out,{recursive:true});mkdirSync(assets,{recursive:true});
 const cutoutPath=resolve(base+'/'+cutoutName);if(input!==cutoutPath)copyFileSync(input,cutoutPath);
 const report={source:input,width:result.width,height:result.height,sprites:[]};
 for(const s of result.sprites){const png=Buffer.from(s.png,'base64'),webp=Buffer.from(s.webp,'base64');writeFileSync(join(out,s.kind+'.png'),png);writeFileSync(join(assets,s.kind+'.webp'),webp);report.sprites.push({kind:s.kind,bounds:s.bounds,pixels:s.pixels,size:512,runtimeSize:s.runtimeSize,pngBytes:png.length,webpBytes:webp.length});}
 writeFileSync(join(out,'manifest.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await page.close();
}finally{await qa.close()}
