import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import {launchQaBrowser} from './qa-runtime.mjs';
const root='output/food-truck-2026-11-30',qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
try{
 const context=await qa.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file:///'+resolve(root+'/motion-layout.html').replaceAll('\\','/'));await page.waitForFunction(()=>window.motionReady);
 const settle=()=>page.waitForFunction(()=>!window.layoutState.busy);
 await page.locator('[data-ingredient="bun_top"]').tap();await page.waitForTimeout(180);
 if(await page.evaluate(()=>window.layoutState.added.length))throw Error('Premature top accepted');
 await page.locator('[data-ingredient="bun_bottom"]').tap();await page.locator('#pause').tap();await page.waitForTimeout(350);
 if(await page.evaluate(()=>window.layoutState.added.length))throw Error('Flight completed while paused');
 await page.locator('#resume').tap();await settle();await page.locator('#undo').tap();await settle();
 if(await page.evaluate(()=>window.layoutState.added.length))throw Error('Animated undo failed');
 for(const id of ['bun_bottom','tomato_sauce','beef_patty','cheese_slice','lettuce','tomato','bun_top']){await page.locator('[data-ingredient="'+id+'"]').tap();await settle()}
 await page.screenshot({path:root+'/motion-ready.png'});
 await page.locator('#board').tap();await settle();
 if(!(await page.evaluate(()=>window.layoutState.burger)))throw Error('Tap dish did not transfer');
 await page.locator('#quick-fries').tap();await settle();await page.locator('#quick-cola').tap();await settle();
 await page.screenshot({path:root+'/motion-tray-ready.png'});
 await page.locator('.tray').tap();await page.waitForFunction(()=>window.layoutState.phase==='delivering');await page.screenshot({path:root+'/motion-delivery.png'});await settle();
 const phases=await page.evaluate(()=>window.motionPhases);
 for(const p of ['approaching','ordering','adding-layer','transferring','on-tray','delivering','thanking','leaving','complete'])if(!phases.includes(p))throw Error('Missing '+p);
 if(await page.locator('.motion-tray,.motion-object,.motion-transfer').count())throw Error('Leaked motion objects');
 await page.setViewportSize({width:320,height:740});await page.locator('#serve').tap();await settle();
 const metrics=await page.evaluate(()=>({x:document.documentElement.scrollWidth>innerWidth,y:document.documentElement.scrollHeight>innerHeight,minButton:Math.min(...[...document.querySelectorAll('.tile,.quick-stations button,#put,#serve')].map(b=>b.getBoundingClientRect().height))}));
 if(errors.length||metrics.x||metrics.y||metrics.minButton<48)throw Error(JSON.stringify({errors,metrics}));
 await page.screenshot({path:root+'/motion-320.png'});
 writeFileSync(root+'/motion-qa.json',JSON.stringify({passed:true,phases,checks:['base before filling','top after filling','pause freezes flight','animated undo','dish tap transfers','sides always visible','tray tap delivers','customer arrival/order/thanks/leave','no leaked objects','390/320px no overflow'],metrics,errors},null,2));console.log('PASS: complete animated cycle, pause mid-flight, 320px layout.');
}finally{await qa.close()}
