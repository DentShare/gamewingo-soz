import {createRequire} from 'node:module';
import {copyFileSync,mkdirSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const sharp=require(process.env.SHARP_PATH||'C:/Users/User/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const root=fileURLToPath(new URL('../../../',import.meta.url)),out=fileURLToPath(new URL('../public/art/',import.meta.url));
mkdirSync(out,{recursive:true});
const sources=[
  ['fox','E:/Боты/Claude/GameWingo/output/game-options-2026-10-14/.build/assets/Differences.png'],
  ['rabbit','C:/Users/User/.codex/generated_images/01a0d2d0-ec16-7802-a494-c7c0c750c298/exec-bfabceb5-9605-4130-8b64-f16772acdae8.png'],
  ['bear','C:/Users/User/.codex/generated_images/01a0d2d0-ec16-7802-a494-c7c0c750c298/exec-b496fc5d-b622-43f9-b7f4-aaeda5563cb2.png'],
];
for(const [id,source] of sources){
  const saved=root+`output/differences-art/${id}-source.png`;copyFileSync(source,saved);
  const meta=await sharp(source).metadata(),half=Math.floor(meta.height/2);
  const crops=id==='fox'?[{left:16,top:201,width:594,height:846},{left:645,top:201,width:594,height:846}]
    :[{left:0,top:0,width:meta.width,height:half},{left:0,top:half,width:meta.width,height:half}];
  for(const [i,crop] of crops.entries()){
    const path=out+`${id}-${i?'alt':'base'}.webp`;
    await sharp(source).extract(crop).resize(704,448,{fit:'fill'}).webp({quality:73}).toFile(path);
    console.log(`${id} ${i?'alt':'base'}: ${Math.round(statSync(path).size/1024)} KiB, 704x448`);
  }
}
