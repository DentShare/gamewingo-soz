import type {Sheep} from './world';

/** Presentation only: no timers, randomness, or mutations of the simulation. */
export function sheepPose(q:Sheep,clockMs:number,animated=true){
 const speed=Math.min(1,Math.abs(q.vx)/45),t=clockMs/1000;
 const phase=t*(q.weight===2?15:q.weight===3?7.5:10.5)+q.id*1.73;
 const gait=animated?Math.sin(phase):0;
 const effort=q.contact?(q.weight===3?.085:.055):0;
 const breath=animated?Math.sin(t*2.6+q.id)*.012:0;
 return {
  lift:animated?(q.contact?Math.sin(phase*1.6)*.45:-Math.abs(gait)*(q.weight===2?3:1.8)*speed):0,
  stride:gait*(q.contact?1.2:4.3*speed),
  sx:1+effort-breath,sy:1-effort+breath,
  blink:animated&&(t+q.id*.87)%4.7>4.53,
  ear:animated?Math.sin(t*3+q.id)*1.4:0,
  scarf:animated?Math.sin(phase*.75)*(1+speed*2):0,
  spawn:animated?1-.4*(1-Math.min(1,Math.max(0,q.age)/.28))**3:1,
 };
}
