import { startPilot } from '@gamewingo/game-pilot';
import { engine,create } from './core/world';
import {localFootballCoins,settleLocalFootball} from '@gamewingo/game-progress';
import ru from './i18n/ru.json';
import uz from './i18n/uz.json';
startPilot({ canvas: true, review: true, slug: 'token-football', handle: '__tokenFootball', engine, ru, uz,
 localMatch:{
  create:()=>({...create(1,true),durationLimitMs:300000}),
  balance:()=>localFootballCoins().join(' / '),
  result:(world,locale)=>{
   const d=locale==='uz'?uz:ru,winner=world.goals>=world.target?0:world.against>=world.target?1:null;
   const reward=settleLocalFootball(world,winner);
   return {title:winner===null?d['local.time']:d['local.winner'].replace('{n}',String(winner+1)),
    details:world.goals+' : '+world.against+'\n'+d['local.reward'].replace('{a}',String(reward[0])).replace('{b}',String(reward[1])),
    notice:winner===null?d['local.noReward']:d['local.notice']};
  }
 }
});
