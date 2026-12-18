import { describe, expect, it } from 'vitest';
import {
  AdaptiveScale,
  ladder,
  pickQuality,
  qualityFromQuery,
  type QualityProfile,
} from './quality';

const HIGH: QualityProfile = { tier: 'high', world: 1.25, minWorld: 0.65, maxDpr: 2 };
const LOW: QualityProfile = { tier: 'low', world: 0.75, minWorld: 0.5, maxDpr: 1.5 };

/** Feeds `windows` windows of 24 frames of `ms` milliseconds; returns how many changed. */
function feed(a: AdaptiveScale, ms: number, windows: number): number {
  let changes = 0;
  for (let i = 0; i < windows * 24; i++) if (a.sample(ms / 1000)) changes += 1;
  return changes;
}

describe('pickQuality', () => {
  it('picks a tier from the screen and the device', () => {
    expect(pickQuality(1440, 900, {}).tier).toBe('high');
    expect(pickQuality(390, 844, {}).tier).toBe('medium');
    expect(pickQuality(1440, 900, { deviceMemory: 2 }).tier).toBe('low');
    expect(pickQuality(1440, 900, { connection: { saveData: true } }).tier).toBe('low');
  });

  it('never starts the world above the screen it is enlarged to', () => {
    const a = new AdaptiveScale(HIGH, 1);
    expect(a.resolution()).toEqual({ screen: 1, world: 1 });
    const b = new AdaptiveScale(HIGH, 2);
    expect(b.resolution()).toEqual({ screen: 2, world: 1.25 });
  });
});

describe('the adaptive ladder', () => {
  it('gives up the least visible things first, the type never on high and medium', () => {
    const rungs = ladder(HIGH);
    expect(rungs[0]).toEqual({ world: 1, effects: 0, screen: 1 });
    expect(rungs[1]?.effects).toBe(1);
    expect(rungs[1]?.world).toBe(1);
    // the world only goes down, then the models' reflection goes
    const worlds = rungs.map((r) => r.world);
    expect([...worlds].sort((x, y) => y - x)).toEqual(worlds);
    expect(rungs.at(-1)?.effects).toBe(2);
    expect(rungs.every((r) => r.screen === 1)).toBe(true);
    // only the low tier lowers the screen layers
    expect(ladder(LOW).some((r) => r.screen < 1)).toBe(true);
  });

  it('reaches the floor of the world on a slow device', () => {
    const a = new AdaptiveScale(HIGH, 2);
    feed(a, 60, 40);
    expect(a.resolution().world).toBeCloseTo(HIGH.minWorld, 5);
    expect(a.resolution().screen).toBe(2);
    expect(a.effects).toBe(2);
  });

  it('reacts within a second to a slow device, jumping when it is very slow', () => {
    const a = new AdaptiveScale(HIGH, 2);
    feed(a, 50, 1);
    expect(a.level).toBe(3);
    const b = new AdaptiveScale(HIGH, 2);
    feed(b, 22, 1);
    expect(b.level).toBe(1);
  });

  it('does not move on one-off hitches', () => {
    const a = new AdaptiveScale(HIGH, 2);
    for (let w = 0; w < 10; w++) for (let i = 0; i < 24; i++) a.sample(i < 3 ? 0.05 : 0.0125);
    expect(a.level).toBe(0);
  });

  it('stays put at 60 Hz and does not oscillate around the budget', () => {
    const a = new AdaptiveScale(HIGH, 2);
    expect(feed(a, 16.7, 30)).toBe(0);
    // a device that is slow at full quality and fast one rung below: it settles
    const b = new AdaptiveScale(HIGH, 2);
    let changes = 0;
    for (let w = 0; w < 400; w++) {
      const ms = b.level === 0 ? 20 : 8;
      changes += feed(b, ms, 1);
    }
    // in 160 s it tries full quality again three times (after ~20 s, ~40 s, ~80 s),
    // each try costing about half a second
    expect(b.level).toBeLessThanOrEqual(1);
    expect(changes).toBeLessThanOrEqual(7);
  });

  it('climbs back slowly once the device is fast again', () => {
    const a = new AdaptiveScale(HIGH, 2);
    feed(a, 50, 1);
    const low = a.level;
    // the rung that was too slow is held off for a while
    feed(a, 6, 12);
    expect(a.level).toBe(low);
    feed(a, 6, 200);
    expect(a.level).toBe(0);
  });

  it('is fixed by ?gl=', () => {
    const q = qualityFromQuery('?gl=low:0.25:0.5');
    expect(q).toMatchObject({ tier: 'low', world: 0.25, maxDpr: 0.5, fixed: true });
    const a = new AdaptiveScale(q as QualityProfile, 2);
    expect(feed(a, 80, 10)).toBe(0);
  });
});
