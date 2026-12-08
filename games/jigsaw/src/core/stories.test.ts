import {describe,it,expect} from 'vitest';
import {STORIES,hitStory} from './stories';
import {PICTURES} from './pictures';
describe('five educational stories',()=>{it('has five existing pictures and RU/UZ instructions',()=>{expect(Object.keys(STORIES)).toHaveLength(5);for(const [id,s] of Object.entries(STORIES)){expect(PICTURES.some(p=>p.id===id)).toBe(true);expect(s.prompt.ru).not.toBe(s.prompt.uz);expect(s.success.ru).not.toBe(s.success.uz)}});for(const [id,s] of Object.entries(STORIES))it(id+' has distinct clickable objects and rejects repeat',()=>{const selected:number[]=[];expect(hitStory(s,0,0,selected)).toBe(-1);for(let i=0;i<s.targets.length;i++){const p=s.targets[i];expect(hitStory(s,p.x,p.y,selected)).toBe(i);selected.push(i);expect(hitStory(s,p.x,p.y,selected)).toBe(-1)}})});
