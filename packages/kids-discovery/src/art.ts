import type {Scene,GameObjects} from 'phaser';
import {C} from '@gamewingo/game-ui';
import {paintToyShape} from './toys';
export const mix=(a:number,b:number,t:number)=>[16,8,0].reduce((c,s)=>c|(Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t)<<s),0);
export const PALETTE=[C.primary,C.accent,C.gold,mix(C.accent,C.surface,.35),mix(C.primary,C.surface,.45)];
type G=GameObjects.Graphics;
function ellipse(g:G,x:number,y:number,w:number,h:number,c:number){g.fillStyle(mix(c,C.ink,.12)).fillEllipse(x,y+2,w,h);g.fillStyle(c).fillEllipse(x,y,w,h);g.fillStyle(C.surface,.25).fillEllipse(x-w*.14,y-h*.2,w*.45,h*.22)}
function poly(g:G,points:number[],c:number){g.fillStyle(c).beginPath().moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);g.closePath().fillPath()}
function eye(g:G,x:number,y:number,r=4){g.fillStyle(C.surface).fillCircle(x,y,r);g.fillStyle(C.ink).fillCircle(x+1,y,r*.45);g.fillStyle(C.surface).fillCircle(x+1.5,y-1,r*.18)}
function animal(g:G,kind:string){
 const color=kind==='rabbit'?mix(C.gold,C.surface,.68):kind==='cat'?mix(C.primary,C.gold,.4):C.accent;
 if(kind==='fish'){
  poly(g,[34,64,12,40,12,88],C.accent);ellipse(g,69,64,75,51,C.primary);
  poly(g,[64,42,77,24,84,44],C.gold);eye(g,91,56,6);return;
 }
 if(kind==='bee'){
  ellipse(g,50,39,27,37,mix(C.accent,C.surface,.7));ellipse(g,77,38,27,37,mix(C.accent,C.surface,.6));ellipse(g,64,72,70,45,C.gold);
  for(const x of [48,64,80])g.fillStyle(C.ink).fillRoundedRect(x-3,53,6,35,3);
  ellipse(g,99,67,31,31,C.gold);eye(g,105,62);g.lineStyle(3,C.ink).lineBetween(101,52,105,43);return;
 }
 if(kind==='bird'){
  ellipse(g,59,73,69,55,C.accent);ellipse(g,48,75,35,29,mix(C.accent,C.surface,.35));ellipse(g,83,46,42,42,C.primary);
  poly(g,[101,47,119,54,101,59],C.gold);eye(g,90,42);poly(g,[31,66,12,52,18,80],C.accent);
  g.lineStyle(4,C.gold).lineBetween(53,99,49,111).lineBetween(72,99,76,111);return;
 }
 if(kind==='frog'){
  ellipse(g,64,81,78,46,C.accent);ellipse(g,64,56,80,49,mix(C.success,C.accent,.5));
  ellipse(g,38,37,25,28,C.accent);ellipse(g,90,37,25,28,C.accent);eye(g,38,35,8);eye(g,90,35,8);
  g.lineStyle(3,C.accentDark).beginPath().arc(64,58,19,0,Math.PI).strokePath();return;
 }
 for(const x of [38,77])g.fillStyle(C.accentDark).fillRoundedRect(x,83,12,26,5);
 ellipse(g,57,74,71,53,color);ellipse(g,84,52,52,51,color);
 if(kind==='rabbit'){
  ellipse(g,73,21,15,42,color);ellipse(g,93,18,15,43,color);
  ellipse(g,73,19,6,26,mix(C.primary,C.surface,.6));ellipse(g,93,16,6,26,mix(C.primary,C.surface,.6));
  ellipse(g,23,70,20,20,C.surface);
 }else if(kind==='cat'){
  poly(g,[62,39,62,12,83,30],color);poly(g,[88,29,107,12,107,42],color);
  g.lineStyle(12,color).beginPath().arc(22,61,15,Math.PI*.6,Math.PI*1.8).strokePath();
 }else{
  ellipse(g,64,48,22,46,mix(C.primary,C.gold,.35));ellipse(g,108,48,22,46,mix(C.primary,C.gold,.35));
  g.lineStyle(10,color).lineBetween(27,60,13,43);
 }
 eye(g,78,47);eye(g,97,47);ellipse(g,88,65,31,18,mix(color,C.surface,.45));
 g.fillStyle(C.ink).fillCircle(88,60,3);g.lineStyle(1.7,C.accentDark).lineBetween(88,64,85,69).lineBetween(88,64,92,69);
}
function home(g:G,kind:string){
 g.fillStyle(mix(C.accent,C.surface,.88)).fillRoundedRect(6,11,116,105,20);
 g.fillStyle(mix(C.success,C.surface,.65)).fillEllipse(64,103,111,26);
 if(kind==='kennel'){
  g.fillStyle(mix(C.primary,C.surface,.3)).fillRoundedRect(26,49,78,57,8);poly(g,[17,54,65,16,112,54],C.primary);
  g.fillStyle(C.accentDark).fillRoundedRect(49,68,32,39,15);g.fillStyle(C.gold).fillCircle(65,42,8);
 }else if(kind==='nest'){
  g.lineStyle(12,mix(C.gold,C.primary,.35)).lineBetween(12,85,112,85).lineBetween(84,85,113,54);
  ellipse(g,59,70,79,31,C.gold);g.lineStyle(3,mix(C.gold,C.ink,.25));for(let i=0;i<6;i++)g.lineBetween(25+i*12,68,40+i*10,83);
  for(const x of [43,61,79])ellipse(g,x,58,18,25,C.surface);
 }else if(kind==='hive'){
  for(let i=0;i<4;i++)ellipse(g,64,40+i*17,40+i*17,28,C.gold);
  ellipse(g,71,80,20,25,C.accentDark);g.lineStyle(4,mix(C.gold,C.ink,.2)).lineBetween(20,102,109,102);
 }else if(kind==='aquarium'){
  g.fillStyle(C.accentDark).fillRoundedRect(15,27,98,79,9);g.fillStyle(mix(C.accent,C.surface,.35)).fillRoundedRect(20,32,88,68,7);
  for(const x of [30,92])g.lineStyle(5,C.success).lineBetween(x,94,x+5,67).lineBetween(x,80,x-5,70);
  for(const [x,y] of [[48,53],[69,44],[89,54]])g.lineStyle(2,C.surface,.7).strokeCircle(x,y,5);
  ellipse(g,61,79,30,17,C.primary);poly(g,[47,78,36,69,36,87],C.primary);
 }else if(kind==='pond'){
  ellipse(g,64,72,108,66,C.accent);ellipse(g,64,68,98,55,mix(C.accent,C.surface,.38));
  ellipse(g,44,79,36,16,C.success);g.fillStyle(C.gold).fillCircle(84,63,7);g.lineStyle(4,C.accentDark).lineBetween(24,62,21,33);
 }else{
  ellipse(g,64,76,101,64,mix(C.gold,C.primary,.3));ellipse(g,67,86,42,38,C.accentDark);
  for(const x of [24,99])g.lineStyle(4,C.success).lineBetween(x,71,x-3,48).lineBetween(x,67,x+6,54);
 }
}
export function drawArt(g:G,kind:string){
 g.fillStyle(C.ink,.07).fillEllipse(64,110,95,10);
 if(['cat','dog','rabbit','bird','fish','bee','frog'].includes(kind)){animal(g,kind);return}
 if(['kennel','nest','hive','aquarium','pond','burrow'].includes(kind)){home(g,kind);return}
 if(kind==='apple'||kind==='pear'){
  ellipse(g,48,73,53,65,C.primary);ellipse(g,79,73,53,65,C.primary);
  if(kind==='pear')ellipse(g,64,48,34,48,C.gold);
  g.lineStyle(7,C.accentDark).lineBetween(64,46,68,24);ellipse(g,83,31,31,16,C.success);
 }else if(kind==='car'){
  g.fillStyle(C.primary).fillRoundedRect(13,57,105,38,15);g.fillStyle(C.primary).fillRoundedRect(36,31,60,47,15);
  g.fillStyle(mix(C.accent,C.surface,.5)).fillRoundedRect(43,38,45,28,8);for(const x of [37,96]){ellipse(g,x,96,27,27,C.accentDark);ellipse(g,x,96,12,12,C.gold)}
 }else if(kind==='boat'){
  poly(g,[12,81,118,81,97,108,35,108],C.accent);g.lineStyle(5,C.accentDark).lineBetween(64,18,64,85);
  poly(g,[58,21,58,73,17,73],C.primary);poly(g,[70,36,105,73,70,73],C.gold);
 }else if(kind==='tree'){
  g.fillStyle(C.accentDark).fillRoundedRect(56,54,17,56,5);for(const [x,y,r] of [[64,40,28],[39,62,25],[88,61,25]])ellipse(g,x,y,r*2,r*2,C.accent);
  for(const [x,y] of [[45,52],[79,40],[87,68]])ellipse(g,x,y,13,13,C.primary);
 }else{
  g.lineStyle(7,C.accent).lineBetween(64,60,64,110);ellipse(g,81,87,30,15,C.accent);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;ellipse(g,64+Math.cos(a)*25,49+Math.sin(a)*25,28,28,mix(C.primary,C.surface,.35))}ellipse(g,64,49,30,30,C.gold);
 }
}
export function ensureArt(scene:Scene,kind:string,shadow=false):string {
 const key=`discovery-${kind}${shadow?'-shadow':''}`;if(scene.textures.exists(key))return key;
 if(shadow){
  const source=ensureArt(scene,kind),canvas=scene.textures.createCanvas(key,512,512)!;
  canvas.context.drawImage(scene.textures.get(source).getSourceImage() as CanvasImageSource,0,0,512,512);
  canvas.context.globalCompositeOperation='source-in';canvas.context.fillStyle=`#${C.accentDark.toString(16).padStart(6,'0')}`;canvas.context.fillRect(0,0,512,512);canvas.context.globalCompositeOperation='source-over';canvas.refresh();
 }else{const g=scene.make.graphics({},false);g.scaleCanvas(4,4);drawArt(g,kind);g.generateTexture(key,512,512);g.destroy()}
 return key;
}
export function shapeArt(g:G,kind:string,size:number,colour:number){
 paintToyShape(g,kind,size,colour);
}
