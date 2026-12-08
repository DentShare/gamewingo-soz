import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';

// Consume successful original works; never submits or retries generation.
const slugs=process.argv.length>2?process.argv.slice(2):['color-sort','block-drop','tap-hoops','sheep-lanes'];
const assetRoot=resolve('output/wingo-kling-covers');mkdirSync(assetRoot,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage();
 for(const slug of slugs){
  const resultBytes=readFileSync(resolve(`output/wingo-kling-${slug}-result.json`));
  const response=JSON.parse(resultBytes.toString(resultBytes[0]===255&&resultBytes[1]===254?'utf16le':'utf8').replace(/^\uFEFF/,''));
  const generation=response.body.generations?.[0];
  const result=generation?.result;
  const works=result?.works??result?.body?.works;
  if(!works?.[0])throw new Error(`${slug}: no successful original work`);
  const work=works[0];
  if(generation.status!=='COMPLETED'||work.status!=='COMPLETED'||work.contentType!=='image')throw new Error(`${slug}: work not completed as image`);
  const url=work.url;
  if(!url||!/^https:\/\//.test(url))throw new Error(`${slug}: missing primary image URL`);
  const responseImage=await fetch(url);if(!responseImage.ok)throw new Error(`${slug}: download failed`);
  const original=Buffer.from(await responseImage.arrayBuffer());
  const mime=responseImage.headers.get('content-type')?.split(';')[0]||'image/png';
  writeFileSync(resolve(assetRoot,slug+'.original'),original);
  const dataUrl=`data:${mime};base64,${original.toString('base64')}`;
  const thumbnail=await page.evaluate(async src=>{
   const image=new Image();image.src=src;await image.decode();
   const canvas=document.createElement('canvas');canvas.width=800;canvas.height=Math.round(image.height*800/image.width);
   canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
   return {data:canvas.toDataURL('image/webp',.85).split(',')[1],width:image.width,height:image.height};
  },dataUrl);
  const webp=Buffer.from(thumbnail.data,'base64');writeFileSync(resolve(assetRoot,slug+'.webp'),webp);
  console.log(`${slug}: ${thumbnail.width}×${thumbnail.height}; cover ${Math.round(webp.length/1024)} KiB`);
 }
}finally{await browser.close();}
