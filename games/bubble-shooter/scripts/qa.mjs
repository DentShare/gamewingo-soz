import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launchQaBrowser} from '../../../scripts/qa-runtime.mjs';
const root=fileURLToPath(new URL('../../../output/playwright/bubble-shooter/',import.meta.url));mkdirSync(root,{recursive:true});
const run=await launchQaBrowser(process.env.CHROMIUM_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe');
const base=process.env.BUBBLES_QA_URL||'http://127.0.0.1:4188/';const checks=[],errors=[];
try {
  for(const viewport of [{width:390,height:844},{width:360,height:740}]) {
    const context=await run.browser.newContext({viewport,deviceScaleFactor:2,isMobile:true,hasTouch:true});
    await context.addInitScript(()=>{window.__events=[];window.addEventListener('wingo:bridge-event',e=>window.__events.push(e.detail));});
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.hostname==='127.0.0.1'||url.protocol==='data:')return route.continue();errors.push('Unexpected network: '+url.origin);return route.abort();});
    await page.goto(base+'?lang=ru',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__bubbleShooter?.scene.isActive('MainMenu'));
    const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(window.__bubbleShooter.scene.getScene('Game').world)));
    const point=(x,y)=>page.evaluate(({x,y})=>{const g=window.__bubbleShooter,s=g.scene.getScenes(true)[0],r=g.canvas.getBoundingClientRect(),cam=s.cameras.main;
      return{x:r.left+(x-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(y-cam.worldView.y)*cam.zoom/g.scale.displayScale.y};},{x,y});
    const clickText=async value=>{
      await page.waitForTimeout(250);
      const p=await page.evaluate(value=>{const g=window.__bubbleShooter,s=g.scene.getScenes(true)[0];function find(list){for(const o of list){if(!o.visible||!o.list)continue;
        if(o.list.some(c=>c.type==='Text'&&c.text===value)&&o.list.some(c=>c.input?.enabled)){const m=o.getWorldTransformMatrix(),r=g.canvas.getBoundingClientRect(),cam=s.cameras.main;return{x:r.left+(m.tx-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(m.ty-cam.worldView.y)*cam.zoom/g.scale.displayScale.y};}
        const p=find(o.list);if(p)return p;}}return find(s.children.list);},value);assert.ok(p,'Button: '+value);await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(150);
    };
    const waitReady=()=>page.waitForFunction(()=>{const w=window.__bubbleShooter.scene.getScene('Game').world;return !w.flight&&w.settleMs<=0;});
    await page.screenshot({path:root+`/menu-${viewport.width}.png`});await clickText('Играть');assert.equal((await state()).training,true);
    await page.waitForTimeout(250);assert.equal((await state()).elapsedMs,0);await page.screenshot({path:root+`/training-${viewport.width}.png`});
    const train=await point(200,330);await page.touchscreen.tap(train.x,train.y);await page.waitForFunction(()=>!window.__bubbleShooter.scene.getScene('Game').world.training);
    assert.equal((await state()).shots,0);assert.equal((await state()).score,0);checks.push(`${viewport.width}: real training shot; clean level starts without tutorial score/shots`);
    const client=await context.newCDPSession(page),from=await point(200,540),to=await point(125,345);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:from.x,y:from.y,id:1}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:to.x,y:to.y,id:1}]});await page.waitForTimeout(120);
    assert.equal((await state()).shots,0);assert.ok(await page.evaluate(()=>window.__bubbleShooter.scene.getScene('Game').aim.length>5));
    await page.screenshot({path:root+`/aim-${viewport.width}.png`});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForTimeout(50);assert.equal((await state()).shots,1);assert.ok((await state()).flight);
    await page.evaluate(()=>history.back());await page.waitForTimeout(280);const frozen=await state();assert.equal(frozen.paused,true);await page.waitForTimeout(250);assert.deepEqual(await state(),frozen);
    await page.screenshot({path:root+`/pause-${viewport.width}.png`});await page.evaluate(()=>window.postMessage({type:'RESUME'},'*'));await page.waitForTimeout(60);assert.equal((await state()).paused,true);
    await clickText('Продолжить');await waitReady();checks.push(`${viewport.width}: release fires; pause freezes projectile and clock; RESUME does not auto-continue`);
    await clickText('Отменить');assert.equal((await state()).shots,0);assert.equal((await state()).undoUsed,true);
    const next=await point(305,546);await page.touchscreen.tap(next.x,next.y);assert.equal((await state()).shots,0);checks.push(`${viewport.width}: undo restores field; next-color tap does not shoot`);
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.waitForTimeout(250);assert.equal((await state()).paused,true);await clickText('Продолжить');
    await page.evaluate(async()=>{const core=await import('/src/core/board.ts'),s=window.__bubbleShooter.scene.getScene('Game');const w=core.createBoard(1,1,true);w.training=false;w.elapsedMs=s.world.elapsedMs;s.world=w;localStorage.setItem('wingo:bonus','{"balance":123}');localStorage.setItem('wingo:day','unchanged');});
    await page.touchscreen.tap(train.x,train.y);await page.waitForFunction(()=>window.__bubbleShooter.scene.isActive('GameOver'));
    assert.equal(await page.evaluate(()=>localStorage.getItem('wingo:bonus')),'{"balance":123}');assert.equal(await page.evaluate(()=>localStorage.getItem('wingo:day')),'unchanged');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('bubble-shooter:ladder')).stars[0]),3);
    const messages=await page.evaluate(()=>window.__events.map(e=>e.type));assert.equal(messages.filter(t=>t==='GAME_READY').length,1);assert.equal(messages.filter(t=>t==='GAME_OVER').length,1);
    await page.screenshot({path:root+`/result-${viewport.width}.png`});await clickText('Уровень 2');assert.equal((await state()).level,2);assert.equal((await state()).shots,0);
    checks.push(`${viewport.width}: real win unlocks next level; result sent once; wallet/day untouched`);
    await page.evaluate(async()=>{const core=await import('/src/core/board.ts'),g=window.__bubbleShooter;g.registry.set('level',15);g.scene.getScene('Game').world=core.createBoard(15);});
    await page.evaluate(()=>window.postMessage({type:'PAUSE'},'*'));await page.waitForTimeout(250);await clickText('Продолжить');assert.equal((await state()).paused,true);
    await page.evaluate(()=>window.postMessage({type:'RESUME'},'*'));await page.waitForTimeout(80);await clickText('Продолжить');assert.equal((await state()).paused,false);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:from.x,y:from.y,id:1}]});await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:to.x,y:to.y,id:1}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await page.waitForTimeout(80);assert.equal((await state()).shots,0);
    await page.keyboard.down('Space');await page.waitForTimeout(80);assert.equal((await state()).shots,1);
    await page.evaluate(()=>history.back());await page.waitForTimeout(250);await clickText('Продолжить');await waitReady();assert.equal((await state()).shots,1);
    await page.keyboard.up('Space');await page.waitForTimeout(80);await page.keyboard.press('Space');await page.waitForTimeout(60);assert.equal((await state()).shots,2);
    checks.push(`${viewport.width}: host pause gate, cancelled touch and held Space prevent phantom shots`);
    await page.evaluate(()=>history.back());await page.waitForTimeout(350);
    await clickText('Начать уровень заново');assert.equal((await state()).shots,0);assert.equal((await state()).level,15);
    await page.evaluate(()=>history.back());await page.waitForTimeout(250);await page.evaluate(()=>history.back());await page.waitForFunction(()=>window.__bubbleShooter.scene.isActive('MainMenu'));
    await page.goto(base+'?lang=uz',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__bubbleShooter?.scene.isActive('MainMenu'));await clickText('Oʻynash');
    await page.waitForTimeout(250);await page.screenshot({path:root+`/uz-${viewport.width}.png`});assert.equal(await page.evaluate(()=>scrollY),0);checks.push(`${viewport.width}: back/restart and Uzbek layout work without scrolling`);await context.close();
  }
  const reduced=await run.browser.newContext({viewport:{width:360,height:740},reducedMotion:'reduce'}),page=await reduced.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__bubbleShooter?.scene.isActive('MainMenu'));
  await page.evaluate(()=>{const g=window.__bubbleShooter;g.registry.set('bubblesTaught',true);g.registry.set('level',15);g.scene.getScenes(true)[0].scene.start('Game');});await page.waitForTimeout(250);
  assert.deepEqual(await page.evaluate(()=>window.__bubbleShooter.scene.getScenes(true).map(s=>s.scene.key)),['Game']);
  await page.screenshot({path:root+'/level-15-reduced-motion.png'});checks.push('Reduced-motion level 15 renders');await reduced.close();
  assert.deepEqual(errors,[]);checks.forEach(c=>console.log('PASS '+c));console.log(`${checks.length} checks passed; no page errors or external requests`);
} finally {await run.close();}
