import assert from 'node:assert/strict';
import {readFileSync,cpSync,mkdirSync,existsSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
const root=resolve('.'),stage=join(root,'output/main-cover-release'),live='https://gamewingo-soz.vercel.app',staticRoot=join(root,'output/main-cover-deploy/.vercel/output/static');
const toyOnly=process.argv.includes('--toys-only'),homeOnly=process.argv.includes('--homes-only'),spriteOnly=toyOnly||homeOnly||process.argv.includes('--sprites-only'),changed=toyOnly?['shape-builder','sorting','counting']:homeOnly?['animal-homes']:spriteOnly?['shadow-match','animal-homes']:['jigsaw','shadow-match','animal-homes','shape-builder'];
const old=JSON.parse(readFileSync(join(staticRoot,'manifest.json'),'utf8'));
const norm=s=>s.replaceAll('\r\n','\n').trim(),assets=s=>[...s.matchAll(/(?:src|href)="([^"\s]*assets\/[^"\s]+)"/g)].map(m=>m[1]).sort();
const home=await fetch(live+'/');assert.ok(home.ok);assert.equal(norm(await home.text()),norm(readFileSync(join(staticRoot,'index.html'),'utf8')),'Production hub changed: refresh baseline before publishing');
for(const {gameId:id} of old.games){const response=await fetch(live+'/'+id+'/');assert.ok(response.ok,id);assert.deepEqual(assets(await response.text()),assets(readFileSync(join(staticRoot,id,'index.html'),'utf8')),id+' changed online');}
writeFileSync(join(root,'output/kids-release-preservation.json'),JSON.stringify({checkedAt:new Date().toISOString(),baseline:old.games.map(g=>g.gameId),changed,added:changed.filter(id=>!old.games.some(g=>g.gameId===id))},null,2));
for(const slug of changed){const source=join(root,'games',slug,'dist');assert.ok(existsSync(join(source,'index.html')),slug);mkdirSync(join(stage,'games',slug),{recursive:true});cpSync(source,join(stage,'games',slug,'dist'),{recursive:true});}
if(!spriteOnly)for(const file of ['hub/index.html','hub/age-groups.mjs','hub/age-icons.mjs','hub/age-navigation.css','games/manifest.json','scripts/build-catalog.mjs'])cpSync(join(root,file),join(stage,file));
for(const slug of toyOnly?['shape-builder']:spriteOnly?changed:['shadow-match','animal-homes','shape-builder'])cpSync(join(root,'hub/covers',slug+'.webp'),join(stage,'hub/covers',slug+'.webp'));
console.log('Verified current production baseline; staged only '+changed.join(', ')+'.');
