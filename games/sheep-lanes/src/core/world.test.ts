import { contract } from '../../../../packages/game-pilot/src/test-support';
import { engine } from './world';
import ru from '../i18n/ru.json';
import uz from '../i18n/uz.json';
contract('sheep-lanes', engine, ru, uz);
