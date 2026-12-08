/** These are simplified assembly recipes made from prepared food, not cooking instructions. */
export type Theme='burger'|'pizza'|'plov'|'lagman';
export type Localized={ru:string;uz:string};
export interface Ingredient{id:string;name:Localized;kind:'ingredient'|'prepared'|'vessel';asset:string}
const food=(id:string,ru:string,uz:string,kind:Ingredient['kind']='ingredient'):Ingredient=>({id,name:{ru,uz},kind,asset:id+'.webp'});
export const INGREDIENTS:readonly Ingredient[]=[
 food('bun_bottom','Нижняя булочка','Pastki bulochka'),food('bun_top','Верхняя булочка','Ustki bulochka'),food('beef_patty','Готовая котлета','Tayyor kotlet'),food('cheese_slice','Ломтик сыра','Pishloq boʻlagi'),food('lettuce','Лист салата','Salat bargi'),food('tomato','Ломтик помидора','Pomidor boʻlagi'),food('cucumber','Ломтик огурца','Bodring boʻlagi'),food('tomato_sauce','Томатный соус','Pomidor sousi'),food('mayo','Белый соус','Oq sous'),food('fries_ready','Порция фри','Fri kartoshka','prepared'),food('cola_ready','Стакан колы','Bir stakan kola','prepared'),food('serving_tray','Поднос','Patnis','vessel'),
 food('pizza_base','Основа пиццы','Pitsa asosi'),food('mozzarella','Сыр для пиццы','Pitsa uchun pishloq'),food('mushrooms','Готовые грибы','Tayyor qoʻziqorin'),food('chicken','Готовая курица','Tayyor tovuq goʻshti'),food('pepper','Сладкий перец','Shirin qalampir'),food('water_ready','Вода','Suv','prepared'),food('juice_ready','Сок','Sharbat','prepared'),food('pizza_board','Доска для пиццы','Pitsa taxtasi','vessel'),
 food('plov_rice','Готовый рис с морковью','Sabzili tayyor guruch'),food('plov_meat','Готовое мясо','Tayyor goʻsht'),food('chickpeas','Готовый нут','Tayyor noʻxat'),food('onion','Лук','Piyoz'),food('basil','Базилик','Rayhon'),food('herbs','Зелень','Koʻkatlar'),food('uzbek_plate','Узбекская тарелка','Oʻzbekcha lagan','vessel'),food('salad_bowl','Миска для салата','Salat kosasi','vessel'),food('tea_ready','Зелёный чай','Koʻk choy','prepared'),food('lemon','Ломтик лимона','Limon boʻlagi'),
 food('noodles','Готовая лапша','Tayyor ugra'),food('lagman_gravy','Готовая подлива с мясом и овощами','Goʻsht va sabzavotli tayyor qayla'),food('grilled_skewer','Готовый шашлык','Tayyor shashlik'),food('flatbread_ready','Лепёшка','Non','prepared'),food('compote_ready','Компот','Kompot','prepared'),food('lagman_bowl','Коса для лагмана','Lagʻmon kosasi','vessel'),
];
export interface Recipe{id:string;theme:Theme;name:Localized;layers:readonly string[];vessel?:string;assembly:'stack'|'pizza'|'plate'|'bowl'|'ready';unlock:number}
const recipe=(id:string,theme:Theme,ru:string,uz:string,layers:string[],assembly:Recipe['assembly'],unlock:number,vessel?:string):Recipe=>({id,theme,name:{ru,uz},layers,assembly,unlock,...(vessel?{vessel}:{})});
export const RECIPES:readonly Recipe[]=[
 recipe('burger_classic','burger','Классический бургер','Klassik burger',['bun_bottom','tomato_sauce','beef_patty','lettuce','tomato','bun_top'],'stack',1),
 recipe('burger_cheese','burger','Чизбургер','Pishloqli burger',['bun_bottom','tomato_sauce','beef_patty','cheese_slice','lettuce','tomato','bun_top'],'stack',3),
 recipe('burger_double','burger','Двойной бургер','Ikki qavatli burger',['bun_bottom','mayo','beef_patty','cheese_slice','beef_patty','cheese_slice','lettuce','bun_top'],'stack',9),
 recipe('burger_vegetable','burger','Овощной бургер','Sabzavotli burger',['bun_bottom','mayo','lettuce','tomato','cucumber','bun_top'],'stack',13),
 recipe('burger_fries','burger','Картофель фри','Fri kartoshka',['fries_ready'],'ready',5),recipe('burger_cola','burger','Кола','Kola',['cola_ready'],'ready',7),
 recipe('pizza_cheese','pizza','Сырная пицца','Pishloqli pitsa',['pizza_base','tomato_sauce','mozzarella'],'pizza',1,'pizza_board'),
 recipe('pizza_mushroom','pizza','Грибная пицца','Qoʻziqorinli pitsa',['pizza_base','tomato_sauce','mozzarella','mushrooms'],'pizza',3,'pizza_board'),
 recipe('pizza_chicken','pizza','Пицца с курицей','Tovuqli pitsa',['pizza_base','tomato_sauce','mozzarella','chicken','pepper'],'pizza',9,'pizza_board'),
 recipe('pizza_vegetable','pizza','Овощная пицца','Sabzavotli pitsa',['pizza_base','tomato_sauce','mozzarella','tomato','pepper'],'pizza',13,'pizza_board'),
 recipe('pizza_water','pizza','Вода','Suv',['water_ready'],'ready',5),recipe('pizza_juice','pizza','Сок','Sharbat',['juice_ready'],'ready',7),
 recipe('plov_classic','plov','Плов','Osh',['plov_rice','plov_meat'],'plate',1,'uzbek_plate'),recipe('plov_chickpea','plov','Плов с нутом','Noʻxatli osh',['plov_rice','plov_meat','chickpeas'],'plate',3,'uzbek_plate'),
 recipe('plov_achichuk','plov','Ачичук','Achchiq-chuchuk',['tomato','onion','basil'],'bowl',5,'salad_bowl'),recipe('plov_salad','plov','Салат из овощей','Sabzavotli salat',['tomato','cucumber','herbs'],'bowl',9,'salad_bowl'),
 recipe('plov_tea','plov','Зелёный чай','Koʻk choy',['tea_ready'],'ready',7),recipe('plov_lemon_tea','plov','Чай с лимоном','Limonli choy',['tea_ready','lemon'],'ready',13),
 recipe('lagman_classic','lagman','Лагман','Lagʻmon',['noodles','lagman_gravy'],'bowl',1,'lagman_bowl'),recipe('lagman_herbs','lagman','Лагман с зеленью','Koʻkatli lagʻmon',['noodles','lagman_gravy','herbs'],'bowl',3,'lagman_bowl'),
 recipe('lagman_skewers','lagman','Порция шашлыка','Bir porsiya shashlik',['grilled_skewer','grilled_skewer'],'plate',5,'uzbek_plate'),recipe('lagman_flatbread','lagman','Лепёшка','Non',['flatbread_ready'],'ready',7),
 recipe('lagman_compote','lagman','Компот','Kompot',['compote_ready'],'ready',9),recipe('lagman_tea','lagman','Зелёный чай','Koʻk choy',['tea_ready'],'ready',13),
];
export function getRecipe(id:string){const r=RECIPES.find(r=>r.id===id);if(!r)throw Error('Unknown recipe: '+id);return r}
export function requirements(recipe:Recipe):Record<string,number>{const counts:Record<string,number>={};for(const id of recipe.layers)counts[id]=(counts[id]||0)+1;return counts}
