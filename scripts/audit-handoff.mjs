import {execFileSync} from 'node:child_process';
import {readFileSync,statSync} from 'node:fs';
const paths=[...new Set(execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard'],{encoding:'utf8',maxBuffer:16*1024*1024}).split('\0').filter(Boolean))];
const rules=[
 ['private-key',/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
 ['github-token',/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
 ['aws-access-key',/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
 ['provider-secret',/\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/],
 ['slack-token',/\bxox[baprs]-[A-Za-z0-9-]{24,}\b/],
 ['jwt-literal',/\beyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\b/],
 ['database-url',/\bpostgres(?:ql)?:\/\/[^\s:@/]+:[^\s@/]{4,}@/],
];
let totalBytes=0,textFiles=0;const findings=[],large=[];
for(const path of paths){
 let stat;try{stat=statSync(path)}catch{continue}if(!stat.isFile())continue;totalBytes+=stat.size;
 if(stat.size>=50*1024*1024)large.push({path,bytes:stat.size});
 if(/(?:^|\/)(?:\.env(?:\..*)?|credentials(?:\.json)?|id_rsa|id_ed25519)$/.test(path)&&!/(?:example|sample|template)/i.test(path))findings.push({path,rule:'sensitive-filename'});
 if(stat.size>12*1024*1024)continue;
 const bytes=readFileSync(path);if(bytes.subarray(0,4096).includes(0)||/\.(?:png|jpe?g|gif|webp|ico|woff2?|ttf|mp3|ogg|wav|zip|tar|original|pdf)$/i.test(path))continue;
 textFiles++;const text=bytes.toString('utf8');
 for(const [rule,pattern] of rules){const match=pattern.exec(text);if(match)findings.push({path,rule,line:text.slice(0,match.index).split('\n').length})}
}
console.log(JSON.stringify({candidateFiles:paths.length,totalBytes,textFiles,large,findings},null,2));
if(findings.length||large.some(f=>f.bytes>=100*1024*1024))process.exitCode=1;
