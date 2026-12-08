/** Empty sky/snow pieces receive a small, unique shape-and-colour landmark. */
export function isPlainFragment(pixels:Uint8ClampedArray):boolean {
 const colours=new Set<number>();
 for(let i=0;i<pixels.length;i+=16){
  colours.add((pixels[i]>>5)*64+(pixels[i+1]>>5)*8+(pixels[i+2]>>5));
  if(colours.size>6)return false;
 }
 return true;
}
export function guideForSlot(slot:number){
 return {shape:slot%5,colour:['#CC653F','#297D72','#476FA8','#9B5180'][Math.floor(slot/5)%4]};
}
export function drawPieceLandmark(ctx:CanvasRenderingContext2D,slot:number,x:number,y:number,size:number){
 const {shape,colour}=guideForSlot(slot),r=size/2;
 ctx.save();ctx.translate(x,y);ctx.fillStyle=colour;ctx.strokeStyle=colour;ctx.lineWidth=2;
 ctx.beginPath();
 if(shape===0){for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,d=i%2?r*.45:r;ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d)}ctx.closePath();ctx.fill()}
 else if(shape===1){ctx.ellipse(0,0,r*.55,r,-.5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFFFFF';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-r*.3,r*.6);ctx.lineTo(r*.3,-r*.6);ctx.stroke()}
 else if(shape===2){for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ctx.moveTo(Math.cos(a)*r*.6+r*.4,Math.sin(a)*r*.6);ctx.arc(Math.cos(a)*r*.6,Math.sin(a)*r*.6,r*.4,0,Math.PI*2)}ctx.fill();ctx.fillStyle='#FFE4A5';ctx.beginPath();ctx.arc(0,0,r*.3,0,Math.PI*2);ctx.fill()}
 else if(shape===3){ctx.moveTo(0,-r);ctx.lineTo(r*.7,0);ctx.lineTo(0,r);ctx.lineTo(-r*.7,0);ctx.closePath();ctx.fill()}
 else{ctx.lineWidth=Math.max(2,size*.18);ctx.arc(0,0,r*.7,0,Math.PI*2);ctx.stroke()}
 ctx.restore();
}
