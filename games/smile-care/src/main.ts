import { startPilot } from '@gamewingo/game-pilot';
import { engine } from './core/world';
import ru from './i18n/ru.json';
import uz from './i18n/uz.json';
startPilot({ slug: 'smile-care', handle: '__smileCare', engine, ru, uz, canvas:true });
