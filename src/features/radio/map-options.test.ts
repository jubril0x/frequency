import { describe, expect, it } from 'vitest';
import { getWorldMinZoom, worldMapOptions, worldTileOptions, worldTileUrls } from './map-options';

describe('Single-world atlas', () => {
  it('stops dragging at both edges of one world', () => {
    expect(worldMapOptions.maxBounds).toEqual([[-85.05112878, -180], [85.05112878, 180]]);
    expect(worldMapOptions.maxBoundsViscosity).toBe(1);
  });

  it('never repeats map tiles past the world edges', () => {
    expect(worldTileOptions.noWrap).toBe(true);
  });

  it('leaves room to drag a single world on desktop, mobile and wide panels', () => {
    const panels: [number, number][] = [[1024, 896], [350, 450], [2200, 1000]];
    for (const [width, height] of panels) {
      const worldSize = 256 * 2 ** getWorldMinZoom(width, height);
      expect(worldSize).toBeGreaterThan(width);
      expect(worldSize).toBeGreaterThan(height);
    }
    expect(getWorldMinZoom(1024, 896)).toBe(3);
    expect(getWorldMinZoom(350, 450)).toBe(2);
  });

  it('has a keyless basemap for each palette', () => {
    for (const theme of ['light', 'dark'] as const) {
      for (const url of [worldTileUrls[theme].base, worldTileUrls[theme].reference]) {
        expect(url).toMatch(/^https:\/\/server\.arcgisonline\.com\/ArcGIS\/rest\/services\/Canvas\/World_/);
        expect(url).toContain('/tile/{z}/{y}/{x}');
      }
    }
    expect(worldTileUrls.dark.base).not.toBe(worldTileUrls.light.base);
    expect(worldTileUrls.dark.reference).not.toBe(worldTileUrls.light.reference);
  });
});