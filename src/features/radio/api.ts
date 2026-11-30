export interface Station {
  stationuuid: string; name: string; country: string; countrycode: string;
  language: string; tags: string; url_resolved: string; favicon: string;
  state?: string; geo_lat: number | null; geo_long: number | null; votes: number; bitrate: number;
  approximate?: boolean;
}
export interface Filters { name?: string; country?: string; countrycode?: string; tag?: string; language?: string; order?: string; has_geo_info?: string }
export interface StationSearch { stations: Station[]; dominantCountry: string; centroid: { lat: number; lng: number } | null }
interface StationPayload { stations: Station[]; dominant_country?: string; centroid?: { lat: number; lng: number } | null }

declare global {
  interface ImportMetaEnv { readonly VITE_ENGINE_URL?: string }
}

/** Local Python engine. The browser no longer calls Radio Browser directly. */
export const engineBase = (import.meta.env.VITE_ENGINE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
export const stationPageSize = 150;

export function stationParams(filters: Filters, limit = stationPageSize, offset = 0) {
  const params = new URLSearchParams({ hidebroken: 'false', limit: String(limit), offset: String(offset), order: 'clickcount', reverse: 'true', ...filters });
  for (const [key, value] of [...params]) if (!value) params.delete(key);
  return params;
}

async function engineGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${engineBase}${path}`, { signal: signal ?? AbortSignal.timeout(60000) });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('The radio directory is taking a little longer. Please try again.');
  }
  if (!response.ok) {
    let message = 'The radio directory is taking a little longer. Please try again.';
    try {
      const body = await response.json() as { detail?: unknown };
      if (typeof body.detail === 'string' && body.detail) message = body.detail;
    } catch { /* keep the directory message */ }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

function readSearch(payload: StationPayload): StationSearch {
  return { stations: payload.stations, dominantCountry: payload.dominant_country || '', centroid: payload.centroid ?? null };
}

export async function fetchStationPage(filters: Filters = {}, signal?: AbortSignal, offset = 0, limit = stationPageSize): Promise<Station[]> {
  const payload = await engineGet<StationPayload>(`/api/stations?${stationParams(filters, limit, offset)}`, signal);
  return payload.stations;
}
export async function fetchStations(filters: Filters = {}, signal?: AbortSignal): Promise<Station[]> {
  const params = stationParams(filters);
  params.set('all', 'true');
  const payload = await engineGet<StationPayload>(`/api/stations?${params}`, signal);
  return payload.stations;
}
export async function fetchCountries(signal?: AbortSignal): Promise<CountryCount[]> {
  return engineGet<CountryCount[]>('/api/countries', signal);
}
export interface CountryCount { code: string; name: string; count: number; lat: number; lng: number }
/** Country circles to show: every country except the one whose stations are already on the map. */
export function visibleCountryBubbles(countries: CountryCount[], selectedCode?: string): CountryCount[] {
  return countries.filter(c => c.code !== selectedCode);
}
export const countryOptions = () => ({ queryKey: ['countries'], queryFn: ({ signal }: { signal: AbortSignal }) => fetchCountries(signal), staleTime: 3600000 });
export const topStationOptions = () => ({ queryKey: ['top-stations'], queryFn: ({ signal }: { signal: AbortSignal }) => fetchStationPage({}, signal, 0, 60), staleTime: 300000 });
export const stationOptions = (filters: Filters = {}) => ({ queryKey: ['stations', filters], queryFn: ({ signal }: { signal: AbortSignal }) => fetchStations(filters, signal), staleTime: 300000 });
export const stationBrowseOptions = (filters: Filters = {}) => ({
  queryKey: ['station-pages', filters],
  initialPageParam: 0,
  queryFn: ({ signal, pageParam }: { signal: AbortSignal; pageParam: number }) => fetchStationPage(filters, signal, pageParam),
  getNextPageParam: (lastPage: Station[], _pages: Station[][], lastOffset: number) => lastPage.length === stationPageSize ? lastOffset + stationPageSize : undefined,
  staleTime: 300000,
});
/** Stations whose name contains the typed words, with the engine's camera hints. */
export const stationSearchOptions = (name: string) => ({
  queryKey: ['station-search', name],
  queryFn: async ({ signal }: { signal: AbortSignal }): Promise<StationSearch> => readSearch(await engineGet<StationPayload>(`/api/stations?${stationParams({ name }, 100, 0)}`, signal)),
  staleTime: 300000,
});
export function routeHead(title: string, description: string) {
  return { meta: [{ title: `${title} — Frequency` }, { name: 'description', content: description }, { property: 'og:title', content: `${title} — Frequency` }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] };
}
