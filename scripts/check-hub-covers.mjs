import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';

const slugs=readdirSync('games').filter(s=>existsSync(join('games',s,'package.json')));
const roots=['hub','output/widget-cover-preview'];let bytes=0;
for(const root of roots){
 for(const slug of slugs){
  const path=join(root,'covers',slug+'.webp'),data=readFileSync(path);
  assert.equal(data.toString('ascii',0,4),'RIFF',path);
  assert.equal(data.toString('ascii',8,12),'WEBP',path);
  assert.ok(data.length<40*1024,`Cover too large: ${path}`);
  if(root==='hub')bytes+=statSync(path).size;
 }
}
assert.ok(bytes<500*1024,'Cover set exceeds 500 KiB');
const main=readFileSync('hub/index.html','utf8');
for(const match of main.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(match[1].trim()){
 const result=spawnSync(process.execPath,['--check','--input-type=module'],{input:match[1],encoding:'utf8',windowsHide:true});
 assert.equal(result.status,0,result.stderr||result.error?.message);
}
assert.ok(main.includes('covers/${id}.webp'));
assert.ok(main.includes("ru: 'Тетрис'"));
const preview=readFileSync('output/widget-cover-preview/index.html','utf8');
assert.ok(preview.includes('href="covers.css"'));
const catalog=readFileSync('output/widget-cover-preview/catalog.js','utf8');
const games=JSON.parse(catalog.replace('export const games = ','').trim().replace(/;$/,''));
assert.equal(games.length,slugs.length);
assert.equal(games.find(g=>g.id==='block-drop').title.ru,'Тетрис');
assert.equal(games.find(g=>g.id==='block-drop').title.uz,'Tetris');
console.log(`PASS: ${slugs.length} covers in both hubs; ${Math.round(bytes/1024)} KiB; JS syntax, catalog names and stylesheet links`);
