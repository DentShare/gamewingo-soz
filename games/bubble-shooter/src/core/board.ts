import { levelAt } from './levels';
export const WIDTH = 336, HEIGHT = 470, R = 20, DY = Math.sqrt(3) * R;
export const LAUNCH = { x: WIDTH / 2, y: 428 }, DANGER_Y = 376, MAX_MS = 180_000;
export const MAX_SCORE = 1500;
export interface Cell { row: number; col: number; color: number }
export interface Point { x: number; y: number }
export interface Shot extends Point { vx: number; vy: number; color: number; travelled: number }
export interface Effect extends Point { color: number; kind: 'pop' | 'fall'; age: number }
interface Snapshot { cells: Cell[]; current: number; next: number; shots: number; popped: number; dropped: number; score: number; rng: number }
export interface Board extends Snapshot {
  level: number; seed: number; elapsedMs: number; training: boolean; trainingComplete: boolean;
  paused: boolean; ended: 'win' | 'shots' | 'line' | 'time' | 'blocked' | null;
  flight: Shot | null; effects: Effect[]; settleMs: number; undoUsed: boolean; previous: Snapshot | null;
}
export const center = (c: Pick<Cell, 'row' | 'col'>): Point => ({ x: R + c.col * 2 * R + (c.row % 2) * R + 8, y: R + c.row * DY });
const id = (c: Pick<Cell,'row'|'col'>) => `${c.row}:${c.col}`;
export function valid(c: Pick<Cell,'row'|'col'>) { return c.row >= 0 && c.row <= 10 && c.col >= 0 && c.col < (c.row % 2 ? 7 : 8); }
export function neighbors(c: Pick<Cell,'row'|'col'>): Pick<Cell,'row'|'col'>[] {
  const offset = c.row % 2 ? 1 : -1;
  return [{row:c.row,col:c.col-1},{row:c.row,col:c.col+1},
    {row:c.row-1,col:c.col},{row:c.row-1,col:c.col+offset},
    {row:c.row+1,col:c.col},{row:c.row+1,col:c.col+offset}].filter(valid);
}
function random(s: { rng: number }) { s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0; return s.rng / 4294967296; }
function color(s: Board) {
  const occupied = new Set(s.cells.map(id));
  const frontier = s.cells.filter(c => neighbors(c).some(n => n.row > c.row && !occupied.has(id(n))));
  const choices = frontier.length ? frontier : s.cells;
  return choices.length ? choices[Math.floor(random(s) * choices.length)].color : 0;
}
function refreshQueue(s: Board) {
  const present = new Set(s.cells.map(c => c.color));
  if (!present.has(s.current)) s.current = color(s);
  if (!present.has(s.next)) s.next = color(s);
}
export function createBoard(level = 1, seed = 9143 + level * 991, training = false): Board {
  const def = levelAt(level), cells: Cell[] = [], rng = { rng: seed >>> 0 };
  const palette = Array.from({length:def.params.colors},(_,i)=>i);
  for (let i=palette.length-1;i>0;i--) { const j=Math.floor(random(rng)*(i+1)); [palette[i],palette[j]]=[palette[j],palette[i]]; }
  for (let row=0;row<def.params.rows;row++) for(let col=0;col<(row%2?7:8);col++) {
    cells.push({ row, col, color: palette[(Math.floor(col/2) + row) % palette.length] });
  }
  const s: Board = { level: def.n, seed, cells: training ? [{row:0,col:3,color:0},{row:0,col:4,color:0}] : cells,
    rng:rng.rng, current:0,next:0,shots:0,popped:0,dropped:0,score:0,elapsedMs:0,
    training,trainingComplete:false,paused:false,ended:null,flight:null,effects:[],settleMs:0,undoUsed:false,previous:null };
  s.current=color(s);s.next=color(s);return s;
}
export function direction(x: number, y: number): Point | null {
  if (!Number.isFinite(x) || !Number.isFinite(y) || y >= LAUNCH.y - 24) return null;
  const angle = Math.max(-1.20, Math.min(1.20, Math.atan2(x - LAUNCH.x, LAUNCH.y - y)));
  return { x: Math.sin(angle), y: -Math.cos(angle) };
}
export function ready(s: Board) { return !s.paused && !s.ended && !s.flight && s.settleMs <= 0; }
function snapshot(s: Board): Snapshot { return { cells:s.cells.map(c=>({...c})),current:s.current,next:s.next,shots:s.shots,popped:s.popped,dropped:s.dropped,score:s.score,rng:s.rng }; }
export function fire(s: Board, x: number, y: number) {
  const d=direction(x,y);if(!ready(s)||!d)return false;
  s.previous=snapshot(s);s.flight={...LAUNCH,vx:d.x,vy:d.y,color:s.current,travelled:0};s.shots++;return true;
}
export function swap(s: Board) { if(!ready(s)||s.training)return false;[s.current,s.next]=[s.next,s.current];return true; }
export function undo(s: Board) {
  if(!ready(s)||s.training||s.undoUsed||!s.previous)return false;
  Object.assign(s,s.previous);s.previous=null;s.undoUsed=true;s.effects=[];return true;
}
// Prediction and live flight share this collision step, including reflected overshoot.
function step(s: Pick<Board,'cells'>, shot: Shot, distance: number): Cell | 'ceiling' | null {
  shot.x+=shot.vx*distance;shot.y+=shot.vy*distance;shot.travelled+=distance;
  if(shot.x<R){shot.x=R*2-shot.x;shot.vx=Math.abs(shot.vx);}
  if(shot.x>WIDTH-R){shot.x=2*(WIDTH-R)-shot.x;shot.vx=-Math.abs(shot.vx);}
  if(shot.y<=R){shot.y=R;return 'ceiling';}
  return s.cells.find(c=>{const p=center(c);return Math.hypot(p.x-shot.x,p.y-shot.y)<=2*R-.3;})??null;
}
export function landing(s: Pick<Board,'cells'>, point: Point, hit: Cell | 'ceiling'): Pick<Cell,'row'|'col'> | null {
  const occupied=new Set(s.cells.map(id));
  const options=hit==='ceiling' ? Array.from({length:8},(_,col)=>({row:0,col})) : neighbors(hit);
  return options.filter(c=>!occupied.has(id(c))).sort((a,b)=>{
    const p=center(a),q=center(b);return Math.hypot(p.x-point.x,p.y-point.y)-Math.hypot(q.x-point.x,q.y-point.y);
  })[0]??null;
}
export function preview(s: Board, x: number, y: number) {
  const d=direction(x,y), points:Point[]=[{...LAUNCH}];
  if(!d)return {points,cell:null};
  const shot: Shot={...LAUNCH,vx:d.x,vy:d.y,color:s.current,travelled:0};
  for(let i=0;i<550;i++) {
    const hit=step(s,shot,4);
    if(i%5===0)points.push({x:shot.x,y:shot.y});
    if(hit)return {points,cell:landing(s,shot,hit)};
  }
  return {points,cell:null};
}
function connected(cells: Cell[], starts: Cell[], sameColor = false): Set<string> {
  const byId=new Map(cells.map(c=>[id(c),c])), visited=new Set<string>(), queue=[...starts];
  while(queue.length) {
    const cell=queue.pop()!;if(visited.has(id(cell)))continue;visited.add(id(cell));
    for(const neighbor of neighbors(cell)) {const next=byId.get(id(neighbor));if(next&&(!sameColor||next.color===cell.color)&&!visited.has(id(next)))queue.push(next);}
  }return visited;
}
export function resolve(s: Board, cell: Cell) {
  s.cells.push(cell);const cluster=connected(s.cells,[cell],true);
  let popped:Cell[]=[],dropped:Cell[]=[];
  if(cluster.size>=3) {
    popped=s.cells.filter(c=>cluster.has(id(c)));s.cells=s.cells.filter(c=>!cluster.has(id(c)));
    const attached=connected(s.cells,s.cells.filter(c=>c.row===0));
    dropped=s.cells.filter(c=>!attached.has(id(c)));s.cells=s.cells.filter(c=>attached.has(id(c)));
  }
  s.popped+=popped.length;s.dropped+=dropped.length;s.score+=popped.length*10+dropped.length*15;
  s.effects=[...popped.map(c=>({...center(c),color:c.color,kind:'pop' as const,age:0})),...dropped.map(c=>({...center(c),color:c.color,kind:'fall' as const,age:0}))];
  s.settleMs=400;s.flight=null;s.current=s.next;s.next=color(s);refreshQueue(s);
  return {popped:popped.length,dropped:dropped.length};
}
function verdict(s: Board) {
  if(!s.cells.length){if(s.training)s.trainingComplete=true;else s.ended='win';}
  else if(s.cells.some(c=>center(c).y+R>=DANGER_Y))s.ended='line';
  else if(s.shots>=levelAt(s.level).params.shots)s.ended='shots';
}
export function advance(s: Board, delta: number): {popped:number;dropped:number} | null {
  if(s.paused||s.ended||!Number.isFinite(delta)||delta<=0)return null;
  const dt=Math.min(delta,100);if(!s.training)s.elapsedMs+=dt;
  if(!s.training&&s.elapsedMs>=MAX_MS){s.elapsedMs=MAX_MS;s.ended='time';s.flight=null;return null;}
  s.effects.forEach(e=>e.age+=dt);s.effects=s.effects.filter(e=>e.age<400);
  if(s.settleMs>0){s.settleMs=Math.max(0,s.settleMs-dt);if(!s.settleMs)verdict(s);return null;}
  if(!s.flight)return null;
  let remaining=700*dt/1000;
  while(remaining>0&&s.flight) {
    const d=Math.min(4,remaining);remaining-=d;const hit=step(s,s.flight,d);
    if(hit){const target=landing(s,s.flight,hit);if(!target){s.ended='blocked';s.flight=null;return null;}return resolve(s,{...target,color:s.flight.color});}
    if(s.flight.travelled>2200){s.ended='blocked';s.flight=null;}
  }return null;
}
