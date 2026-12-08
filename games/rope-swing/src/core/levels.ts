export interface Level {
    n: number;
    anchors: number;
    spacing: number;
    padWidth: number;
    chapter: number;
    profile: number;
    moving: boolean;
    fragile: boolean;
    obstacles: boolean;
}
const rows = [
    [4, 210, 136], [5, 210, 136], [5, 225, 136], [5, 225, 120], [6, 225, 120],
    [6, 240, 120], [6, 240, 104], [7, 240, 104], [7, 255, 104], [7, 255, 90],
    [8, 255, 90], [8, 270, 90], [9, 270, 90], [9, 270, 78], [10, 270, 78],
    [6, 225, 120], [7, 225, 120], [7, 240, 110], [8, 240, 110], [8, 240, 110],
    [6, 225, 120], [7, 230, 114], [7, 240, 108], [8, 245, 104], [9, 250, 100],
    [6, 225, 120], [7, 230, 116], [8, 235, 112], [9, 240, 108], [10, 245, 104],
];
export const LEVELS: Level[] = rows.map(([anchors, spacing, padWidth], i) => ({ n: i + 1, anchors, spacing, padWidth,
    chapter: Math.floor(i / 5), profile: i < 5 ? 0 : 1 + i % 3,
    moving: i >= 15 && (i < 20 || i >= 28), fragile: i >= 20 && (i < 25 || i === 29), obstacles: i >= 25 }));
export function levelAt(n: number) { return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, Math.floor(Number.isFinite(n) ? n : 1) - 1))]; }
