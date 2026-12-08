export type Mode='shadow'|'homes'|'builder';
export const TOTAL=60;
export const OBJECTS=['cat','dog','rabbit','bird','fish','bee','apple','pear','car','boat','flower','tree'] as const;
export const HOMES=[['dog','kennel'],['bird','nest'],['bee','hive'],['fish','aquarium'],['frog','pond'],['rabbit','burrow']] as const;
export const SHAPES=['square','triangle','circle','bar'] as const;
export interface Part {id:string;kind:string;x:number;y:number;colour:number;size:number}
export interface Level {n:number;mode:Mode;chapter:number;theme:string;choices:string[];queue:string[];parts:Part[];seed:number}
export interface World {level:Level;index:number;placed:string[];mistakes:number;hint:boolean;done:boolean}
const themes=['garden','farm','sea','city','forest','toys'];
const layouts:Record<string,Array<[string,number,number,number,number]>>={
 house:[['square',200,344,0,84],['triangle',200,275,1,105],['tall',200,370,2,40],['square',178,330,3,20],['square',222,330,4,20]],
 boat:[['bar',200,370,0,112],['tall',200,327,2,72],['triangle',172,313,1,74],['triangle',228,320,3,60],['circle',200,400,4,20]],
 rocket:[['tall',200,333,2,110],['triangle',200,267,0,65],['triangle',160,369,1,45],['triangle',240,369,3,45],['circle',200,320,4,30],['triangle',200,407,0,38]],
 robot:[['square',200,350,0,78],['square',200,281,1,58],['bar',143,350,2,36],['bar',257,350,3,36],['square',178,414,4,28],['square',222,414,2,28]],
 tree:[['tall',200,388,2,80],['triangle',200,340,1,110],['triangle',200,291,3,92],['triangle',200,250,0,70],['circle',176,342,4,20],['circle',221,345,0,20]],
 train:[['square',172,345,0,64],['square',245,345,1,64],['bar',141,303,2,35],['circle',150,390,3,30],['circle',200,390,4,30],['circle',261,390,2,30]],
};
export function levelAt(mode:Mode,n:number):Level {
 n=Math.max(1,Math.min(TOTAL,Number.isFinite(n)?Math.round(n):1));
 const chapter=Math.floor((n-1)/10),step=(n-1)%10,count=n<=5?2:n<=20?3:4;
 const seed=417+chapter*37+step*19;
 const rotate=(a:readonly string[],offset:number)=>Array.from({length:a.length},(_,i)=>a[(i+offset)%a.length]);
 const pool=mode==='homes'?HOMES.map(p=>p[0]):[...OBJECTS];
 const choices=rotate(pool,seed%pool.length).slice(0,count);
 // A fish can also live in a pond. Never present both water homes as rival answers.
 if(mode==='homes'&&choices.includes('fish')&&choices.includes('frog'))choices[choices.indexOf('frog')]=pool.find(id=>id!=='frog'&&!choices.includes(id))!;
 const queue=Array.from({length:n<=10?3:n<=40?4:5},(_,i)=>choices[(i+step)%count]);
 const names=n<=10?['house','boat','tree']:Object.keys(layouts),theme=mode==='builder'?names[(chapter+Math.floor(step/2))%names.length]:themes[chapter];
 const raw=layouts[theme]||[];
 // Full silhouettes remain meaningful: early models use fewer pieces from simple models.
 const size=n<=10?3:n<=30?4:6;
 const parts=raw.slice(0,size).map(([kind,x,y,colour,s],i)=>({id:`part-${i}`,kind,x,y,colour,size:s}));
 if(mode==='builder')return {n,mode,chapter,theme,choices:parts.map(p=>p.id),queue:parts.map(p=>p.id).reverse(),parts,seed};
 return {n,mode,chapter,theme,choices,queue,parts:[],seed};
}
export function create(mode:Mode,n:number):World{return {level:levelAt(mode,n),index:0,placed:[],mistakes:0,hint:false,done:false}}
export function targetOf(world:World):string{
 if(world.done)return '';
 const id=world.level.queue[world.index];return world.level.mode==='homes'?HOMES.find(p=>p[0]===id)![1]:id;
}
export function choicesOf(world:World):string[]{return world.level.mode==='homes'?world.level.choices.map(id=>HOMES.find(p=>p[0]===id)![1]):world.level.choices}
export function drop(world:World,target:string):'correct'|'wrong'|'ignored'{
 if(world.done)return 'ignored';
 if(target!==targetOf(world)){world.mistakes++;world.hint=true;return 'wrong'}
 world.placed.push(world.level.queue[world.index]);world.index++;world.hint=false;world.done=world.index>=world.level.queue.length;return 'correct';
}
export function albumIds(stars:readonly number[]):number[]{return stars.flatMap((s,i)=>s>0?[i+1]:[])}
