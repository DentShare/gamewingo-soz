import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,statSync,mkdirSync} from 'node:fs';
import {resolve,join,extname,sep} from 'node:path';
import {launchQaBrowser} from './qa-runtime.mjs';
const root=resolve(process.argv[2]),shots=resolve('output/playwright/widget');mkdirSync(shots,{recursive:true});
const server=createServer((req,res)=>{try{let file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));if(file!==root&&!file.startsWith(root+sep))throw Error('outside');if(statSync(file).isDirectory())file=join(file,'index.html');res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.json':'application/json','.woff2':'font/woff2'})[extname(file)]||'application/octet-stream');res.end(readFileSync(file))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`,qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe'),errors=[];
try{const context=await qa.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await page.goto(origin);await page.locator('.card').first().waitFor();assert.equal(await page.locator('.card').count(),34);
 for(const width of [320,390,1280]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:join(shots,`widget-${width}.png`)});}await page.setViewportSize({width:390,height:844});
 await page.locator('[data-age="under6"]').click();assert.equal(await page.locator('.card').count(),5);await page.locator('#age-reset').click();await page.locator('[data-category="new"]').click();assert.equal(await page.locator('.card').count(),16);await page.locator('[data-category="all"]').click();
 await page.locator('#search').fill('футбол');assert.equal(await page.locator('.card').count(),1);await page.locator('#clear').click();await page.locator('[data-favorite="token-football"]').click();await page.locator('#favorites-tab').click();assert.equal(await page.locator('.card').count(),1);await page.reload();await page.locator('#favorites-tab').click();assert.equal(await page.locator('.card').count(),1);await page.locator('#catalog-tab').click();
 await page.locator('#language').click();assert.equal(await page.locator('html').getAttribute('lang'),'uz');assert.match(await page.locator('[data-game="token-football"]').first().getAttribute('href'),/lang=uz/);await page.screenshot({path:join(shots,'widget-uz.png')});await page.locator('#language').click();
 const links=await page.locator('.card a').evaluateAll(as=>as.map(a=>a.href));
 for(const url of links){await page.goto(url,{waitUntil:'networkidle'});await page.locator('canvas').waitFor({timeout:15000});await page.waitForTimeout(550);assert.ok(await page.locator('canvas').isVisible());console.log('Loaded',new URL(url).pathname);}
 await page.goto(origin);await page.locator('[data-game="token-football"]').first().click();await page.locator('canvas').waitFor();await page.goBack();await page.locator('.card').first().waitFor();assert.equal(await page.locator('#recent').isVisible(),true);assert.equal(await page.locator('.card').count(),34);
 await context.close();assert.deepEqual(errors,[]);console.log('PASS: 34 builds, responsive widget, age/category/search/favorites/locale/recent, no page or HTTP errors');
}finally{await qa.close();server.close()}
