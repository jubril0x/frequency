import { afterEach, describe, it, expect, vi } from 'vitest';
import { engineBase, fetchStations, stationBrowseOptions, stationParams, stationSearchOptions, type Station } from './api';
afterEach(() => vi.unstubAllGlobals());
describe('Radio directory rules', () => {
  it('keeps offline entries visible and pages directory requests', () => { expect(stationParams({}).get('limit')).toBe('150'); expect(stationParams({}).get('hidebroken')).toBe('false'); expect(stationParams({}, 150, 150).get('offset')).toBe('150'); });
  it('asks the python engine for the whole catalogue in one request', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ stations: [{ stationuuid: 'cool', url_resolved: 'http://example.com/cool' }] }) });
    vi.stubGlobal('fetch', fetchMock);
    expect(await fetchStations({ country: 'Nigeria' })).toEqual([{ stationuuid: 'cool', url_resolved: 'http://example.com/cool' }]);
    const url = String(fetchMock.mock.calls[0]?.[0]);
    expect(url.startsWith(`${engineBase}/api/stations?`)).toBe(true);
    expect(url).toContain('all=true');
    expect(url).toContain('country=Nigeria');
    expect(url).toContain('hidebroken=false');
  });
  it('offers subsequent browse pages until the directory is exhausted', () => {
    const options = stationBrowseOptions();
    expect(options.getNextPageParam(Array.from({ length: 150 }, () => ({} as Station)), [], 150)).toBe(300);
    expect(options.getNextPageParam([], [], 300)).toBeUndefined();
  });
});

import { visibleCountryBubbles, type CountryCount } from './api';
describe('country circles after selecting one', () => {
  const countries: CountryCount[] = [
    { code: 'NG', name: 'Nigeria', count: 72, lat: 9, lng: 8 },
    { code: 'GH', name: 'Ghana', count: 40, lat: 7, lng: -1 },
    { code: 'NE', name: 'Niger', count: 13, lat: 17, lng: 8 },
  ];
  it('keeps every other country circle while only the selected one is replaced by its stations', () => {
    const shown = visibleCountryBubbles(countries, 'NG');
    expect(shown.map(c => c.code)).toEqual(['GH', 'NE']);
  });
  it('shows all country circles before any is selected', () => {
    expect(visibleCountryBubbles(countries)).toHaveLength(3);
  });
});

describe('searching by station name', () => {
  it('asks the directory for stations whose name contains the typed words', () => {
    const options = stationSearchOptions('Wazobia');
    expect(options.queryKey).toEqual(['station-search', 'Wazobia']);
    expect(stationParams({ name: 'Wazobia' }).get('name')).toBe('Wazobia');
  });
  it('reads the engine camera hints from a search response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ stations: [{ stationuuid: 'a' }], dominant_country: 'NG', centroid: { lat: 8, lng: 5.4 } }) }));
    const options = stationSearchOptions('Wazobia');
    await expect(options.queryFn({ signal: new AbortController().signal })).resolves.toEqual({ stations: [{ stationuuid: 'a' }], dominantCountry: 'NG', centroid: { lat: 8, lng: 5.4 } });
  });
});
