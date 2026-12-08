import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';

// Extract the already optimized, approved gallery. No browser or generation.
if(!process.argv[2])throw Error('Usage: node scripts/prepare-hub-covers.mjs <approved-gallery.html>');
const html=readFileSync(resolve(process.argv[2]),'utf8');
const json=html.match(/^\s*const games=(\[.*\]);\s*$/m)?.[1];
if(!json)throw Error('Approved cover data not found');
const covers=JSON.parse(json),out=resolve('hub/covers');
const slugs=readdirSync('games').filter(id=>existsSync(join('games',id,'package.json'))).sort();
if(covers.length!==slugs.length||new Set(covers.map(c=>c.slug)).size!==slugs.length)throw Error('Incomplete or duplicate cover set');
mkdirSync(out,{recursive:true});let bytes=0;
for(const slug of slugs){
 const cover=covers.find(c=>c.slug===slug);
 if(!cover||!/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(cover.image))throw Error(`Invalid cover ${slug}`);
 const data=Buffer.from(cover.image.split(',')[1],'base64');
 if(data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WEBP')throw Error(`Invalid WebP ${slug}`);
 writeFileSync(join(out,slug+'.webp'),data);bytes+=data.length;
}
console.log(`${slugs.length} approved 480px covers; ${Math.round(bytes/1024)} KiB total`);
