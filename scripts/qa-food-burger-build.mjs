import {launchQaBrowser} from './qa-runtime.mjs';
const qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
try{
 const page=await qa.browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await page.goto('http://127.0.0.1:8830/burger-play/?lang=ru',{waitUntil:'networkidle'});
 const canvas=page.locator('canvas');await canvas.waitFor();const box=await canvas.boundingBox(),h=Number(await canvas.getAttribute('height'));
 await page.mouse.click(box.x+200*box.width/400,box.y+460*box.height/h);await page.waitForTimeout(1200);
 await page.screenshot({path:'output/food-truck-2026-11-30/burger-v2-build.png'});
 if(errors.length)throw Error(errors.join('\n'));console.log('PASS: static production build loads and starts, no page or asset errors.');
}finally{await qa.close()}
