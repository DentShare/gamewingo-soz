import {describe,it,expect} from 'vitest';
import {guideForSlot,isPlainFragment} from './pieceGuides';
describe('readable puzzle landmarks',()=>{
 it('gives every cell in the largest board a distinct shape/colour pair',()=>{
  expect(new Set(Array.from({length:20},(_,i)=>JSON.stringify(guideForSlot(i)))).size).toBe(20);
 });
 it('recognises plain sky/snow and leaves detailed fragments alone',()=>{
  const plain=new Uint8ClampedArray(400);plain.fill(240);expect(isPlainFragment(plain)).toBe(true);
  const detail=new Uint8ClampedArray(400);for(let i=0;i<400;i+=4){detail[i]=(i*3)%256;detail[i+1]=(i*7)%256;detail[i+2]=(i*11)%256;detail[i+3]=255}
  expect(isPlainFragment(detail)).toBe(false);
 });
});
