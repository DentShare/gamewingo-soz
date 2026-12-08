import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {launchQaBrowser} from './qa-runtime.mjs';
const root='output/food-truck-2026-11-30',out=root+'/characters-v2',runtime='packages/food-truck/assets/burger';
mkdirSync(out,{recursive:true});mkdirSync(runtime,{recursive:true});
const data=path=>'data:image/png;base64,'+readFileSync(path).toString('base64');
const qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
try{
 const page=await qa.browser.newPage();
 const result=await page.evaluate(async({characters,background})=>{
  async function load(src){const im=new Image();im.src=src;await im.decode();return im}
  const im=await load(characters),canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
  const cells=[],rows=[0,427,835,1254];
  for(let row=0;row<3;row++)for(let col=0;col<3;col++){
   const x=Math.round(col*im.width/3),y=Math.round(rows[row]*im.height/1254),w=Math.round((col+1)*im.width/3)-x,h=Math.round(rows[row+1]*im.height/1254)-y;
   const pix=ctx.getImageData(x,y,w,h),seen=new Uint8Array(w*h);let largest=[];
   for(let start=0;start<w*h;start++){
    if(seen[start]||pix.data[start*4+3]<12)continue;const q=[start];seen[start]=1;
    for(let k=0;k<q.length;k++){const n=q[k],xx=n%w,yy=Math.floor(n/w);for(const v of [xx>0?n-1:-1,xx<w-1?n+1:-1,yy>0?n-w:-1,yy<h-1?n+w:-1])if(v>=0&&!seen[v]&&pix.data[v*4+3]>=12){seen[v]=1;q.push(v)}}
    if(q.length>largest.length)largest=q;
   }
   if(largest.length<10000)throw Error('Missing portrait '+row+':'+col);
   const keep=new Uint8Array(w*h);let l=w,t=h,r=0,b=0;
   for(const n of largest){keep[n]=1;const xx=n%w,yy=Math.floor(n/w);l=Math.min(l,xx);t=Math.min(t,yy);r=Math.max(r,xx);b=Math.max(b,yy)}
   for(let n=0;n<w*h;n++)if(!keep[n])pix.data[n*4+3]=0;
   const cell=document.createElement('canvas');cell.width=w;cell.height=h;cell.getContext('2d').putImageData(pix,0,0);
   cells.push({row,col,cell,l,t,r,b,w:r-l+1,h:b-t+1});
  }
  const sprites=[];
  for(const s of cells){
   // One scale per identity; align the top of the head and horizontal centre.
   const family=cells.filter(c=>c.col===s.col),maxH=Math.max(...family.map(c=>c.h)),maxW=Math.max(...family.map(c=>c.w));
   const scale=Math.min(336/maxW,348/maxH),pc=document.createElement('canvas');pc.width=pc.height=384;const p=pc.getContext('2d',{willReadFrequently:true});p.imageSmoothingQuality='high';
   p.drawImage(s.cell,s.l,s.t,s.w,s.h,(384-s.w*scale)/2,16,s.w*scale,s.h*scale);
   const alpha=p.getImageData(0,0,384,384).data;let transparent=0;for(let i=3;i<alpha.length;i+=4)if(alpha[i]===0)transparent++;
   if(transparent<384*384*.2)throw Error('Bad alpha');
   sprites.push({id:['chef','anna','max'][s.col]+'_'+['wait','attentive','happy'][s.row],scale,headTop:16,transparent,png:pc.toDataURL('image/png').split(',')[1],webp:pc.toDataURL('image/webp',.88).split(',')[1]});
  }
  const bg=await load(background);
  function pack(id,l,t,r,b,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(bg,bg.width*l,bg.height*t,bg.width*(r-l),bg.height*(b-t),0,0,w,h);return{id,webp:c.toDataURL('image/webp',.84).split(',')[1]}}
  return{sprites,background:[pack('window',.01,.09,.99,.215,880,240),pack('worktop',.02,.25,.98,.72,660,660)]};
 },{characters:data(root+'/burger-character-cutout-v2.png'),background:data(root+'/burger-background-v2.png')});
 const manifest={status:'prepared_for_layout_review',characters:[],background:[]};
 for(const s of result.sprites){const png=Buffer.from(s.png,'base64'),webp=Buffer.from(s.webp,'base64');writeFileSync(join(out,s.id+'.png'),png);writeFileSync(join(runtime,s.id+'.webp'),webp);manifest.characters.push({id:s.id,width:384,height:384,scale:s.scale,headTop:s.headTop,transparent:s.transparent,webpBytes:webp.length})}
 for(const s of result.background){const webp=Buffer.from(s.webp,'base64');writeFileSync(join(runtime,s.id+'.webp'),webp);manifest.background.push({id:s.id,webpBytes:webp.length})}
 writeFileSync(join(out,'manifest.json'),JSON.stringify(manifest,null,2));console.log(JSON.stringify(manifest));
}finally{await qa.close()}
