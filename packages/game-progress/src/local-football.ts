// Device-only toy currency: never connected to loyalty bonuses, scores or wallet.
const KEY='wingo:football:local-coins:v1';
export function localFootballCoins():[number,number]{
 try{const v=JSON.parse(localStorage.getItem(KEY)??'[0,0]');return [0,1].map(i=>Number.isSafeInteger(v?.[i])&&v[i]>=0?Math.min(v[i],999999):0) as [number,number]}catch{return [0,0]}
}
const settled=new WeakMap<object,[number,number]>();
export function settleLocalFootball(match:object,winner:0|1|null):[number,number]{
 const previous=settled.get(match);if(previous)return previous;
 const reward:[number,number]=winner===null?[0,0]:winner===0?[20,10]:[10,20];
 const balance=localFootballCoins().map((v,i)=>Math.min(999999,v+reward[i]));
 try{localStorage.setItem(KEY,JSON.stringify(balance))}catch{/* Remains playable when storage is blocked. */}
 settled.set(match,reward);return reward;
}
