import {describe,it,expect} from 'vitest';
import {advance} from '@gamewingo/game-pilot/core';
import {create,deploy,engine,moveSheep,LEVELS,TYPES} from './world';

describe('sheep tactics',()=>{
    for(let level=4;level<=15;level++)it('distributes level '+level+' waves despite sustained single-lane pressure',()=>{
        const s=create(level),history:number[]=[];
        for(let wave=0;wave<30;wave++){
            s.sheep=[];s.cooldown=0;s.freeCooldown=0;
            deploy(s,1,0);s.sheep[0].x=210;
            history.push(s.nextLane);s.enemyTimer=0;engine.step(s,.01);
            if(history.length>=3)expect(new Set(history.slice(-3)).size).toBeGreaterThan(1);
            if(history.length>=5)for(let lane=0;lane<3;lane++)expect(history.slice(-5).filter(l=>l===lane).length).toBeLessThanOrEqual(2);
        }
        expect(new Set(history).size).toBe(3);
    });
    it('does not redirect a blocked announced wave or count retries as reinforcements',()=>{
        const s=create(15);deploy(s,s.nextLane,1,3);s.enemyTimer=0;
        const lane=s.nextLane,weight=s.nextWeight;
        engine.step(s,.01);expect(s.wave).toBe(0);expect(s.enemyHistory).toEqual([]);
        expect(s.nextLane).toBe(lane);expect(s.nextWeight).toBe(weight);
    });
    it('does not reinforce a lane already covered by its own ram',()=>{
        const s=create(10);deploy(s,1,0);s.sheep[0].x=200;
        deploy(s,1,1,3);s.sheep[1].x=260;
        s.enemyTimer=0;engine.step(s,.01);
        expect(s.nextLane).not.toBe(1);
    });
    it('speeds up every level and increases the announced roster strength',()=>{
        for(let i=1;i<15;i++)expect(LEVELS[i].interval).toBeLessThan(LEVELS[i-1].interval);
        const waves=(level:number)=>{
            const s=create(level),weights:number[]=[];
            for(let i=0;i<7;i++){s.sheep=[];s.enemyTimer=0;engine.step(s,.01);weights.push(s.nextWeight);}
            return weights;
        };
        expect(waves(1).every(w=>w===1)).toBe(true);
        expect(waves(6)).toContain(3);
        expect(waves(15).filter(w=>w>=2).length).toBeGreaterThan(waves(6).filter(w=>w>=2).length);
    });
    it('defends visible pressure, then attacks the weakest front',()=>{
        const s=create(10);deploy(s,1,0);s.sheep[0].x=200;
        s.enemyTimer=0;engine.step(s,.01);expect(s.nextLane).toBe(1);
        s.wave=2;s.enemyTimer=0;engine.step(s,.01);expect(s.nextLane).not.toBe(1);
    });
    it('shows successful lane feedback and does not flash a rejected deployment',()=>{
        const s=create();s.coins=5;deploy(s,1,0,3);expect(s.laneFlash).toBe(1);expect(s.laneFlashTime).toBe(.45);
        expect(deploy(s,2,0,3)).toBe(false);expect(s.laneFlash).toBe(1);expect(s.feedback).toBe('coins');
        engine.step(s,.5);expect(s.laneFlashTime).toBe(0);
    });
    it('shows the final lost life before switching to defeat',()=>{
        const s=create();s.against=3;deploy(s,0,1);s.sheep[0].x=5;engine.step(s,.01);
        expect(s.against).toBe(4);expect(s.damageTime).toBe(.65);expect(s.ended).toBeNull();
        engine.step(s,.3);expect(s.ended).toBeNull();engine.step(s,.4);expect(s.ended).toBe('lose');
    });
    it('has 15 distinct short-match configurations',()=>{
        expect(new Set(LEVELS.map(v=>JSON.stringify(v))).size).toBe(15);
        for(let n=1;n<=15;n++){const s=create(n);expect(s.target).toBeLessThanOrEqual(5);expect(s.enemyTimer).toBeGreaterThan(1);}
        expect(TYPES[0].speed).toBeGreaterThan(TYPES[2].speed);expect(TYPES[2].force).toBe(4);
    });
    it('rejects invalid types and occupied entries without spending coins',()=>{
        const s=create();expect(deploy(s,.5,0)).toBe(false);expect(deploy(s,0,0,4)).toBe(false);expect(deploy(s,0,0)).toBe(true);
        const coins=s.coins;expect(deploy(s,0,0)).toBe(false);expect(s.coins).toBe(coins);expect(s.feedback).toBe('reload');
    });
    it('separated reinforcements cannot contribute to a collision',()=>{
        const s=create();deploy(s,0,0);deploy(s,0,1,2);s.sheep[0].x=170;s.sheep[1].x=205;
        s.cooldown=0;s.coins=5;deploy(s,0,0,3);moveSheep(s,1/120);
        expect(s.sheep[0].vx).toBeLessThan(0);expect(s.sheep[2].contact).toBe(false);
        s.sheep[2].x=s.sheep[0].x-35;moveSheep(s,1/120);expect(s.sheep[0].vx).toBeGreaterThan(0);expect(s.sheep[2].contact).toBe(true);
    });
    it('balanced contact holds position and avoids overlap',()=>{
        const s=create();deploy(s,0,0);deploy(s,0,1);s.sheep[0].x=170;s.sheep[1].x=206;
        for(let i=0;i<120;i++)moveSheep(s,1/120);
        expect(s.sheep[0].x).toBeCloseTo(170,3);expect(s.sheep[1].x-s.sheep[0].x).toBeCloseTo(36);
    });
    it('mud slows both teams, never changes their strength',()=>{
        const s=create(6);deploy(s,2,0);deploy(s,2,1);s.sheep[0].x=150;s.sheep[1].x=210;
        const dry=create(1);deploy(dry,2,0);deploy(dry,2,1);dry.sheep[0].x=150;dry.sheep[1].x=210;
        moveSheep(s,.1);moveSheep(dry,.1);expect(Math.abs(s.sheep[0].vx)).toBeLessThan(Math.abs(dry.sheep[0].vx));expect(Math.abs(s.sheep[1].vx)).toBeLessThan(Math.abs(dry.sheep[1].vx));
    });
    it('announces a stable wave before spawning and waits for a blocked entry',()=>{
        const s=create();deploy(s,1,0);const lane=s.nextLane;
        for(let i=0;i<120;i++)advance(engine,s,1000/120);
        expect(s.nextLane).toBe(lane);expect(s.sheep.filter(q=>q.team===1)).toHaveLength(0);
        for(let i=0;i<200;i++)advance(engine,s,1000/120);
        expect(s.sheep.some(q=>q.team===1&&q.lane===lane)).toBe(true);expect(s.wave).toBe(1);
    });
    it('removes a pushed-out enemy without rewarding a false crossing',()=>{
        const s=create();deploy(s,0,0);deploy(s,0,1);s.sheep[1].x=360;advance(engine,s,10);expect(s.goals).toBe(0);expect(s.against).toBe(0);expect(s.sheep.some(q=>q.team===1)).toBe(false);
    });
    it('announces a normal ram against a visible concentration, never changes the current wave',()=>{
        const s=create(15);deploy(s,1,0);engine.step(s,1.6);deploy(s,1,0);
        s.enemyTimer=0;engine.step(s,.01);
        expect(s.nextLane).toBe(1);expect(s.nextWeight).toBe(3);
        expect(s.sheep.filter(q=>q.team===1).map(q=>q.weight)).toEqual([1]);
        const announcement=[s.nextLane,s.nextWeight];engine.step(s,.1);
        expect([s.nextLane,s.nextWeight]).toEqual(announcement);
        expect(TYPES[2].force).toBe(4);
    });
    it('keeps quiet openings light and the last interval at 2.4 seconds',()=>{
        for(let level=1;level<=15;level++){
            const s=create(level);
            for(let wave=0;wave<2;wave++){s.sheep=[];s.enemyTimer=0;engine.step(s,.01);expect(s.nextWeight).toBe(1);}
        }
        expect(LEVELS[14].interval).toBeCloseTo(2.4);
        expect(TYPES.map(q=>q.cost)).toEqual([0,3,5]);
    });
    it('late levels are no longer all won by repeating one free lane',()=>{
        let wins=0;
        for(let level=11;level<=15;level++)for(let lane=0;lane<3;lane++){
            const s=create(level);
            for(let i=0;i<6500&&!s.ended;i++){if(i%20===0)deploy(s,lane,0);advance(engine,s,20);}
            expect(s.ended).not.toBeNull();if(s.ended==='win')wins++;
        }
        expect(wins).toBeLessThan(15);
    });
    for(let level=1;level<=15;level++)it('level '+level+' can be won by legal flanking and earned purchases',()=>{
        const s=create(level);
        for(let i=0;i<6000&&!s.ended;i++){
            if(i%20===0&&s.cooldown<=0){
                const weight=s.coins>=5?3:s.coins>=3?2:1;
                const ranked=[0,1,2].map(lane=>({lane,risk:s.sheep.filter(q=>q.lane===lane).reduce((v,q)=>v+(q.team===1?TYPES[q.weight-1].force*2:-.3),0)+(s.nextLane===lane?1:0)})).sort((a,b)=>a.risk-b.risk);
                for(const q of ranked)if(deploy(s,q.lane,0,weight))break;
            }
            advance(engine,s,20);
            expect(s.sheep.length).toBeLessThan(45);expect(s.sheep.every(q=>Number.isFinite(q.x+q.vx))).toBe(true);
        }
        expect(s.ended).toBe('win');expect(s.goals).toBeGreaterThanOrEqual(s.target);
    });
});
