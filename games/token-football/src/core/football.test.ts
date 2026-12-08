import { describe, it, expect } from 'vitest';
import { advance, send } from '@gamewingo/game-pilot/core';
import { engine, create, chooseShot, shoot, physics, aimPreview,reset,botProfile } from './world';

describe('tactical football',()=>{
    it('uses progressively wider search and stronger defensive evaluation',()=>{
        const a=botProfile(1),b=botProfile(6),c=botProfile(15);expect(a.offsets.length).toBeLessThan(b.offsets.length);expect(b.offsets.length).toBeLessThan(c.offsets.length);expect(c.defense).toBeGreaterThan(b.defense);expect(c.error).toBeLessThan(a.error);
    });
    it('keeps every kickoff identical and hands it to the conceding team',()=>{
        for(const local of [false,true])for(const scorer of [0,1] as const){const s=create(9,local),layout=JSON.stringify(s.bodies);s.goalTeam=scorer;s.phase='goal';s.goals=1;s.against=1;engine.step(s,1.1);expect(JSON.stringify(s.bodies)).toBe(layout);expect(s.turn).toBe(1-scorer);expect(s.phase).toBe(!local&&scorer===0?'bot':'player');expect(s.kickoff).toBe(true);}
    });
    it('blocks goals only during the opening pass for both teams',()=>{
        for(const side of [0,1]){const bodies=create().bodies;bodies[0].x=180;bodies[0].y=side===0?40:430;bodies[0].vy=side===0?-200:200;expect(physics(bodies,1/60,undefined,false)).toBeNull();expect(bodies[0].y).toBeGreaterThanOrEqual(51);expect(bodies[0].y).toBeLessThanOrEqual(419);}
    });
    it('lets the second human play but never selects opposing pieces or triggers AI',()=>{
        const s=create(1,true);reset(s,1);const a=s.bodies[1],b=s.bodies[4];send(engine,s,{phase:'down',x:a.x,y:a.y});expect(s.aim).toBeNull();
        send(engine,s,{phase:'down',x:b.x,y:b.y});send(engine,s,{phase:'up',x:b.x,y:b.y-30});expect(s.lastTeam).toBe(1);expect(s.actions).toBe(1);
        for(let i=0;i<800&&s.phase==='moving';i++)advance(engine,s,1000/120);expect(s.turn).toBe(0);expect(s.phase).toBe('player');expect(s.botShots).toBe(0);expect(s.kickoff).toBe(false);
    });
    it('does not shoot when tapping the edge of a token',()=>{
        const s=create(),b=s.bodies[2];send(engine,s,{phase:'down',x:b.x+22,y:b.y+8});
        expect(aimPreview(s)).toBeNull();send(engine,s,{phase:'up',x:b.x+22,y:b.y+8});expect(s.actions).toBe(0);
    });
    it('uses the same relative drag for preview and shot from any grip point',()=>{
        for(const offset of [0,20,-20]){const s=create(),b=s.bodies[2],x=b.x+offset,y=b.y;
        send(engine,s,{phase:'down',x,y});send(engine,s,{phase:'move',x:x+30,y:y+40});
        const p=aimPreview(s)!;expect(p.power).toBeCloseTo(50/130);expect(p.nx).toBeCloseTo(-.6);
        send(engine,s,{phase:'up',x:x+30,y:y+40});expect(b.vx).toBeCloseTo(-120);expect(b.vy).toBeCloseTo(-160);}
    });
    it('cancels when dragged back into the dead zone',()=>{const s=create(),b=s.bodies[2];send(engine,s,{phase:'down',x:b.x,y:b.y});send(engine,s,{phase:'move',x:b.x,y:b.y+100});send(engine,s,{phase:'up',x:b.x+2,y:b.y+2});expect(s.actions).toBe(0)});
    it('keeps collision integration identical at 30 and 120 Hz',()=>{
        const a=create().bodies,b=create().bodies;a[2].vy=b[2].vy=-520;
        for(let i=0;i<12;i++)physics(a,1/30);for(let i=0;i<48;i++)physics(b,1/120);
        for(let i=0;i<a.length;i++){expect(a[i].x).toBeCloseTo(b[i].x,8);expect(a[i].y).toBeCloseTo(b[i].y,8);expect(a[i].vy).toBeCloseTo(b[i].vy,8);}
    });
    it('does not forcibly stop a still-moving token at the old timeout',()=>{
        const s=create();s.phase='moving';s.shotTime=4.21;s.bodies[1].vx=15;engine.step(s,1/120);
        expect(s.phase).toBe('moving');expect(s.bodies[1].vx).toBeGreaterThan(14);
    });
    it('keeps 15 matches short and formations separated',()=>{
        const layouts=new Set<string>();
        for(let level=1;level<=15;level++){
            const s=create(level);expect(s.target).toBeLessThanOrEqual(3);expect(s.power).toBe(520);
            layouts.add(JSON.stringify(s.bodies));
            for(let i=0;i<7;i++)for(let j=i+1;j<7;j++)expect(Math.hypot(s.bodies[i].x-s.bodies[j].x,s.bodies[i].y-s.bodies[j].y)).toBeGreaterThan(s.bodies[i].r+s.bodies[j].r);
        }expect(layouts.size).toBe(1);
    });
    it('previews the first ball collision and caps power',()=>{
        const s=create();s.aim={id:2,x:180,y:1000};const p=aimPreview(s)!;
        expect(p.hit).toBe(0);expect(p.y).toBeCloseTo(261);expect(p.power).toBe(1);
        engine.cancel(s);expect(aimPreview(s)).toBeNull();
    });
    it('does not shoot on a tap or allow a second turn in motion',()=>{
        const s=create(),b=s.bodies[2];send(engine,s,{phase:'down',x:b.x,y:b.y});send(engine,s,{phase:'up',x:b.x,y:b.y});expect(s.actions).toBe(0);
        shoot(s,2,0,-130,0);send(engine,s,{phase:'down',x:b.x,y:b.y});expect(s.aim).toBeNull();expect(s.actions).toBe(1);
    });
    it('uses complete ball clearance at the goal mouth',()=>{
        const a=create().bodies;a[0].x=135;a[0].y=40;a[0].vy=-100;expect(physics(a,1/120)).toBeNull();expect(a[0].y).toBeGreaterThanOrEqual(51);
        a[0].x=180;a[0].y=30;expect(physics(a,1/120)).toBe(0);
    });
    it('separates exact overlaps without NaNs',()=>{
        const a=create().bodies;a[1].x=a[2].x;a[1].y=a[2].y;physics(a,1/120);expect(Math.abs(a[1].x-a[2].x)).toBeGreaterThan(30);expect(a.every(b=>Number.isFinite(b.x+b.y+b.vx+b.vy))).toBe(true);
    });
    it('counts a fully crossed goal line without a dead strip inside the net',()=>{
        const top=create().bodies;top[0].x=180;top[0].y=32.9;expect(physics(top,1/120)).toBe(0);
        const bottom=create().bodies;bottom[0].x=180;bottom[0].y=437.1;expect(physics(bottom,1/120)).toBe(1);
        const partial=create().bodies;partial[0].x=180;partial[0].y=34;expect(physics(partial,1/120)).toBeNull();
    });
    it('celebrates a legal goal once and restarts with the conceding side',()=>{
        const s=create();s.kickoff=false;s.bodies[0].x=180;s.bodies[0].y=35;s.bodies[0].vy=-100;shoot(s,1,0,-20,0);
        for(let i=0;i<500&&s.phase!=='goal';i++)advance(engine,s,1000/120);
        expect(s.phase).toBe('goal');expect(s.goals).toBe(1);expect(s.score).toBe(100);expect(s.ended).toBeNull();
        s.paused=true;const frozen=JSON.stringify(s);advance(engine,s,100);expect(JSON.stringify(s)).toBe(frozen);s.paused=false;
        for(let i=0;i<130;i++)advance(engine,s,1000/120);
        expect(s.phase).toBe('bot');expect(s.turn).toBe(1);expect(s.goals).toBe(1);expect(s.bodies).toEqual(create().bodies);
    });
    it('bot search is deterministic, bounded, and does not mutate the live board',()=>{
        const s=create(15),snapshot=JSON.stringify(s),a=chooseShot(s);expect(JSON.stringify(s)).toBe(snapshot);expect(chooseShot(s)).toEqual(a);expect(s.bodies[a.id].team).toBe(1);expect(Math.hypot(a.dx,a.dy)*4).toBeLessThanOrEqual(520.001);
    });
    for(let level=1;level<=15;level++)it('level '+level+' permits a legal match without invalid state',()=>{
        const s=create(level);let steps=0;
        while(!s.ended&&steps++<14500){
            if(s.phase==='player'){const shot=chooseShot(s,0);shoot(s,shot.id,shot.dx,shot.dy,0);}
            advance(engine,s,1000/120);
        }
        expect(s.ended).not.toBeNull();expect(s.bodies.every(b=>Number.isFinite(b.x+b.y+b.vx+b.vy))).toBe(true);
        expect(s.goals+s.against).toBeGreaterThan(0);expect(s.effects.length).toBeLessThanOrEqual(12);expect(s.trail.length).toBeLessThan(12);
    });
});
