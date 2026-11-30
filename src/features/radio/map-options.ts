import type { MapOptions, TileLayerOptions } from 'leaflet';

// Web Mercator's latitude limits and a single, non-repeating world.
export const worldMapOptions = {
  maxBounds: [[-85.05112878, -180], [85.05112878, 180]],
  maxBoundsViscosity: 1,
} satisfies MapOptions;

export const worldTileOptions = { noWrap: true } satisfies TileLayerOptions;

// Keyless Esri canvas basemaps: light grey for the light theme, dark grey for the dark one.
export const worldTileUrls = {
  light: {
    base: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    reference: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
  },
  dark: {
    base: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    reference: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
  },
} as const;

// Leave room to pan inside one world, even when the atlas is a wide panel.
export function getWorldMinZoom(width: number, height: number) {
  return Math.max(2, Math.ceil(Math.log2(Math.max(width, height) * 1.25 / 256)));
}