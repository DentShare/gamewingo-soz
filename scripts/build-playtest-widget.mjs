import {readdirSync,readFileSync,writeFileSync,existsSync,mkdirSync,copyFileSync,statSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {AGE_GROUPS} from '../hub/age-groups.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=resolve(process.argv[2]||join(root,'output/widget-preview'));
if(out===root||out===resolve(root,'..'))throw Error('Choose a dedicated output directory');
const manifest=JSON.parse(readFileSync(join(root,'games/manifest.json'),'utf8')).games;
const extra={
 'shadow-match':['under6','kids'],'animal-homes':['under6','kids'],'shape-builder':['under6','kids'],
 'meteor-cannon':['age6to9','arcade'],
 'brick-breaker':['age6to9','arcade'],'bubble-shooter':['age6to9','puzzle'],'differences':['under6','kids'],'paths':['age6to9','puzzle'],'penalties':['age6to9','sport'],'spiral':['age6to9','arcade'],'knife-throw':['age10to13','arcade'],'rope-swing':['age10to13','arcade'],
 'token-football':['age10to13','sport'],'smile-care':['under6','kids'],'shell-jump':['age6to9','arcade'],'fruit-slice':['age6to9','arcade'],'count-run':['age6to9','learn'],'jewel-match':['age6to9','puzzle'],'hill-drive':['age10to13','arcade'],'sheep-lanes':['age10to13','arcade']};
const categories={sport:['tap-hoops'],kids:['sorting','counting','jigsaw'],learn:['soz','quiz','sums'],arcade:['tanks','block-drop','stack','flyer','targets','snake']};
const slugs=readdirSync(join(root,'games')).filter(id=>existsSync(join(root,'games',id,'package.json')));
const games=slugs.map(id=>{const old=manifest.find(g=>g.gameId===id),x=extra[id];if(!old&&!x)throw Error(`Unclassified game ${id}`);const title=old?.title||Object.fromEntries(['ru','uz'].map(l=>[l,JSON.parse(readFileSync(join(root,'games',id,'src/i18n',l+'.json'),'utf8'))['app.title']]));return {id,title,age:x?.[0]||AGE_GROUPS.find(a=>a.games.includes(id)).id,category:x?.[1]||Object.entries(categories).find(([,ids])=>ids.includes(id))?.[0]||'puzzle',new:!!x,icon:existsSync(join(root,'hub/icons',id+'.svg'))}});
const featured=['meteor-cannon','token-football','shell-jump','hill-drive','sheep-lanes','rope-swing'];games.sort((a,b)=>(featured.includes(a.id)?featured.indexOf(a.id):-1+100)-(featured.includes(b.id)?featured.indexOf(b.id):-1+100)||Number(b.new)-Number(a.new)||a.title.ru.localeCompare(b.title.ru,'ru'));
function copy(from,to){if(statSync(from).isDirectory()){mkdirSync(to,{recursive:true});for(const file of readdirSync(from))copy(join(from,file),join(to,file))}else copyFileSync(from,to)}
mkdirSync(out,{recursive:true});for(const g of games){const dist=join(root,'games',g.id,'dist');if(!existsSync(join(dist,'index.html')))throw Error(`Missing build ${g.id}`);copy(dist,join(out,g.id))}
copy(join(root,'hub/icons'),join(out,'icons'));copy(join(root,'hub/covers'),join(out,'covers'));copy(join(root,'hub-preview'),out);
copy(join(root,'hub/age-icons.mjs'),join(out,'age-icons.mjs'));
writeFileSync(join(out,'catalog.js'),`export const games = ${JSON.stringify(games,null,2)};\n`);
writeFileSync(join(out,'vercel.json'),JSON.stringify({framework:null,buildCommand:'',installCommand:'',outputDirectory:'.',trailingSlash:true,headers:[{source:'/(.*)',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]}]},null,2));
console.log(`Widget: ${games.length} games → ${out}`);
