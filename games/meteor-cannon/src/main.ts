import {startPilot} from '@gamewingo/game-pilot';
import {engine} from './core/world';
import {feedback} from './core/feedback';
import ru from './i18n/ru.json';
import uz from './i18n/uz.json';
startPilot({canvas:true,review:true,soundControl:true,feedback,slug:'meteor-cannon',handle:'__meteorCannon',engine,ru,uz});
