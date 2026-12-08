import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {chromium} from 'playwright-core';
const categories={
 sport:['tap-hoops','token-football','penalties'],
 kids:['sorting','counting','jigsaw','differences','smile-care'],
 puzzle:['2048','block-drop','bubble-shooter','color-sort','fifteen','jewel-match','pairs','paths','quiz','soz','sudoku-kids','sums'],
};
const aliases={'block-drop':'tetris-volume','color-sort':'color-sort-v2'};
const notes=JSON.parse(readFileSync('output/wingo-cover-review-notes.json','utf8'));
const games=[];
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage();
 for(const slug of readdirSync('games').filter(s=>existsSync(`games/${s}/package.json`))){
  const path=`output/wingo-kling-covers/${aliases[slug]||slug}.webp`;
  if(!existsSync(path))throw new Error(`Missing cover ${slug}`);
  const ru=JSON.parse(readFileSync(`games/${slug}/src/i18n/ru.json`,'utf8'));
  const original='data:image/webp;base64,'+readFileSync(path).toString('base64');
  const image=await page.evaluate(async src=>{const image=new Image();image.src=src;await image.decode();const c=document.createElement('canvas');c.width=480;c.height=Math.round(480*image.height/image.width);c.getContext('2d').drawImage(image,0,0,c.width,c.height);return c.toDataURL('image/webp',.82)},original);
  games.push({slug,title:slug==='block-drop'?'Тетрис':ru['app.title'],category:Object.entries(categories).find(([,slugs])=>slugs.includes(slug))?.[0]||'arcade',image,note:notes[slug]||''});
 }
}finally{await browser.close();}
games.sort((a,b)=>a.title.localeCompare(b.title,'ru'));
const source=readFileSync('output/wingo-cover-gallery.template.html','utf8').replace('__COVER_DATA__',JSON.stringify(games));
if(Buffer.byteLength(source)>1000000)throw new Error('Gallery exceeds inline size budget');
// Standard output is consumed as an apply_patch document by the authoring tool.
console.log('*** Begin Patch\n*** Add File: C:/Users/User/.codex/visualizations/2026/09/24/01a0d2d0-ec16-7802-a494-c7c0c750c298/wingo-all-game-covers.html\n+'+source.trim().split(/\r?\n/).join('\n+')+'\n*** End Patch');
