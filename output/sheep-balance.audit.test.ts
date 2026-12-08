import {it,expect} from 'vitest';
import {writeFileSync} from 'node:fs';
import {create,deploy,engine,TYPES,type World} from '../games/sheep-lanes/src/core/world';
import {advance} from '../packages/game-pilot/src/core';

const policies=['idle','one-lane','cycle','defend','flank-free','scout','ram','mixed'] as const;
type Policy=typeof policies[number];
const median=(v:number[])=>{const a=v.slice().sort((a,b)=>a-b);return a.length?a[Math.floor(a.length/2)]:null};
const results:any[]=[];
const seedStart=Number(process.env.SHEEP_AUDIT_START||1),seedCount=Number(process.env.SHEEP_AUDIT_SEEDS||5);
function trial(level:number,policy:Policy,reaction:number,seed:number){
 const s=create(level);let state=seed*9157+level*37,turn=0,next=0,firstCoin:number|null=null,firstBuy:number|null=null,scouts=0,rams=0,rejected=0;
 const rng=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const fixed=Math.floor(rng()*3);
 for(let tick=0;tick<6500&&!s.ended;tick++){
  const now=tick*.02;
  if(now>=next){
   next=now+reaction*(.8+rng()*.4);
   if(policy!=='idle'||turn===0){
    let weight=1;
    if(policy==='scout'&&s.coins>=3)weight=2;
    if(policy==='ram'&&s.coins>=5)weight=3;
    if(policy==='mixed')weight=s.coins>=5?3:s.coins>=3?2:1;
    const threat=(lane:number)=>s.sheep.filter(q=>q.lane===lane).reduce((v,q)=>v+(q.team===1?TYPES[q.weight-1].force*2:-.3),0)+(s.nextLane===lane?1:0);
    const lanes=[0,1,2].map(lane=>({lane,risk:threat(lane),tie:rng()}));
    if(policy==='one-lane'||policy==='idle')lanes.sort((a,b)=>Number(b.lane===fixed)-Number(a.lane===fixed));
    else if(policy==='cycle')lanes.sort((a,b)=>((a.lane-turn+3000)%3)-((b.lane-turn+3000)%3));
    else if(policy==='defend')lanes.sort((a,b)=>Number(b.lane===s.nextLane)-Number(a.lane===s.nextLane)||a.tie-b.tie);
    else lanes.sort((a,b)=>(policy==='ram'&&weight===3?b.risk-a.risk:a.risk-b.risk)||a.tie-b.tie);
    const candidates=(policy==='one-lane'||policy==='idle'||policy==='defend')?lanes.slice(0,1):lanes;
    const target=candidates.find(v=>!s.sheep.some(q=>q.lane===v.lane&&Math.abs(q.x-24)<36));
    if(target&&s.cooldown<=0&&(weight!==1||s.freeCooldown<=0)){
     if(deploy(s,target.lane,0,weight)){
      if(weight===2)scouts++;if(weight===3)rams++;
      if(weight>1&&firstBuy===null)firstBuy=now;
     }else rejected++;
    }
   }
   turn++;
  }
  advance(engine,s,20);
  if(s.earned>0&&firstCoin===null)firstCoin=now;
  if(tick%25===0){
   expect(s.coins).toBe(s.earned-s.spent);expect(s.coins).toBeGreaterThanOrEqual(0);
   expect(s.sheep.every(q=>Number.isFinite(q.x+q.vx))).toBe(true);expect(s.sheep.length).toBeLessThan(45);
  }
 }
 expect(s.ended,`${policy}/${level}/${reaction}/${seed}`).not.toBeNull();
 return {level,policy,reaction,seed,result:s.ended,seconds:+(s.elapsedMs/1000).toFixed(2),goals:s.goals,against:s.against,earned:s.earned,spent:s.spent,remaining:s.coins,scouts,rams,firstCoin,firstBuy,rejected};
}
it('audits scripted tactics without changing rules, wallets, enemy waves or resources',()=>{
 for(const policy of policies)for(const reaction of [.4,1.2,2.4])for(let level=1;level<=15;level++)for(let seed=seedStart;seed<seedStart+seedCount;seed++)results.push(trial(level,policy,reaction,seed));
 const groups=[];
 for(const policy of policies)for(const reaction of [.4,1.2,2.4])for(const band of [1,6,11]){
  const rows=results.filter(r=>r.policy===policy&&r.reaction===reaction&&r.level>=band&&r.level<band+5);
  groups.push({policy,reaction,levels:`${band}–${band+4}`,matches:rows.length,wins:rows.filter(r=>r.result==='win').length,losses:rows.filter(r=>r.result==='lose').length,timeouts:rows.filter(r=>r.result==='time').length,medianSeconds:median(rows.map(r=>r.seconds)),meanErrors:+(rows.reduce((n,r)=>n+r.against,0)/rows.length).toFixed(2),purchaseMatches:rows.filter(r=>r.firstBuy!==null).length,medianFirstCoin:median(rows.filter(r=>r.firstCoin!==null).map(r=>r.firstCoin)),medianFirstBuy:median(rows.filter(r=>r.firstBuy!==null).map(r=>r.firstBuy)),meanSpent:+(rows.reduce((n,r)=>n+r.spent,0)/rows.length).toFixed(2)});
 }
 const report={note:`Scripted controllers, not measured human win rates. Only legal deploy calls; no resource injection, enemy changes, or score overrides. ${seedCount} decision seeds per condition, starting at ${seedStart}; reaction jitter ±20%.`,matches:results.length,groups,results};
 writeFileSync(seedStart===1&&seedCount===5?'output/sheep-balance-audit.json':'output/sheep-balance-holdout.json',JSON.stringify(report,null,2));
 console.log('AUDIT_MATCHES',results.length);
 for(const row of groups.filter(r=>r.reaction===1.2))console.log(JSON.stringify(row));
},120000);
