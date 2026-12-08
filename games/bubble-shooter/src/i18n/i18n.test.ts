import { it,expect } from 'vitest';import ru from './ru.json';import uz from './uz.json';import { t } from './index';
it('has matching nonempty dictionaries and substitutions',()=>{
  expect(Object.keys(ru).sort()).toEqual(Object.keys(uz).sort());
  for(const key of Object.keys(ru) as (keyof typeof ru)[]){expect(uz[key].length).toBeGreaterThan(0);expect((ru[key].match(/\{\w+\}/g)??[]).sort()).toEqual((uz[key].match(/\{\w+\}/g)??[]).sort());}
  expect(t('uz','game.level',{n:2})).toBe('Bosqich 2');expect(ru['sound.on']).toBeTruthy();expect(uz['sound.off']).toBeTruthy();
});
