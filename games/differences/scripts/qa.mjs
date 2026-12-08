import assert from 'node:assert/strict';import {mkdirSync} from 'node:fs';import {fileURLToPath} from 'node:url';
import {launchQaBrowser} from '../../../scripts/qa-runtime.mjs';
const root=fileURLToPath(new URL('../../../output/playwright/differences/',import.meta.url));mkdirSync(root,{recursive:true});
const run=await launchQaBrowser(process.env.CHROMIUM_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe');
const base=process.env.DIFFERENCES_QA_URL||'http://127.0.0.1:4189/',errors=[],checks=[];
try {
  for(const viewport of [{width:390,height:844},{width:360,height:740}]){
    const context=await run.browser.newContext({viewport,deviceScaleFactor:2,isMobile:true,hasTouch:true});
    await context.addInitScript(()=>{window.__events=[];window.addEventListener('wingo:bridge-event',e=>window.__events.push(e.detail));});
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='127.0.0.1'||u.protocol==='data:')return r.continue();errors.push('Unexpected network: '+u.origin);return r.abort();});
    await page.goto(base+'?lang=ru',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__differences?.scene.isActive('MainMenu'));
    const point=(x,y)=>page.evaluate(({x,y})=>{const g=window.__differences,s=g.scene.getScenes(true)[0],r=g.canvas.getBoundingClientRect(),c=s.cameras.main;return{x:r.left+(x-c.worldView.x)*c.zoom/g.scale.displayScale.x,y:r.top+(y-c.worldView.y)*c.zoom/g.scale.displayScale.y};},{x,y});
    const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(window.__differences.scene.getScene('Game').world)));
    const at=async(x,y)=>{const p=await point(x,y);await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(100);};
    const play=async()=>{
      const p=await page.evaluate(()=>{const g=window.__differences,s=g.scene.getScenes(true)[0],o=s.children.list.find(o=>o.list?.some(c=>c.type==='Arc'&&c.input?.enabled&&c.radius===50));if(!o)return null;const m=o.getWorldTransformMatrix(),r=g.canvas.getBoundingClientRect(),c=s.cameras.main;return{x:r.left+(m.tx-c.worldView.x)*c.zoom/g.scale.displayScale.x,y:r.top+(m.ty-c.worldView.y)*c.zoom/g.scale.displayScale.y};});
      assert.ok(p,'graphic play button');await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(200);
    };
    const clickText=async value=>{
      await page.waitForTimeout(260);const p=await page.evaluate(value=>{const g=window.__differences,s=g.scene.getScenes(true)[0];function find(list){for(const o of list){if(!o.visible||!o.list)continue;if(o.list.some(c=>c.type==='Text'&&c.text===value)&&o.list.some(c=>c.input?.enabled)){const m=o.getWorldTransformMatrix(),r=g.canvas.getBoundingClientRect(),c=s.cameras.main;return{x:r.left+(m.tx-c.worldView.x)*c.zoom/g.scale.displayScale.x,y:r.top+(m.ty-c.worldView.y)*c.zoom/g.scale.displayScale.y};}const p=find(o.list);if(p)return p;}}return find(s.children.list);},value);assert.ok(p,'Button '+value);await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(160);
    };
    const detailPoint=(d,top=112)=>({x:24+(d.x+d.w/2)*352,y:top+(d.y+d.h/2)*224});
    const client=await context.newCDPSession(page);
    const holdParents=async()=>{const p=await point(80,28);await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y,id:1}]});await page.waitForTimeout(2300);await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(120);};
    await page.screenshot({path:root+`/menu-${viewport.width}.png`});await at(80,28);assert.equal(await page.evaluate(()=>window.__differences.scene.getScenes(true)[0].children.list.some(o=>o.depth===1000)),false);
    await page.evaluate(()=>history.back());await page.waitForTimeout(120);assert.equal(await page.evaluate(()=>window.__differences.scene.isActive('MainMenu')),true);checks.push(`${viewport.width}: short parents tap and system back cannot exit kids menu`);
    await play();assert.equal((await state()).training,true);await page.waitForTimeout(250);assert.equal((await state()).elapsedMs,0);await page.screenshot({path:root+`/training-${viewport.width}.png`});
    let p=detailPoint((await state()).details[0]);await at(p.x,p.y);await page.waitForFunction(()=>!window.__differences.scene.getScene('Game').world.training);assert.equal((await state()).found.length,0);assert.equal((await state()).score,0);checks.push(`${viewport.width}: real picture tap completes text-free training; clean level starts`);
    const pixelProof=await page.evaluate(()=>{
      const g=window.__differences,s=g.scene.getScene('Game'),w=s.world,key=`pair-${w.level}-real`;
      const a=g.textures.get(key+'-base').getSourceImage().getContext('2d').getImageData(0,0,704,448).data,b=g.textures.get(key+'-alt').getSourceImage().getContext('2d').getImageData(0,0,704,448).data;
      let outside=0;const changed=w.details.map(()=>0);
      for(let y=0;y<448;y++)for(let x=0;x<704;x++){const i=(y*704+x)*4;if(a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2]&&a[i+3]===b[i+3])continue;
        const d=w.details.findIndex(d=>x>=Math.floor(d.x*704)&&x<Math.floor(d.x*704)+Math.ceil(d.w*704)&&y>=Math.floor(d.y*448)&&y<Math.floor(d.y*448)+Math.ceil(d.h*448));if(d<0)outside++;else changed[d]++;}
      return{outside,changed};});assert.equal(pixelProof.outside,0);assert.ok(pixelProof.changed.every(n=>n>20));checks.push(`${viewport.width}: pixel proof: no undeclared differences outside selected target regions`);
    const initial=(await state()).details;p=detailPoint(initial[0],352);await at(p.x,p.y);assert.equal((await state()).found.length,1);await at(p.x,p.y);assert.equal((await state()).found.length,1);assert.equal((await state()).mistakes,0);
    const from=await point(210,230),to=await point(270,250);await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:from.x,y:from.y,id:1}]});await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:to.x,y:to.y,id:1}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(100);assert.equal((await state()).mistakes,0);
    await at(200,670);assert.equal((await state()).hintsUsed,1);assert.equal((await state()).found.length,1);await page.screenshot({path:root+`/hint-${viewport.width}.png`});checks.push(`${viewport.width}: either picture works, repeat is ignored, swipe is not a miss, hint does not count as find`);
    await holdParents();const frozen=await state();assert.equal(frozen.paused,true);await page.waitForTimeout(250);assert.deepEqual(await state(),frozen);await page.screenshot({path:root+`/parents-${viewport.width}.png`});
    await clickText('Выключить звук');await page.waitForFunction(()=>window.__differences.scene.isActive('Game')&&!window.__differences.scene.getScene('Game').world.paused);
    assert.equal((await state()).found.length,1);assert.equal((await state()).hintsUsed,1);checks.push(`${viewport.width}: 2-second parents gate freezes round; changing sound preserves found details and hint budget`);
    await page.evaluate(()=>history.back());await page.waitForTimeout(300);const paused=await state();assert.equal(paused.paused,true);await page.waitForTimeout(200);assert.deepEqual(await state(),paused);await page.screenshot({path:root+`/pause-${viewport.width}.png`});
    await page.evaluate(()=>window.postMessage({type:'RESUME'},'*'));await page.waitForTimeout(70);assert.equal((await state()).paused,true);await clickText('Продолжить');
    p=detailPoint(initial[1]);const pending=await point(p.x,p.y);await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pending.x,y:pending.y,id:1}]});await page.evaluate(()=>window.postMessage({type:'PAUSE'},'*'));await page.waitForTimeout(250);
    await client.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await clickText('Продолжить');assert.equal((await state()).paused,true);await page.evaluate(()=>window.postMessage({type:'RESUME'},'*'));await clickText('Продолжить');assert.equal((await state()).found.length,1);
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.waitForTimeout(250);assert.equal((await state()).paused,true);await clickText('Продолжить');checks.push(`${viewport.width}: pause freezes hints/time; host gate, blur and cancelled touch cannot reveal targets`);
    await page.evaluate(()=>{localStorage.setItem('wingo:bonus','{"balance":777}');localStorage.setItem('wingo:day','unchanged');});await at(p.x,p.y);await page.waitForFunction(()=>window.__differences.scene.isActive('GameOver'));
    assert.equal(await page.evaluate(()=>localStorage.getItem('wingo:bonus')),'{"balance":777}');assert.equal(await page.evaluate(()=>localStorage.getItem('wingo:day')),'unchanged');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('differences:ladder')).stars[0]),2);
    const messages=await page.evaluate(()=>window.__events.map(e=>e.type));assert.equal(messages.filter(t=>t==='GAME_READY').length,1);assert.equal(messages.filter(t=>t==='GAME_START').length,1);assert.equal(messages.filter(t=>t==='GAME_OVER').length,1);
    await page.waitForTimeout(650);await page.screenshot({path:root+`/result-${viewport.width}.png`});await play();assert.equal((await state()).level,2);assert.equal((await state()).found.length,0);checks.push(`${viewport.width}: actual win saves stars and unlocks next level once; wallet/day untouched`);
    await page.evaluate(()=>history.back());await page.waitForTimeout(250);await clickText('Начать уровень заново');assert.equal((await state()).level,2);assert.equal((await state()).found.length,0);
    await page.evaluate(()=>history.back());await page.waitForTimeout(250);await page.evaluate(()=>history.back());await page.waitForFunction(()=>window.__differences.scene.isActive('MainMenu'));
    await page.goto(base+'?lang=uz',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__differences?.scene.isActive('MainMenu'));await play();await page.waitForTimeout(250);await page.screenshot({path:root+`/uz-${viewport.width}.png`});assert.equal(await page.evaluate(()=>scrollY),0);checks.push(`${viewport.width}: restart/back and Uzbek kids layout work without scrolling`);
    await context.close();
  }
  const context=await run.browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__differences?.scene.isActive('MainMenu'));
  for(const n of [6,11,15]){await page.evaluate(n=>{const g=window.__differences;g.registry.set('differencesTaught',true);g.registry.set('level',n);g.registry.remove('resumeRound');g.scene.getScenes(true)[0].scene.start('Game',{reset:true});},n);await page.waitForTimeout(250);await page.screenshot({path:root+`/level-${n}.png`});assert.equal(await page.evaluate(()=>Object.keys(window.__differences.textures.list).filter(k=>k.startsWith('pair-')).length),2);}
  await context.close();checks.push('All three stories / reduced-motion render');assert.deepEqual(errors,[]);checks.forEach(c=>console.log('PASS '+c));console.log(`${checks.length} checks passed; no page errors or external requests`);
}finally{await run.close();}
