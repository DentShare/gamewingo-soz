import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join,extname,sep} from 'node:path';
import {launchQaBrowser} from './qa-runtime.mjs';

const root=resolve(process.argv[2]),live=process.argv[3]?.startsWith('https://')?process.argv[3]:'https://gamewingo-soz.vercel.app';
const manifest=JSON.parse(readFileSync(join(root,'manifest.json'),'utf8'));
const oneGame=process.argv.find(a=>a.startsWith('--smoke-game='))?.split('=')[1];
if(oneGame)assert.ok(manifest.games.some(g=>g.gameId===oneGame));
const assets=html=>[...html.matchAll(/(?:src|href)="([^"\s]*assets\/[^"\s]+)"/g)].map(m=>m[1]).sort();
const preservation=[];
for(const game of manifest.games){
 if(process.argv.includes('--allow-toy-update')&&['shape-builder','sorting','counting'].includes(game.gameId)){assert.ok(assets(readFileSync(join(root,game.gameId,'index.html'),'utf8')).length>0);continue;}
 if(process.argv.includes('--allow-home-update')&&game.gameId==='animal-homes'){assert.ok(assets(readFileSync(join(root,game.gameId,'index.html'),'utf8')).length>0);continue;}
 if(process.argv.includes('--allow-sprite-update')&&['shadow-match','animal-homes'].includes(game.gameId)){assert.ok(assets(readFileSync(join(root,game.gameId,'index.html'),'utf8')).length>0);continue;}
 if(process.argv.includes('--allow-jigsaw-update')&&game.gameId==='jigsaw')continue;
 if(process.argv.includes('--allow-discovery-update')&&['shadow-match','animal-homes','shape-builder'].includes(game.gameId)){assert.ok(assets(readFileSync(join(root,game.gameId,'index.html'),'utf8')).length>0);continue;}
 if(process.argv.includes('--allow-kids-update')&&['jigsaw','sorting','counting'].includes(game.gameId))continue;
 if((process.argv.includes('--allow-sheep-update')&&game.gameId==='sheep-lanes')||(process.argv.includes('--allow-new')&&['paths','penalties','spiral','knife-throw','meteor-cannon','token-football','sheep-lanes','rope-swing'].includes(game.gameId))){
  assert.ok(assets(readFileSync(join(root,game.gameId,'index.html'),'utf8')).length>0);continue;
 }
 const id=game.gameId,remote=await fetch(`${live}/${id}/`);assert.ok(remote.ok,`${id}: ${remote.status}`);
 const local=readFileSync(join(root,id,'index.html'),'utf8');
 assert.deepEqual(assets(local),assets(await remote.text()),`${id}: game asset versions changed`);
 preservation.push({id,assets:assets(local)});
}
mkdirSync('output/playwright',{recursive:true});
writeFileSync('output/main-cover-preservation.json',JSON.stringify(preservation,null,2));
console.log(`Verified identical game asset versions: ${preservation.length}`);
const server=createServer((req,res)=>{try{
 let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
 if(path!==root&&!path.startsWith(root+sep))throw Error('outside');
 if(statSync(path).isDirectory())path=join(path,'index.html');
 res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.webp':'image/webp','.svg':'image/svg+xml','.css':'text/css','.json':'application/json','.woff2':'font/woff2'})[extname(path)]||'application/octet-stream');
 res.end(readFileSync(path));
}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let qa;
try{
 qa=await launchQaBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe');
 const page=await qa.browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.argv.includes('--live')?live:`http://127.0.0.1:${server.address().port}`);
 await page.locator('.tile img').first().waitFor();
 for(const width of [320,390,1024]){
  await page.setViewportSize({width,height:844});
  await page.locator('.tile img').evaluateAll(async imgs=>{await Promise.all(imgs.map(async img=>{img.loading='eager';await img.decode()}))});
  assert.ok(await page.locator('.tile img').evaluateAll(imgs=>imgs.every(i=>i.naturalWidth===480)));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`Overflow at ${width}`);
  await page.screenshot({path:`output/playwright/main-covers-${width}.png`,fullPage:true});
 }
 assert.ok(await page.getByText('Тетрис',{exact:true}).count());
 assert.equal(await page.locator('.age-nav .age-icon').count(),4);
 assert.equal(await page.locator('.age-heading .age-icon').count(),4);
 assert.equal(await page.locator('.age-count').count(),4);
 assert.ok(await page.locator('.age-nav').textContent().then(s=>s.includes('3–5 лет')));
 assert.equal(await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size}),true,'Duplicate SVG ids');
 await page.locator('.age-nav a[href="#age10to13"]').click();
 await page.waitForFunction(()=>document.querySelector('.age-nav a[aria-current]')?.hash==='#age10to13');
 assert.ok(await page.locator('#age10to13-title').isVisible());
 await page.locator('#langChip').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'uz');
 for(const width of [320,390]){
  await page.setViewportSize({width,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`UZ overflow at ${width}`);
 }
 assert.ok(await page.locator('.age-nav').textContent().then(s=>s.includes('3–5 yosh')));
 await page.locator('#langChip').click();
 assert.deepEqual(errors,[]);
 if(oneGame||process.argv.includes('--toys-smoke')||process.argv.includes('--sprites-smoke')||process.argv.includes('--games-smoke')||process.argv.includes('--sheep-smoke')||process.argv.includes('--kids-smoke')){
  const base=process.argv.includes('--live')?live:`http://127.0.0.1:${server.address().port}`;
  for(const slug of (oneGame?[oneGame]:process.argv.includes('--toys-smoke')?['shape-builder','sorting','counting']:process.argv.includes('--sprites-smoke')?['shadow-match','animal-homes']:process.argv.includes('--kids-smoke')?['jigsaw','sorting','counting','shadow-match','animal-homes','shape-builder']:process.argv.includes('--sheep-smoke')?['sheep-lanes']:['paths','penalties','spiral','knife-throw','meteor-cannon','token-football','sheep-lanes','rope-swing'])){
   for(const lang of ['ru','uz']){
    const context=await qa.browser.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true});
    const game=await context.newPage(),gameErrors=[];
    game.on('pageerror',e=>gameErrors.push(e.message));
    game.on('response',r=>{if(r.status()>=400)gameErrors.push(`${r.status()} ${r.url()}`)});
    await game.goto(`${base}/${slug}/?lang=${lang}`,{waitUntil:'networkidle'});
    await game.locator('canvas').waitFor();await game.waitForTimeout(350);
    assert.ok(await game.locator('canvas').isVisible());
    assert.equal(await game.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await game.screenshot({path:`output/playwright/release-${slug}-${lang}.png`});
    assert.deepEqual(gameErrors,[],`${slug}/${lang}`);
    await context.close();
   }
   console.log(`PASS production build: ${slug} RU/UZ`);
  }
 }
 console.log('PASS: covers decoded, no overflow at 320/390/1024, no page errors');
}finally{if(qa)await qa.close();await new Promise(r=>server.close(r))}
