import { startPilot } from '@gamewingo/game-pilot';
import { engine } from './core/world';
import ru from './i18n/ru.json';
import uz from './i18n/uz.json';
startPilot({ slug: 'count-run', handle: '__countRun', engine, ru, uz });
