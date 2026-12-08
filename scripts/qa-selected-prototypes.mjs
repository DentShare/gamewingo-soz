import {spawn} from 'node:child_process';
import {get} from 'node:http';
import {startQaGame,stopQaGame} from './qa-runtime.mjs';
const servers=[];
let started=!process.argv[2],completed=0;
process.env.WINGO_QA_PORT_OFFSET='4800';
const responds=port=>new Promise(resolve=>{const req=get(`http://127.0.0.1:${port}`,res=>{res.resume();resolve(res.statusCode===200)});req.on('error',()=>resolve(false));req.setTimeout(1000,()=>{req.destroy();resolve(false)})});
const run=file=>new Promise((resolve,reject)=>{
 const child=spawn(process.execPath,[file],{stdio:'inherit',windowsHide:true});
 child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error(`${file}: exit ${code}`)));
});
try{
 for(const [slug,port] of [['paths',4190],['penalties',4191],['spiral',4192],['knife-throw',4193],['rope-swing',4194]]){
  const server=startQaGame(process.cwd(),slug,port+4800);servers.push(server);
  let ready=false;
  for(let i=0;i<60;i++){if(server.exitCode!==null)throw Error(`Could not start ${slug}`);if(await responds(port+4800)){ready=true;break}await new Promise(r=>setTimeout(r,250))}
  if(!ready)throw Error(`Server timeout ${slug}`);
 }
 for(const file of ['games/paths/scripts/qa.mjs','games/penalties/scripts/qa.mjs','games/spiral/scripts/qa.mjs','games/knife-throw/scripts/qa.mjs','scripts/qa-visual-polish.mjs','scripts/qa-spiral-motion.mjs','scripts/qa-rope-chapters.mjs','scripts/qa-meteor-feedback.mjs','scripts/qa-football-tactics.mjs','scripts/qa-sheep-tactics.mjs']){
  if(!started&&file!==process.argv[2])continue;
  started=true;console.log(`CHECK ${file}`);await run(file);completed++;
 }
 if(!completed)throw Error('Unknown browser scenario');
 console.log(`PASS: ${completed} browser regression scripts completed`);
}finally{await Promise.all(servers.map(stopQaGame))}
