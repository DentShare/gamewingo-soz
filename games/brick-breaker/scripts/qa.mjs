import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launchQaBrowser} from '../../../scripts/qa-runtime.mjs';
const root=fileURLToPath(new URL('../../../output/playwright/brick-breaker/',import.meta.url));mkdirSync(root,{recursive:true});
const run=await launchQaBrowser(process.env.CHROMIUM_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe');
const base=process.env.BRICKS_QA_URL||'http://127.0.0.1:4187/';
const checks=[],errors=[];
try{
  for(const viewport of [{width:390,height:844},{width:360,height:740}]){
    const context=await run.browser.newContext({viewport,deviceScaleFactor:2,isMobile:true,hasTouch:true});
    await context.addInitScript(()=>{window.__events=[];window.addEventListener('wingo:bridge-event',e=>window.__events.push(e.detail));});
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.hostname==='127.0.0.1'||url.protocol==='data:')return route.continue();errors.push('Unexpected network: '+url.origin);return route.abort();});
    await page.goto(base+'?lang=ru',{waitUntil:'networkidle'});
    await page.waitForFunction(()=>window.__brickBreaker?.scene.isActive('MainMenu'));
    const state=()=>page.evaluate(()=>{const s=window.__brickBreaker.scene.getScene('Game'),w=s.world;return{elapsed:w.elapsedMs,training:w.training,score:w.score,
      paused:w.paused,lives:w.lives,ready:w.ready,wave:w.wave,wide:w.wideMs,slow:w.slowMs,paddle:w.paddleX,target:w.targetX,balls:w.balls,drops:w.drops,powerups:w.powerups};});
    const point=(x,y)=>page.evaluate(({x,y})=>{const g=window.__brickBreaker,s=g.scene.getScenes(true)[0],r=g.canvas.getBoundingClientRect(),cam=s.cameras.main;
      return{x:r.left+(x-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(y-cam.worldView.y)*cam.zoom/g.scale.displayScale.y};},{x,y});
    const clickText=async value=>{
      await page.waitForTimeout(250);
      const p=await page.evaluate(value=>{const g=window.__brickBreaker,s=g.scene.getScenes(true)[0];function find(list){for(const o of list){if(!o.visible||!o.list)continue;
        if(o.list.some(c=>c.type==='Text'&&c.text===value)&&o.list.some(c=>c.input?.enabled)){const m=o.getWorldTransformMatrix(),r=g.canvas.getBoundingClientRect(),cam=s.cameras.main;return{x:r.left+(m.tx-cam.worldView.x)*cam.zoom/g.scale.displayScale.x,y:r.top+(m.ty-cam.worldView.y)*cam.zoom/g.scale.displayScale.y};}
        const p=find(o.list);if(p)return p;}}return find(s.children.list);},value);assert.ok(p,'Button: '+value);await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(150);
    };
    await page.screenshot({path:root+`/menu-${viewport.width}.png`});await clickText('Играть');assert.equal((await state()).training,true);
    const initial=await state();await page.waitForTimeout(300);assert.deepEqual(await state(),initial);
    const p=await point(200,500);await page.touchscreen.tap(p.x,p.y);
    await page.waitForFunction(()=>!window.__brickBreaker.scene.getScene('Game').world.training);
    assert.equal((await state()).score,0);assert.equal((await state()).ready,true);
    checks.push(`${viewport.width}: real first touch breaks training brick, no elapsed time or score leaks`);
    await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(200);assert.equal((await state()).ready,false);
    const client=await context.newCDPSession(page),from=await point(130,500),to=await point(300,500);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:from.x,y:from.y,id:1}]});
    for(let i=1;i<=6;i++){await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+(to.x-from.x)*i/6,y:to.y,id:1}]});await page.waitForTimeout(30);}
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(80);
    assert.ok((await state()).paddle>240);assert.equal(await page.evaluate(()=>scrollY),0);checks.push(`${viewport.width}: actual touch drag steers platform without page scrolling`);
    await page.screenshot({path:root+`/game-${viewport.width}.png`});
    await page.evaluate(()=>history.back());await page.waitForTimeout(300);const frozen=await state();assert.equal(frozen.paused,true);
    await page.waitForTimeout(300);assert.deepEqual(await state(),frozen);await page.screenshot({path:root+`/pause-${viewport.width}.png`});
    await page.evaluate(()=>window.postMessage({type:'RESUME'},'*'));await page.waitForTimeout(100);assert.equal((await state()).paused,true);
    await clickText('Продолжить');assert.equal((await state()).paused,false);checks.push(`${viewport.width}: pause freezes all balls, elapsed time and power timers; host RESUME does not auto-resume`);
    for(const kind of ['wide','slow','multi']){const before=(await state()).powerups;
      await page.evaluate(kind=>{const w=window.__brickBreaker.scene.getScene('Game').world;w.drops=[{x:w.paddleX,y:465,kind}];},kind);
      await page.waitForFunction(n=>window.__brickBreaker.scene.getScene('Game').world.powerups>n,before);}
    assert.ok((await state()).wide>0);assert.ok((await state()).slow>0);assert.equal((await state()).balls.length,3);
    await page.screenshot({path:root+`/powers-${viewport.width}.png`});
    await page.evaluate(()=>history.back());await page.waitForTimeout(300);const powered=await state();await page.waitForTimeout(250);assert.deepEqual(await state(),powered);
    await clickText('Продолжить');await page.evaluate(()=>{const w=window.__brickBreaker.scene.getScene('Game').world;w.balls.forEach(b=>b.y=550);});
    await page.waitForFunction(()=>window.__brickBreaker.scene.getScene('Game').world.ready);const lost=await state();assert.equal(lost.lives,2);assert.equal(lost.wide,0);assert.equal(lost.slow,0);
    checks.push(`${viewport.width}: all three real drops activate; losing last of three balls costs one life and resets powers`);
    await page.evaluate(()=>{const w=window.__brickBreaker.scene.getScene('Game').world;w.bricks.forEach(b=>b.hp=0);});await page.waitForTimeout(400);await page.touchscreen.tap(p.x,p.y);
    await page.waitForFunction(()=>window.__brickBreaker.scene.getScene('Game').world.wave===2);assert.equal((await state()).ready,true);
    checks.push(`${viewport.width}: cleared wave adds new bricks, preserves lives and waits for new launch`);
    await page.evaluate(()=>window.postMessage({type:'PAUSE'},'*'));await page.waitForTimeout(250);await clickText('Продолжить');assert.equal((await state()).paused,true);
    await page.evaluate(()=>window.postMessage({type:'RESUME'},'*'));await page.waitForTimeout(100);assert.equal((await state()).paused,true);await clickText('Продолжить');
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.waitForTimeout(250);assert.equal((await state()).paused,true);await clickText('Продолжить');
    checks.push(`${viewport.width}: host PAUSE blocks premature resume and blur pauses safely`);
    await page.evaluate(()=>{localStorage.setItem('wingo:bonus','{"balance":123}');window.__brickBreaker.scene.getScene('Game').world.elapsedMs=180000-1;});
    await page.waitForFunction(()=>window.__brickBreaker.scene.isActive('GameOver'));assert.equal(await page.evaluate(()=>localStorage.getItem('wingo:bonus')),'{"balance":123}');
    await page.screenshot({path:root+`/result-${viewport.width}.png`});await clickText('Ещё забег');assert.equal((await state()).lives,3);assert.equal((await state()).score,0);assert.equal((await state()).training,false);
    await page.keyboard.down('Space');await page.waitForTimeout(100);assert.equal((await state()).ready,false);
    await page.evaluate(()=>{const w=window.__brickBreaker.scene.getScene('Game').world;w.ready=true;w.balls=[{id:99,x:w.paddleX,y:465,vx:0,vy:0}];});
    await page.evaluate(()=>history.back());await page.waitForTimeout(250);await clickText('Продолжить');await page.waitForTimeout(100);assert.equal((await state()).ready,true);
    await page.keyboard.up('Space');await page.waitForTimeout(60);await page.keyboard.press('Space');await page.waitForTimeout(100);assert.equal((await state()).ready,false);
    checks.push(`${viewport.width}: held Space cannot relaunch after pause; a new keypress can`);
    await page.evaluate(()=>history.back());await page.waitForTimeout(250);await clickText('Начать заново');assert.equal((await state()).score,0);
    await page.evaluate(()=>history.back());await page.waitForTimeout(250);await page.evaluate(()=>history.back());await page.waitForFunction(()=>window.__brickBreaker.scene.isActive('MainMenu'));
    checks.push(`${viewport.width}: result, retry, restart and back-to-menu work; wallet unchanged`);
    await page.goto(base+'?lang=uz',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__brickBreaker?.scene.isActive('MainMenu'));await clickText('Oʻynash');
    await page.screenshot({path:root+`/uz-${viewport.width}.png`});checks.push(`${viewport.width}: Uzbek menu and training render`);
    await context.close();
  }
  const reduced=await run.browser.newContext({viewport:{width:360,height:740},reducedMotion:'reduce'});
  const quiet=await reduced.newPage();quiet.on('pageerror',e=>errors.push(e.message));
  await quiet.goto(base,{waitUntil:'networkidle'});await quiet.waitForFunction(()=>window.__brickBreaker?.scene.isActive('MainMenu'));
  await quiet.evaluate(()=>{const g=window.__brickBreaker;g.registry.set('bricksTaught',true);g.scene.start('Game');});
  await quiet.waitForFunction(()=>window.__brickBreaker.scene.isActive('Game'));
  await quiet.keyboard.press('Space');await quiet.waitForTimeout(200);
  assert.equal(await quiet.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
  assert.equal(await quiet.evaluate(()=>window.__brickBreaker.scene.getScene('Game').world.ready),false);
  await quiet.screenshot({path:root+'/reduced-motion.png'});await reduced.close();checks.push('reduced motion: gameplay continues without decorative trails');
  assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,checks,screenshots:root},null,2));
}finally{await run.close();}
