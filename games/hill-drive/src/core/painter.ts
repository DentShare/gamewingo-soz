import type {GameObjects} from 'phaser';
import {C,circle,line,polygon,mix} from '@gamewingo/game-pilot/art';
import {height,LEVELS,type World} from './world';

export function draw(g:GameObjects.Graphics,s:World){
 const theme=LEVELS[s.level-1].theme,sky=mix(theme===0?C.accent:theme===1?C.gold:C.accentDark,C.surface,theme===2?.75:.89);
 g.fillStyle(sky,1).fillRoundedRect(0,0,360,472,18);
 g.fillStyle(C.gold,.35).fillCircle(290,116,26);
 for(let i=0;i<5;i++){const x=((i*135-s.camera*.12)%650+650)%650-80;g.fillStyle(C.surface,.7).fillEllipse(x,115+i%2*28,75,14);}
 for(let layer=0;layer<2;layer++){
  const pts=[{x:-10,y:390}];for(let x=-10;x<=375;x+=12)pts.push({x,y:230+layer*44-Math.sin((x+s.camera*(.15+layer*.15))/90+layer)*30});pts.push({x:375,y:390});polygon(g,pts,mix(theme===1?C.gold:C.accent,C.surface,.8-layer*.12));
 }
 const points=[];for(let x=-12;x<=372;x+=6)points.push({x,y:height(s,x+s.camera)});
 polygon(g,[{x:-12,y:391},...points,{x:372,y:391}],mix(theme===1?C.gold:C.primary,C.surface,.66));
 for(let i=1;i<points.length;i++)line(g,points[i-1].x,points[i-1].y,points[i].x,points[i].y,theme===1?mix(C.gold,C.ink,.2):C.success,6);
 for(let wx=Math.floor(s.camera/70)*70;wx<s.camera+400;wx+=70){g.fillStyle(C.ink,.06).fillEllipse(wx-s.camera,height(s,wx)+20,18,6);}
 const cfg=LEVELS[s.level-1];
 if(cfg.mud>0)for(let wx=cfg.mud-65;wx<cfg.mud+65;wx+=6)line(g,wx-s.camera,height(s,wx)+1,wx+6-s.camera,height(s,wx+6)+1,mix(C.gold,C.ink,.55),7,.6);
 if(cfg.ramp>0){const x=cfg.ramp-100-s.camera,y=height(s,cfg.ramp-100);if(x>-30&&x<380){line(g,x,y,x,y-35,C.accentDark,2);polygon(g,[{x,y:y-53},{x:x-11,y:y-33},{x:x+11,y:y-33}],C.gold);line(g,x-5,y-38,x+5,y-44,C.ink,2);}}
 for(let wx=400;wx<s.finish-100;wx+=400){const x=wx-s.camera,y=height(s,wx);if(x< -30||x>390)continue;line(g,x,y,x,y-45,C.accentDark,2);polygon(g,[{x,y:y-45},{x:x+20,y:y-40},{x,y:y-31}],wx<=s.checkpoint?C.accent:C.surface);}
 for(const [i,wx] of s.coins.entries()){
  if(s.taken.includes(i))continue;const x=wx-s.camera,y=height(s,wx)-32+Math.sin(s.clockMs/250+i)*2;if(x< -20||x>380)continue;
  g.fillStyle(C.ink,.12).fillEllipse(x,y+24,20,5);g.fillStyle(C.primary,1).fillRoundedRect(x-8,y-12,16,22,3);line(g,x-3,y-15,x+4,y-15,C.accentDark,3);line(g,x-4,y-5,x+4,y+3,C.surface,2);line(g,x+4,y-5,x-4,y+3,C.surface,2);
 }
 for(const p of s.dust){const t=p.age/.6;g.fillStyle(C.surface,(1-t)*.4).fillCircle(p.x-s.camera-t*15,p.y-t*12,3+t*8);}
 const x=s.x-s.camera,y=s.y+s.suspension,cos=Math.cos(s.angle),sin=Math.sin(s.angle),p=(a:number,b:number)=>({x:x+a*cos-b*sin,y:y+a*sin+b*cos});
 g.fillStyle(C.ink,.12).fillEllipse(x,height(s,s.x)-2,68,9);
 for(const dx of [-24,24]){
  const hub=p(dx,8),w=p(dx,15-s.suspension);if(s.grounded)w.y=height(s,s.x+dx)-13;
  line(g,hub.x,hub.y,w.x,w.y,C.accentDark,4);line(g,hub.x-3,hub.y+1,w.x+3,w.y-1,C.surface,1);
  circle(g,w.x,w.y,13,C.ink);g.lineStyle(2,C.surface,.65).strokeCircle(w.x,w.y,8);
  for(let n=0;n<4;n++){const a=s.wheelAngle+n*Math.PI/2;line(g,w.x,w.y,w.x+Math.cos(a)*7,w.y+Math.sin(a)*7,C.surface,2,.8);}circle(g,w.x,w.y,3,C.accent);
 }
 polygon(g,[p(-36,-4),p(-26,-21),p(10,-21),p(27,-5),p(36,-3),p(36,10),p(-36,10)],C.primary);
 polygon(g,[p(-36,4),p(36,4),p(36,10),p(-36,10)],mix(C.primary,C.ink,.2));
 polygon(g,[p(-21,-18),p(6,-18),p(19,-5),p(-21,-5)],mix(C.accent,C.surface,.65));
 const a=p(-8,-18),b=p(-8,-5);line(g,a.x,a.y,b.x,b.y,C.surface,2,.8);
 const driver=p(2,-10);circle(g,driver.x,driver.y,5,C.chipBg);
 const lamp=p(33,-1);circle(g,lamp.x,lamp.y,3,C.gold);
 const bumper=p(35,8),back=p(-37,8);line(g,bumper.x-4,bumper.y,bumper.x+4,bumper.y,C.accentDark,4);line(g,back.x-3,back.y,back.x+3,back.y,C.accentDark,4);
 const fx=s.finish-s.camera,fy=height(s,s.finish);if(fx>-40&&fx<400){line(g,fx,fy,fx,fy-70,C.accentDark,3);for(let row=0;row<3;row++)for(let col=0;col<4;col++)g.fillStyle((row+col)%2?C.ink:C.surface,1).fillRect(fx+col*7,fy-70+row*7,7,7);}
 g.fillStyle(C.surface,.85).fillRoundedRect(12,10,336,39,12);g.fillStyle(C.ink,.1).fillRoundedRect(110,22,115,12,6);g.fillStyle(s.fuel<20?C.danger:C.accent,1).fillRoundedRect(110,22,115*s.fuel/100,12,6);
 g.fillStyle(C.bg,1).fillRect(0,390,360,82);
 for(const [cx,pressed,color] of [[86,s.throttle<0,C.accent],[274,s.throttle>0,C.primary]] as const){g.fillStyle(C.ink,.15).fillRoundedRect(cx-62,404,125,62,14);g.fillStyle(color,1).fillRoundedRect(cx-62,pressed?404:399,125,60,14);for(let i=0;i<3;i++)line(g,cx-15+i*15,pressed?412:407,cx-15+i*15,pressed?419:414,C.surface,2,.5);}
 if(s.recovery>0)g.fillStyle(C.surface,.22).fillRoundedRect(0,90,360,300,12);
}
