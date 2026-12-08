import {cpSync,mkdirSync,existsSync,readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
const root=resolve('.'),stage=resolve(process.argv[2]||'output/main-cover-release');
if(!stage.startsWith(join(root,'output')+'\\')&&!stage.startsWith(join(root,'output')+'/'))throw Error('Use a dedicated output staging directory');
if(!existsSync(join(stage,'games/block-drop/dist/index.html')))throw Error('Missing preserved production baseline');
const ids=['paths','penalties','spiral','knife-throw','meteor-cannon','token-football','sheep-lanes','rope-swing'];
for(const id of ids){
 const source=join(root,'games',id,'dist');if(!existsSync(join(source,'index.html')))throw Error(`Missing build ${id}`);
 mkdirSync(join(stage,'games',id),{recursive:true});cpSync(source,join(stage,'games',id,'dist'),{recursive:true});
}
for(const file of ['hub/index.html','hub/age-groups.mjs','hub/age-icons.mjs','hub/age-navigation.css','games/manifest.json','scripts/build-catalog.mjs'])cpSync(join(root,file),join(stage,file));
console.log(`Staged ${ids.length} new games without replacing the original 18 builds; manifest: ${JSON.parse(readFileSync(join(stage,'games/manifest.json'),'utf8')).games.length}`);
