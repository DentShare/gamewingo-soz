import type {Localized} from './pictures';
export interface LearningStory {prompt:Localized;success:Localized;targets:Array<{x:number;y:number;r:number}>}
export const STORIES:Record<string,LearningStory>={
 'sunny-day':{prompt:{ru:'Найди солнышко и разбуди цветы',uz:'Quyoshni top va gullarni uygʻot'},success:{ru:'Это солнце! Оно даёт свет и тепло.',uz:'Bu quyosh! U yorugʻlik va issiqlik beradi.'},targets:[{x:78,y:22,r:15}]},
 'apple-tree':{prompt:{ru:'Собери два яблока с земли',uz:'Yerdagi ikkita olmani yigʻ'},success:{ru:'Одно, два! Два яблока в корзинке.',uz:'Bir, ikki! Savatda ikkita olma.'},targets:[{x:24,y:76,r:9},{x:72,y:78,r:9}]},
 'little-boat':{prompt:{ru:'Найди белый парус',uz:'Oq yelkanni top'},success:{ru:'Парус похож на треугольник. Ветер помогает кораблю плыть.',uz:'Yelkan uchburchakka oʻxshaydi. Shamol kemaga suzishga yordam beradi.'},targets:[{x:59,y:54,r:12}]},
 'snowman':{prompt:{ru:'Найди морковку — нос снеговика',uz:'Sabzini — qorboboning burnini top'},success:{ru:'Это морковь! Овощ оранжевого цвета.',uz:'Bu sabzi! U toʻq sariq rangli sabzavot.'},targets:[{x:48,y:32,r:9}]},
 aquarium:{prompt:{ru:'Найди маленькую рыбку',uz:'Kichkina baliqchani top'},success:{ru:'Маленькая рыбка плавает ниже большой. Рыбы живут в воде.',uz:'Kichkina baliqcha kattasidan pastroqda suzadi. Baliqlar suvda yashaydi.'},targets:[{x:68,y:62,r:12}]},
};
export function hitStory(story:LearningStory,x:number,y:number,collected:readonly number[]){return story.targets.findIndex((p,i)=>!collected.includes(i)&&Math.hypot(p.x-x,p.y-y)<=p.r)}
