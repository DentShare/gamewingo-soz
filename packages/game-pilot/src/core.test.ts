import { it, expect } from 'vitest';
import { distanceToSegment, base } from './core';
it('swept gesture distance handles long swipes, endpoints and zero-length strokes', () => { expect(distanceToSegment(50, 10, 0, 0, 100, 0)).toBe(10); expect(distanceToSegment(110, 0, 0, 0, 100, 0)).toBe(10); expect(distanceToSegment(3, 4, 0, 0, 0, 0)).toBe(5); });
it('base rejects bad levels', () => { expect(base(NaN).level).toBe(1); expect(base(99).level).toBe(15); });
