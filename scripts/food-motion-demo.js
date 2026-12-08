// Browser-only motion study. It deliberately does not replace the Phaser game.
(async()=>{
 while(!window.layoutReady)await new Promise(r=>setTimeout(r,25));
 const originalRender=render,originalBurger=burger;
 const phases=[];window.motionPhases=phases;
 const phase=p=>{state.phase=p;phases.push(p)};
 function run(node,frames,duration=260){return node.animate(frames,{duration:reduced?1:duration,easing:'cubic-bezier(.22,.7,.3,1)'}).finished}
 function rect(node){const r=node.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}}
 const quick=document.createElement('div');quick.className='quick-stations';
 quick.innerHTML='<span>Готовые порции</span><button id="quick-fries" aria-label="Добавить фри"><img alt="" src="'+assets.fries_ready.url+'">Фри</button><button id="quick-cola" aria-label="Добавить колу"><img alt="" src="'+assets.cola_ready.url+'">Кола</button>';
 document.querySelector('.stations').insertBefore(quick,el('tiles'));
 const localRecipe=()=>recipe.filter(id=>state.added.includes(id));
 burger=function(canvas,added,full=false){
  if(canvas.width!==360)return originalBurger(canvas,added,full);
  const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);
  const layers=recipe.filter(id=>full||added.includes(id));
  layers.forEach((id,i)=>food(c,id,180,204-i*144*.071,144*(id==='tomato'?.85:id==='lettuce'?1.04:1)));
 };
 render=function(){
  originalRender();
  el('quick-fries').disabled=state.busy||state.fries||state.served;
  el('quick-cola').disabled=state.busy||state.cola||state.served;
  el('serve').disabled=state.busy||(!state.served&&!(state.burger&&state.fries&&state.cola));
  if(state.served){el('serve').textContent='Повторить сцену';for(const k of ['burger','fries','cola'])el('slot-'+k).classList.remove('filled')}
  el('board').style.cursor=state.added.length===7&&!state.burger?'pointer':'default';
  document.querySelector('.tray').classList.toggle('tray-ready',state.burger&&state.fries&&state.cola&&!state.served);
  for(const k of ['burger','fries','cola'])el('order-'+(k==='burger'?'food':k)).style.opacity=state[k]&&!state.served?'.35':'1';
 };
 function landing(id,added){
  const r=rect(el('board')),scale=Math.min(r.width/360,r.height/210),offX=(r.width-360*scale)/2,offY=(r.height-210*scale)/2;
  const layers=recipe.filter(v=>added.includes(v)),slot=layers.indexOf(id),width=144*(id==='tomato'?.85:id==='lettuce'?1.04:1),a=assets[id];
  const y=204-slot*144*.071-width*a.bounds.height/a.bounds.width/2;
  return{x:r.x+offX+180*scale,y:r.y+offY+y*scale,size:width*512/464*scale};
 }
 async function flyImage(url,start,end,fromSize=54){
  const im=new Image();im.src=url;im.className='motion-object';im.style.cssText='left:'+(start.x-fromSize/2)+'px;top:'+(start.y-fromSize/2)+'px;width:'+fromSize+'px;height:'+fromSize+'px';document.body.append(im);
  const dx=end.x-start.x,dy=end.y-start.y;
  try{await run(im,[{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+dx*.45+'px,'+(dy*.5-32)+'px) scale('+((1+end.size/fromSize)/2)+')',offset:.5,opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale('+end.size/fromSize+')',opacity:1}],290)}finally{im.remove()}
 }
 const customer=document.querySelector('.customer'),ticket=document.querySelector('.mini');
 async function arrive(){
  phase('approaching');state.busy=true;render();customer.style.opacity='1';ticket.style.opacity='0';
  await run(customer,[{transform:'translateX(-35px)',opacity:0},{transform:'translateX(0)',opacity:1}],450);
  phase('ordering');ticket.style.opacity='1';await run(ticket,[{transform:'scale(.8) translateY(8px)',opacity:0},{transform:'scale(1) translateY(0)',opacity:1}],230);
  phase('waiting');state.busy=false;render();hint('Начни с нижней булочки. Фри и колу можно добавить сразу.');window.motionReady=true;
 }
 take=async function(id,source){
  if(state.busy||state.served)return;
  const extra=id==='fries_ready'?'fries':id==='cola_ready'?'cola':null;
  let error='';
  if(extra&&state[extra])return;
  if(!extra&&(!recipe.includes(id)||state.burger))error='Этот ингредиент не нужен для заказа';
  else if(!extra&&state.added.includes(id))error='Этот слой уже добавлен';
  else if(!extra&&id!=='bun_bottom'&&!state.added.includes('bun_bottom'))error='Сначала положи нижнюю булочку';
  else if(id==='bun_top'&&state.added.length<6)error='Сначала добавь всю начинку';
  if(error){hint(error,true);await run(source,[{transform:'translateX(0)'},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],160);return}
  const a=rect(source),start={x:a.x+a.width/2,y:a.y+a.height/2};
  state.busy=true;phase(extra?'placing-side':'adding-layer');render();
  let end;if(extra){const r=rect(el('slot-'+extra));end={x:r.x+r.width/2,y:r.y+r.height/2,size:55}}else end=landing(id,[...state.added,id]);
  await flyImage(assets[id].url,start,end);
  if(extra)state[extra]=true;else state.added.push(id);
  render();
  const target=extra?el('slot-'+extra):el('board');
  await run(target,[{transform:'scale(1)'},{transform:'scale(1.025,.975)',offset:.5},{transform:'scale(1)'}],110);
  state.busy=false;phase(state.added.length===7&&!state.burger?'dish-ready':'waiting');render();
  hint(state.added.length===7&&!state.burger?'Готово — нажми на бургер, чтобы поставить на поднос':extra?'Порция на подносе':'Добавлено: '+names[id]);
 };
 el('quick-fries').onclick=()=>take('fries_ready',el('quick-fries'));
 el('quick-cola').onclick=()=>take('cola_ready',el('quick-cola'));
 el('undo').onclick=async()=>{
  if(state.busy||state.burger||!state.added.length)return;
  const id=state.added.at(-1),from=landing(id,state.added),target=el('tiles').querySelector('[data-ingredient="'+id+'"]'),r=rect(target);
  state.busy=true;state.added.pop();render();phase('undoing');
  await flyImage(assets[id].url,from,{x:r.x+r.width/2,y:r.y+r.height/2,size:54},from.size);
  state.busy=false;phase('waiting');render();hint('Последний ингредиент возвращён');
 };
 async function put(){
  if(state.busy||state.burger||state.added.length!==7)return;
  state.busy=true;phase('transferring');render();
  const r=rect(el('board')),s=rect(el('slot-burger')),im=new Image();im.src=el('board').toDataURL();im.className='motion-transfer';im.style.cssText='left:'+r.x+'px;top:'+r.y+'px;width:'+r.width+'px;height:'+r.height+'px';document.body.append(im);el('board').style.visibility='hidden';
  const dx=s.x+s.width/2-r.x-r.width/2,dy=s.y+s.height/2-r.y-r.height/2;
  try{await run(im,[{transform:'translate(0,0) scale(1)'},{transform:'translate('+dx+'px,'+dy+'px) scale(.36)'}],340)}finally{im.remove();el('board').style.visibility='visible'}
  state.burger=true;state.busy=false;phase('on-tray');render();await run(el('slot-burger'),[{transform:'scale(.95)'},{transform:'scale(1)'}],100);hint(state.fries&&state.cola?'Весь заказ готов — нажми на поднос':'Добавь недостающие фри или колу');
 }
 el('put').onclick=put;el('board').onclick=put;el('board').setAttribute('aria-label','Готовый бургер — поставить на поднос');
 async function serve(){
  if(state.busy)return;
  if(state.served){Object.assign(state,{added:[],burger:false,fries:false,cola:false,tab:'burger',served:false});await arrive();return}
  if(!(state.burger&&state.fries&&state.cola)){hint('Сначала добавь все три порции',true);return}
  state.busy=true;phase('delivering');render();
  const tray=document.querySelector('.tray'),r=rect(tray),to=rect(customer),copy=tray.cloneNode(true);copy.classList.add('motion-tray');copy.removeAttribute('id');copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
  copy.style.cssText='left:'+r.x+'px;top:'+r.y+'px;width:'+r.width+'px;height:'+r.height+'px';
  const src=tray.querySelector('canvas'),dst=copy.querySelector('canvas');dst.getContext('2d').drawImage(src,0,0);
  document.body.append(copy);tray.style.visibility='hidden';
  try{await run(copy,[{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+(to.x+to.width/2-r.x-r.width/2)+'px,'+(to.y+to.height/2-r.y-r.height/2)+'px) scale(.42)',opacity:.25}],480)}finally{copy.remove();tray.style.visibility='visible'}
  state.served=true;phase('thanking');render();hint('Спасибо! Всё правильно!');
  await run(el('anna-portrait'),[{transform:'translateY(0)'},{transform:'translateY(4px)',offset:.5},{transform:'translateY(0)'}],360);
  phase('leaving');await run(customer,[{transform:'translateX(0)',opacity:1},{transform:'translateX(40px)',opacity:0}],430);customer.style.opacity='0';
  phase('complete');state.busy=false;render();hint('Заказ выдан. Это один полный цикл обслуживания.');
 }
 el('serve').onclick=serve;document.querySelector('.tray').onclick=()=>{if(!state.served)serve()};
 document.querySelector('.footer').textContent='Анимационный этюд · один заказ, не полная игра';
 await arrive();
})();
