import { describe, expect, it } from 'vitest';
import { dampStage, defaultStage, hexToVec3, keyframes, seg } from './stage';

describe('keyframes', () => {
  const frames: [number, number[]][] = [
    [0, [0, 10]],
    [1, [1, 20]],
  ];
  it('clamps outside the range and eases between frames', () => {
    expect(keyframes(-1, frames)).toEqual([0, 10]);
    expect(keyframes(2, frames)).toEqual([1, 20]);
    expect(keyframes(0.5, frames)).toEqual([0.5, 15]);
  });
});

describe('seg', () => {
  it('maps a window to 0..1 with a smoothstep', () => {
    expect(seg(0.1, 0.2, 0.4)).toBe(0);
    expect(seg(0.3, 0.2, 0.4)).toBeCloseTo(0.5);
    expect(seg(0.5, 0.2, 0.4)).toBe(1);
  });
});

describe('dampStage', () => {
  it('moves values part of the way, but snaps one-shot effects', () => {
    const cur = defaultStage();
    const tgt = defaultStage();
    const before = cur.bottles[0]?.s ?? 0;
    tgt.flA = 1;
    tgt.rip2 = [1, 2, 3, 4];
    if (tgt.bottles[0]) tgt.bottles[0].s = before + 2;
    dampStage(cur, tgt, 0.25);
    expect(cur.flA).toBeCloseTo(0.25);
    expect(cur.rip2).toEqual([1, 2, 3, 4]);
    expect(cur.bottles[0]?.s).toBeCloseTo(before + 0.5);
  });
  it('reaches the target with k = 1', () => {
    const cur = defaultStage();
    const tgt = defaultStage();
    tgt.camP = [1, 2, 3];
    dampStage(cur, tgt, 1);
    expect(cur.camP).toEqual([1, 2, 3]);
  });
});

describe('hexToVec3', () => {
  it('converts to linear 0..1 components', () => {
    expect(hexToVec3('#ff0000')).toEqual([1, 0, 0]);
  });
});
