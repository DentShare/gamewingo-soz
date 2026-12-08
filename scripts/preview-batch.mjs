import {createServer} from 'node:http';
import {readFileSync,createReadStream,existsSync} from 'node:fs';
import {join,dirname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {startQaGame,stopQaGame} from './qa-runtime.mjs';
export const GAMES=[['token-football',4195],['smile-care',4196],['shell-jump',4197],['fruit-slice',4198],['count-run',4199],['jewel-match',4200],['hill-drive',4201],['sheep-lanes',4202]];
// 4190 is a browser/Fetch restricted port; use 4204 for the old Paths pilot.
export const PREVIOUS=[['brick-breaker',4187],['bubble-shooter',4188],['differences',4189],['paths',4204],['penalties',4191],['spiral',4192],['knife-throw',4193],['rope-swing',4194]];
const previousOnly=process.argv.includes('--previous-only');
const root=join(dirname(fileURLToPath(import.meta.url)),'..'),owned=[];
for(const [slug,port] of previousOnly?PREVIOUS:[...PREVIOUS,...GAMES]){let up=false;try{up=(await fetch(`http://127.0.0.1:${port}/`)).ok;}catch{}if(!up){const child=startQaGame(root,slug,port);owned.push(child);child.on('exit',code=>{if(code)console.error(`${slug}: dev server exited ${code}`);});}console.log(`${slug}: http://127.0.0.1:${port}/`);}
const imageRoot=resolve(root,'output/playwright/batch-pilots');
const server=createServer((req,res)=>{const url=new URL(req.url,'http://127.0.0.1:4203');if(url.pathname==='/'||url.pathname==='/index.html'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(readFileSync(join(root,'output/batch-pilots/index.html')));return;}
 if(url.pathname.startsWith('/screenshots/')){const file=resolve(imageRoot,decodeURIComponent(url.pathname.slice('/screenshots/'.length)));if(file.startsWith(imageRoot+sep)&&file.endsWith('.png')&&existsSync(file)){res.setHeader('Content-Type','image/png');createReadStream(file).pipe(res);return;}}res.statusCode=404;res.end('Not found');});
if(!previousOnly)server.listen(4203,'127.0.0.1',()=>console.log('Gallery: http://127.0.0.1:4203/'));
async function close(){if(server.listening)server.close();await Promise.all(owned.map(stopQaGame));process.exit(0);}process.once('SIGINT',close);process.once('SIGTERM',close);
