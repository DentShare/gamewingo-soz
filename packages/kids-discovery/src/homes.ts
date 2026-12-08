/** Home sprites are imported only by animal-homes, keeping other builds unchanged. */
export const HOME_SPRITES:Record<string,string>={
 kennel:new URL('../assets/homes/kennel.webp',import.meta.url).href,
 nest:new URL('../assets/homes/nest.webp',import.meta.url).href,
 hive:new URL('../assets/homes/hive.webp',import.meta.url).href,
 aquarium:new URL('../assets/homes/aquarium.webp',import.meta.url).href,
 pond:new URL('../assets/homes/pond.webp',import.meta.url).href,
 burrow:new URL('../assets/homes/burrow.webp',import.meta.url).href,
};
