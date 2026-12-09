import {createBridge} from '@gamewingo/game-bridge';
import {preferredLocale} from '@gamewingo/game-ui';
/** hosted — пришёл INIT от приложения: выход в каталог делает само приложение. */
export const runtime={bridge:createBridge(),locale:preferredLocale(),sessionId:'food-burger-local',hosted:false};
/** Итог смены: Game кладёт в registry, GameOver показывает. */
export type ShiftResult={level:number;stars:number;hearts:number;maxHearts:number;mistakes:number;burnt:number;lost:number};
