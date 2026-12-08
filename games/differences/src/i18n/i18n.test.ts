import {it,expect} from 'vitest';import ru from './ru.json';import uz from './uz.json';import {t} from './index';
it('keeps localized dictionaries and sound labels in parity',()=>{
  expect(Object.keys(ru).sort()).toEqual(Object.keys(uz).sort());for(const key of Object.keys(ru) as (keyof typeof ru)[]){expect(uz[key].length).toBeGreaterThan(0);expect((ru[key].match(/\{\w+\}/g)??[]).sort()).toEqual((uz[key].match(/\{\w+\}/g)??[]).sort());}
  expect(ru['sound.on']).toBeTruthy();expect(uz['sound.off']).toBeTruthy();expect(t('uz','pause.summary',{n:1,found:2,total:3})).toContain('2 / 3');
});
