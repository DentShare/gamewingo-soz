export const LEVELS=Array.from({length:15},(_,i)=>({n:i+1,rings:[6,7,8,8,9,9,10,10,11,11,12,12,13,13,14][i],gap:[4,4,4,3,3,3,3,3,3,2,2,2,2,2,2][i],hazards:[0,0,0,0,0,1,1,2,2,2,2,3,3,4,4][i]}));
export function levelAt(n:number){return LEVELS[Math.max(0,Math.min(14,Math.floor(Number.isFinite(n)?n:1)-1))];}
