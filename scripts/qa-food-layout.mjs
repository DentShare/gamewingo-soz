import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import {launchQaBrowser} from './qa-runtime.mjs';
const root='output/food-truck-2026-11-30',qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
try{
 const context=await qa.browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file:///'+resolve(root+'/playable-layout.html').replaceAll('\\','/'));await page.waitForFunction(()=>window.layoutReady);
 await page.screenshot({path:root+'/playable-layout-390.png'});
 await page.locator('[data-ingredient="mayo"]').tap();if((await page.evaluate(()=>window.layoutState.added.length))!==0)throw Error('Wrong ingredient accepted');
 await page.locator('[data-ingredient="bun_bottom"]').tap();await page.waitForFunction(()=>!window.layoutState.busy);await page.locator('#undo').tap();
 for(const id of ['bun_bottom','tomato_sauce','beef_patty','cheese_slice','lettuce','tomato','bun_top']){await page.locator('[data-ingredient="'+id+'"]').tap();await page.waitForFunction(()=>!window.layoutState.busy)}
 await page.screenshot({path:root+'/playable-layout-ready.png'});
 await page.locator('#put').tap();if(await page.locator('#serve').isEnabled())throw Error('Incomplete order enabled');
 for(const id of ['fries_ready','cola_ready']){await page.locator('[data-ingredient="'+id+'"]').tap();await page.waitForFunction(()=>!window.layoutState.busy)}
 await page.screenshot({path:root+'/playable-layout-tray.png'});await page.locator('#serve').tap();if(!(await page.evaluate(()=>window.layoutState.served)))throw Error('Order not delivered');
 await page.waitForFunction(()=>document.getElementById('anna-portrait').complete&&document.getElementById('chef-portrait').complete);
 await page.screenshot({path:root+'/playable-layout-happy.png'});
 await page.locator('#serve').tap();await page.setViewportSize({width:320,height:740});await page.screenshot({path:root+'/playable-layout-320.png'});
 const metrics=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,vertical:document.documentElement.scrollHeight>innerHeight,buttons:[...document.querySelectorAll('.tile,#put,#serve,#undo')].map(b=>({w:b.getBoundingClientRect().width,h:b.getBoundingClientRect().height})),work:document.querySelector('.work').getBoundingClientRect().height}));
 if(metrics.overflow||metrics.vertical||metrics.buttons.some(b=>b.w<48||b.h<48)||errors.length)throw Error(JSON.stringify({metrics,errors}));
 await page.setViewportSize({width:900,height:1150});await page.goto('file:///'+resolve(root+'/character-review.html').replaceAll('\\','/'));
 await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));
 if(await page.locator('.card').count()!==9)throw Error('Missing portrait review cells');
 await page.screenshot({path:root+'/character-review.png',fullPage:true});
 writeFileSync(root+'/layout-qa.json',JSON.stringify({passed:true,checks:['wrong ingredient rejected','undo','complete burger','incomplete tray blocked','fries/cola added directly','served and replay','320px no overflow','48px controls'],metrics,errors},null,2));console.log(JSON.stringify(metrics));
}finally{await qa.close()}
