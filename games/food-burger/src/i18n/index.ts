import ru from './ru.json';
import uz from './uz.json';

/** Словари бургерной: плоские ключи с префиксами (station.N, hint.*, ladder.*, kitchen.*). */
type Dict = typeof ru;
type Lang = 'ru' | 'uz';
const DICTS: Record<Lang, Dict> = { ru, uz };

function group(prefix: string, d: Dict): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(d)) if (k.startsWith(prefix)) out[k.slice(prefix.length)] = v;
  return out;
}
function plain(d: Dict): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(d)) if (!k.includes('.')) out[k] = v;
  return out;
}
function build<T>(make: (d: Dict) => Record<string, string>): Record<Lang, T> {
  return { ru: make(DICTS.ru) as T, uz: make(DICTS.uz) as T };
}

type Plain<P extends string> = { [K in keyof Dict as K extends `${P}${infer R}` ? R : never]: string };
type Top = { [K in keyof Dict as K extends `${string}.${string}` ? never : K]: string };

export const strings = build<Top>(plain);
export const stationNames: Record<Lang, string[]> = {
  ru: Object.values(group('station.', DICTS.ru)),
  uz: Object.values(group('station.', DICTS.uz)),
};
export const assemblyHints = build<Plain<'hint.'>>((d) => group('hint.', d));
export const ladderStrings = build<Plain<'ladder.'>>((d) => group('ladder.', d));
/** Оборудование кухни, терпение клиентов и итог смены по сердечкам. */
export const kitchenStrings = build<Plain<'kitchen.'>>((d) => group('kitchen.', d));
