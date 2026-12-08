import { startPilot } from '@gamewingo/game-pilot';
import { engine } from './core/world';
import ru from './i18n/ru.json';
import uz from './i18n/uz.json';
startPilot({ canvas: true, review: true, slug: 'shell-jump', handle: '__shellJump', engine, ru, uz });
