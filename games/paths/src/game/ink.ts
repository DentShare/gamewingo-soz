import { connected, endpoint, same, type Board, type Cell } from '../core/board';
export type Point={x:number;y:number};
export type InkLine={points:Point[];length:number;targetLength:number;alpha:number;visible:boolean;pulse:number;connected:boolean};
const distance=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.y-a.y);
const lerp=(a:Point,b:Point,t:number):Point=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
export const pathLength=(p:Point[])=>p.slice(1).reduce((n,c,i)=>n+distance(p[i],c),0);
/** One filled ribbon avoids translucent overlap/seams between Phaser stroke segments. */
export function ribbon(points:Point[],width:number):Point[]{
 if(points.length<2)return[];const half=width/2,left:Point[]=[],right:Point[]=[];
 for(let i=0;i<points.length;i++){
  const before=points[Math.max(0,i-1)],after=points[Math.min(points.length-1,i+1)],dx=after.x-before.x,dy=after.y-before.y,d=Math.hypot(dx,dy)||1;
  const nx=-dy/d,ny=dx/d;left.push({x:points[i].x+nx*half,y:points[i].y+ny*half});right.push({x:points[i].x-nx*half,y:points[i].y-ny*half});
 }
 const out=[...left],last=points[points.length-1],endAngle=Math.atan2(left[left.length-1].y-last.y,left[left.length-1].x-last.x);
 for(let i=1;i<=10;i++){const a=endAngle-Math.PI*i/10;out.push({x:last.x+Math.cos(a)*half,y:last.y+Math.sin(a)*half});}
 out.push(...right.reverse());const first=points[0],startAngle=Math.atan2(right[right.length-1].y-first.y,right[right.length-1].x-first.x);
 // right was reversed above, so its final point is the original first right edge.
 for(let i=1;i<=10;i++){const a=startAngle-Math.PI*i/10;out.push({x:first.x+Math.cos(a)*half,y:first.y+Math.sin(a)*half});}
 return out;
}
/** Rounded elbows remain inside occupied cells; curves cannot cut across a foreign cell. */
export function roundedPath(points:Point[],radius:number):Point[]{
 if(points.length<3)return points.map(p=>({...p}));
 const out:Point[]=[points[0]];
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1],ab=distance(a,b),bc=distance(b,c);
  if(ab<.01||bc<.01)continue;
  const cross=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);
  if(Math.abs(cross)<.01){out.push(b);continue;}
  const r=Math.min(radius,ab*.45,bc*.45),start=lerp(b,a,r/ab),end=lerp(b,c,r/bc);out.push(start);
  for(let j=1;j<=6;j++){const t=j/6,u=1-t;out.push({x:u*u*start.x+2*u*t*b.x+t*t*end.x,y:u*u*start.y+2*u*t*b.y+t*t*end.y});}
 }
 out.push(points[points.length-1]);return out;
}
export function trimPath(points:Point[],length:number):Point[]{
 if(!points.length)return[];const out=[points[0]];let left=Math.max(0,length);
 for(let i=1;i<points.length;i++){const d=distance(points[i-1],points[i]);if(left<d){if(d>0)out.push(lerp(points[i-1],points[i],left/d));break;}out.push(points[i]);left-=d;}return out;
}
/** Cosmetic sub-cell tip; moves and collisions stay strictly grid-based. */
export function gesturePoints(s:Board,cursor:Point|null,width=352):Point[]{
 const g=s.gesture;if(!g)return[];const cell=width/s.size,toPoint=(c:Cell)=>({x:(c.x+.5)*cell,y:(c.y+.5)*cell});
 const points=g.draft.map(toPoint),last=points[points.length-1];if(!cursor||connected(s,g.id,g.draft))return points;
 const raw={x:cursor.x*cell,y:cursor.y*cell};
 if(points.length>1){const prev=points[points.length-2],dx=last.x-prev.x,dy=last.y-prev.y,progress=((raw.x-prev.x)*dx+(raw.y-prev.y)*dy)/(cell*cell),perpendicular=Math.abs(dx?raw.y-last.y:raw.x-last.x);if(progress<1&&perpendicular<cell*.24){points[points.length-1]=lerp(prev,last,Math.max(.5,progress));return points;}}
 const dx=raw.x-last.x,dy=raw.y-last.y,horizontal=Math.abs(dx)>=Math.abs(dy),sign=Math.sign(horizontal?dx:dy);if(!sign)return points;
 const lastCell=g.draft[g.draft.length-1],next={x:lastCell.x+(horizontal?sign:0),y:lastCell.y+(horizontal?0:sign)},owner=endpoint(s,next);
 const blocked=next.x<0||next.y<0||next.x>=s.size||next.y>=s.size||(owner>=0&&owner!==g.id)||s.paths.some((p,id)=>id!==g.id&&p.some(c=>same(c,next)));if(blocked)return points;
 const amount=Math.min(cell*.49,Math.abs(horizontal?dx:dy));if(amount>.1)points.push({x:last.x+(horizontal?sign*amount:0),y:last.y+(horizontal?0:sign*amount)});return points;
}
/** Presentation clock is advanced only while the scene is unpaused. */
export class InkAnimation{
 lines:InkLine[]=[];
 sync(s:Board,cursor:Point|null){
  const cell=352/s.size;
  this.lines=s.pairs.map(p=>{
   const points=s.gesture?.id===p.id?gesturePoints(s,cursor):s.paths[p.id].map(c=>({x:(c.x+.5)*cell,y:(c.y+.5)*cell}));
   const line=this.lines[p.id]??{points:[],length:0,targetLength:0,alpha:0,visible:false,pulse:0,connected:false};
   const done=connected(s,p.id,s.gesture?.id===p.id?s.gesture.draft:s.paths[p.id]);if(done&&!line.connected)line.pulse=1;
   line.connected=done;line.visible=points.length>1;if(line.visible){line.points=roundedPath(points,cell*.22);line.targetLength=pathLength(line.points);}return line;
  });
 }
 advance(delta:number,reduced=false){
  const dt=Number.isFinite(delta)?Math.max(0,Math.min(64,delta)):0;
  for(const line of this.lines){
   if(reduced){line.length=line.targetLength;line.alpha=line.visible?1:0;line.pulse=0;continue;}
   const gap=line.targetLength-line.length;line.length+=gap*(1-Math.exp(-dt/38));if(Math.abs(gap)<.4)line.length=line.targetLength;
   line.alpha+=(Number(line.visible)-line.alpha)*(1-Math.exp(-dt/55));if(line.alpha<.005)line.alpha=0;line.pulse=Math.max(0,line.pulse-dt/260);
  }
 }
 reset(s:Board){this.lines=[];this.sync(s,null);this.advance(0,true);}
 get settled(){return this.lines.every(l=>!l.visible||Math.abs(l.targetLength-l.length)<1);}
}
