import {readFileSync,existsSync} from 'node:fs';
import {chromium} from 'playwright-core';
const series=JSON.parse(readFileSync('output/wingo-cover-series.json','utf8'));
const ready=series.games.filter(g=>existsSync(`output/wingo-kling-covers/${g.slug}.webp`));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1200,height:780}});
 for(let i=0;i<ready.length;i+=8){
  const cards=ready.slice(i,i+8).map(g=>`<div><img src="data:image/webp;base64,${readFileSync(`output/wingo-kling-covers/${g.slug}.webp`).toString('base64')}"><p>${g.slug}</p></div>`).join('');
  await page.setContent(`<style>body{margin:0;background:#f9f9f9;font:16px sans-serif;padding:12px;display:grid;grid-template-columns:repeat(4,1fr);gap:12px}div{background:white;border-radius:12px;overflow:hidden}img{display:block;width:100%;aspect-ratio:4/3;object-fit:contain}p{margin:12px}</style>${cards}`);
  await page.screenshot({path:`output/playwright/wingo-series-review-${Math.floor(i/8)}.png`,fullPage:true});
 }
 console.log(`Contact sheets: ${ready.length}/${series.games.length} ready`);
}finally{await browser.close()}
