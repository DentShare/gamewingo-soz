import {startDiscovery} from '@gamewingo/kids-discovery';
import {CHARACTER_SPRITES} from '@gamewingo/kids-discovery/sprites';
import ru from './i18n/ru.json';
import uz from './i18n/uz.json';
startDiscovery('shadow-match','shadow',{ru:ru['app.title'],uz:uz['app.title']},CHARACTER_SPRITES);
