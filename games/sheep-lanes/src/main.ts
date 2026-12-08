import { startPilot } from '@gamewingo/game-pilot';
import { engine } from './core/world';
import ru from './i18n/ru.json';
import uz from './i18n/uz.json';
startPilot({ canvas: true, review: true, soundControl:true, slug: 'sheep-lanes', handle: '__sheepLanes', engine, ru, uz,
 menuNote:locale=>(locale==='uz'?uz:ru)['sheep.balance'],
 resultNotice:(s,locale)=>(locale==='uz'?uz:ru)['sheep.summary'].replace('{earned}',String(s.earned)).replace('{spent}',String(s.spent)).replace('{balance}',String(s.coins))
});
