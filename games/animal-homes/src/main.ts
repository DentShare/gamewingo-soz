import {startDiscovery} from '@gamewingo/kids-discovery';
import {CHARACTER_SPRITES} from '@gamewingo/kids-discovery/sprites';
import {HOME_SPRITES} from '@gamewingo/kids-discovery/homes';
import ru from './i18n/ru.json';
import uz from './i18n/uz.json';
startDiscovery('animal-homes','homes',{ru:ru['app.title'],uz:uz['app.title']},{...CHARACTER_SPRITES,...HOME_SPRITES});
