// Toy currency earned and spent only inside sheep-lanes. No platform wallet access.
const KEY='wingo:sheep-lanes:coins:v1';
let memory=0;
export function sheepCoins():number{
 try{const raw=localStorage.getItem(KEY);let v:unknown=0;try{v=JSON.parse(raw??'0')}catch{/* Invalid data resets this balance only. */}memory=typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?Math.min(999999,v):0;}catch{/* Keep the session usable if storage is unavailable. */}
 return memory;
}
export function changeSheepCoins(delta:number):number{
 const current=sheepCoins();
 if(!Number.isSafeInteger(delta)||current+delta<0)return current;
 memory=Math.min(999999,current+delta);
 try{localStorage.setItem(KEY,JSON.stringify(memory));}catch{/* Session-only fallback. */}
 return memory;
}
