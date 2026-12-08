import {describe,it,expect} from 'vitest';import {createMatch} from '../core/match';import {playerPose} from './players';
describe('football player poses',()=>{
 it('does not leak hidden dive direction while aiming',()=>{const s=createMatch(42);s.botDive={x:315,y:195};expect(playerPose(s).keeperAngle).toBe(0);s.botDive={x:85,y:285};expect(playerPose(s).keeperAngle).toBe(0);});
 it('animates kick and keeper dive from active phase time only',()=>{const s=createMatch(42);s.botDive={x:315,y:195};s.phase='playerFlight';s.phaseMs=180;expect(playerPose(s).kick).toBeCloseTo(1);expect(playerPose(s).keeperAngle).toBe(0);s.phaseMs=800;expect(Math.abs(playerPose(s).keeperAngle)).toBeGreaterThan(.5);const before=JSON.stringify(s);playerPose(s);expect(JSON.stringify(s)).toBe(before);});
 it('keeps meaningful poses but removes decorative breathing in reduced motion',()=>{const s=createMatch(42);s.phaseMs=300;expect(playerPose(s).breath).not.toBe(0);expect(playerPose(s,true).breath).toBe(0);s.phase='botFlight';s.phaseMs=180;expect(playerPose(s,true).kick).toBeCloseTo(1);});
});
