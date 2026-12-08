import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {launchQaBrowser} from './qa-runtime.mjs';
const dir='output/food-truck-2026-11-30',manifest=JSON.parse(readFileSync(dir+'/sprites/manifest.json','utf8'));
const entries=manifest.sprites.map(s=>({...s,url:'data:image/webp;base64,'+readFileSync('packages/food-truck/assets/food/'+s.id+'.webp').toString('base64')}));
const html=`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Food Truck — проверка спрайтов</title>
<style>*{box-sizing:border-box}body{margin:0;background:#fff5e5;color:#382b26;font:16px system-ui}main{max-width:1100px;margin:auto;padding:24px}h1{font-size:26px}button{padding:12px 18px;border:0;border-radius:15px;background:#784c32;color:white;cursor:pointer;font:inherit}canvas{width:100%;height:auto}#samples{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.sample{background:#f6dfbb;border-radius:22px;overflow:hidden;text-align:center}.sample h2{font-size:17px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}.card{padding:12px;border-radius:16px;background:repeating-conic-gradient(#ece1cf 0% 25%,#fffaf0 0% 50%) 0/22px 22px;text-align:center;overflow:hidden}.card img{width:100%;display:block}.card span{font-size:12px;background:#fff9;padding:3px}.dark .card{background:#1e2739;color:white}.dark .card span{background:#0008}p{line-height:1.5}@media(max-width:600px){#samples{grid-template-columns:1fr}}</style>
<main><h1>Food Truck · проверка игровых деталей</h1><p>40 спрайтов: 34 компонента и 6 готовых блюд. Пицца и лагман используют цельные изображения. Это проверка графики, не игровой экран.</p>
<div id="samples"><div class="sample"><h2>Чизбургер · готовый</h2><canvas id="burger" width="360" height="440"></canvas></div><div class="sample"><h2>Пицца · готовое блюдо</h2><select id="pizza-choice" aria-label="Вид пиццы"><option value="pizza_cheese">Сырная</option><option value="pizza_mushroom">Грибная</option><option value="pizza_chicken">Куриная</option><option value="pizza_vegetable">Овощная</option></select><canvas id="pizza" width="360" height="400"></canvas></div><div class="sample"><h2>Лагман · готовое блюдо</h2><select id="lagman-choice" aria-label="Вид лагмана"><option value="lagman_classic">Обычный</option><option value="lagman_herbs">С зеленью</option></select><canvas id="lagman" width="360" height="400"></canvas></div></div>
<p><button id="replay">Повторить выкладку бургера</button> <button id="background">Светлый / тёмный фон</button></p><p>Для пловной пока отсутствуют зелень и плоский ляган. Их не заменяем другими объектами.</p><div class="grid" id="grid"></div></main>
<script>const entries=${JSON.stringify(entries)},images={};
const grid=document.getElementById('grid');for(const s of entries){const card=document.createElement('div');card.className='card';const im=document.createElement('img');im.src=s.url;im.alt=s.id;const label=document.createElement('span');label.textContent=s.id;card.append(im,label);grid.append(card)}
function draw(ctx,id,x,bottom,width){const s=entries.find(s=>s.id===id),im=images[id],bw=s.bounds.width,bh=s.bounds.height,scale=464/Math.max(bw,bh),sw=bw*scale,sh=bh*scale,height=width*bh/bw;ctx.drawImage(im,(512-sw)/2,(512-sh)/2,sw,sh,x-width/2,bottom-height,width,height)}
let animation=0;const burger=[['bun_bottom',180,395,248],['tomato_sauce',180,354,222],['beef_patty',180,345,242],['cheese_slice',180,324,245],['lettuce',180,310,258],['tomato',180,296,208],['bun_top',180,281,248]];
function replay(){cancelAnimationFrame(animation);const ctx=document.getElementById('burger').getContext('2d'),start=performance.now();function frame(now){ctx.clearRect(0,0,360,440);const elapsed=now-start;for(let i=0;i<burger.length;i++){const t=Math.max(0,Math.min(1,(elapsed-i*340)/300));if(t<=0)continue;const [id,x,y,w]=burger[i],ease=1-Math.pow(1-t,3);ctx.globalAlpha=Math.min(1,t*3);draw(ctx,id,x,y-(1-ease)*95,w)}ctx.globalAlpha=1;if(elapsed<burger.length*340+300)animation=requestAnimationFrame(frame)}animation=requestAnimationFrame(frame)}
function showFinished(kind){const c=document.getElementById(kind).getContext('2d');c.clearRect(0,0,360,400);draw(c,document.getElementById(kind+'-choice').value,180,350,300)}
Promise.all(entries.map(s=>new Promise((done,fail)=>{const im=new Image();im.onload=()=>{images[s.id]=im;done()};im.onerror=fail;im.src=s.url}))).then(()=>{replay();showFinished('pizza');showFinished('lagman');document.getElementById('pizza-choice').onchange=()=>showFinished('pizza');document.getElementById('lagman-choice').onchange=()=>showFinished('lagman');window.previewReady=true});
document.getElementById('replay').onclick=replay;document.getElementById('background').onclick=()=>document.body.classList.toggle('dark');</script></html>`;
writeFileSync(dir+'/sprite-preview.html',html);
const qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
try{
 const page=await qa.browser.newPage({viewport:{width:1100,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file:///'+resolve(dir+'/sprite-preview.html').replaceAll('\\','/'));await page.waitForFunction(()=>window.previewReady===true);await page.waitForTimeout(2800);
 for(const id of ['pizza_cheese','pizza_mushroom','pizza_chicken','pizza_vegetable'])await page.locator('#pizza-choice').selectOption(id);
 for(const id of ['lagman_classic','lagman_herbs'])await page.locator('#lagman-choice').selectOption(id);
 await page.locator('#pizza-choice').selectOption('pizza_mushroom');await page.screenshot({path:dir+'/assembly-preview.png'});
 await page.locator('#background').click();await page.screenshot({path:dir+'/sprites-dark-preview.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);if(overflow||errors.length)throw Error(JSON.stringify({overflow,errors}));
 console.log('Verified six finished variants, no browser errors, 390px no overflow. Saved screenshots and HTML.');
}finally{await qa.close()}
