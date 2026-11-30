import { lazy, Suspense, useCallback, useState } from 'react';
import { ClientOnly, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Globe2, Headphones, Search, ChevronDown, Compass, ArrowUpRight, LoaderCircle, Radio, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { countryOptions, stationOptions, stationSearchOptions, topStationOptions, type CountryCount, type StationSearch } from './api';
import { StationList } from './station-list';
import type { MapFocus } from './world-map';
const WorldMap = lazy(() => import('./world-map'));
const places = [{ label: 'Everywhere', flag: '◎', code: '', lat: 27, lng: 8, zoom: 2 }, { label: 'United Kingdom', flag: '🇬🇧', code: 'GB', lat: 54, lng: -3, zoom: 5 }, { label: 'France', flag: '🇫🇷', code: 'FR', lat: 47, lng: 2, zoom: 5 }, { label: 'Japan', flag: '🇯🇵', code: 'JP', lat: 36, lng: 138, zoom: 5 }, { label: 'Brazil', flag: '🇧🇷', code: 'BR', lat: -14, lng: -52, zoom: 4 }, { label: 'Nigeria', flag: '🇳🇬', code: 'NG', lat: 9, lng: 8, zoom: 5 }];
/** Answers that name an actual place, so they are treated as a place search rather than a station name. */
const placeTypes = new Set(['country', 'administrative', 'state', 'region', 'city', 'town', 'village', 'borough', 'suburb', 'municipality']);
export function Explorer() {
  const [selected, setSelected] = useState<{ code: string; name: string } | null>(null); const country = selected?.name || ''; const code = selected?.code || ''; const [focus, setFocus] = useState<MapFocus | null>(null); const [term, setTerm] = useState('');
  const [stationTerm, setStationTerm] = useState(''); const [searchCode, setSearchCode] = useState('');
  const [alsoTerm, setAlsoTerm] = useState(''); const [alsoCount, setAlsoCount] = useState(0);
  const [locationError, setLocationError] = useState(''); const [locating, setLocating] = useState(false); const [shown, setShown] = useState(5);
  const queryClient = useQueryClient();
  const countryQuery = useQuery({ ...stationOptions({ countrycode: code }), enabled: !!code });
  const topQuery = useQuery({ ...topStationOptions(), enabled: !code && !stationTerm });
  const countries = useQuery(countryOptions());
  const searchQuery = useQuery({ ...stationSearchOptions(stationTerm), enabled: !!stationTerm });
  const query = stationTerm ? searchQuery : code ? countryQuery : topQuery;
  const stations = (stationTerm ? searchQuery.data?.stations : code ? countryQuery.data : topQuery.data) || [];
  const totalStations = (countries.data || []).reduce((sum, c) => sum + c.count, 0);
  const jump = (place: typeof places[number]) => { setStationTerm(''); setSearchCode(''); setAlsoTerm(''); setAlsoCount(0); setSelected(place.code ? { code: place.code, name: place.label } : null); setShown(5); setFocus({ lat: place.lat, lng: place.lng, zoom: place.zoom }); };
  const selectCountry = useCallback((c: CountryCount) => { setStationTerm(''); setSearchCode(''); setAlsoTerm(''); setAlsoCount(0); setSelected({ code: c.code, name: c.name }); setShown(5); setFocus({ lat: c.lat, lng: c.lng, zoom: 5 }); }, []);
  const clearStationSearch = () => { setStationTerm(''); setSearchCode(''); setTerm(''); setLocationError(''); setShown(5); };
  const showNameMatches = async () => {
    const matches = await queryClient.fetchQuery({ ...stationSearchOptions(alsoTerm), staleTime: 60000 });
    setStationTerm(alsoTerm); setSearchCode(matches.dominantCountry); setSelected(null); setShown(5);
    if (matches.centroid) setFocus({ lat: matches.centroid.lat, lng: matches.centroid.lng, zoom: 5 });
  };
  const searchLocation = async (event: React.FormEvent) => {
    event.preventDefault(); const q = term.trim(); if (!q) return; setLocationError('');
    const place = places.find(p => p.label.toLowerCase() === q.toLowerCase());
    if (place) { jump(place); return; }
    const exactCountry = (countries.data || []).find(c => c.name.toLowerCase() === q.toLowerCase());
    if (exactCountry) { selectCountry(exactCountry); return; }
    setLocating(true);
    try {
      const emptySearch: StationSearch = { stations: [], dominantCountry: '', centroid: null };
      const [matches, geocode] = await Promise.all([
        queryClient.fetchQuery({ ...stationSearchOptions(q), staleTime: 60000 }).catch(() => emptySearch),
        fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(10000) }).then(r => r.ok ? r.json() : []).catch(() => []),
      ]);
      const result = Array.isArray(geocode) ? geocode[0] : undefined;
      const isPlace = !!result && placeTypes.has(result.type);
      if (isPlace || (!matches.stations.length && result)) {
        setStationTerm(''); setSearchCode(''); setAlsoTerm(matches.stations.length ? q : ''); setAlsoCount(matches.stations.length);
        setFocus({ lat: Number(result!.lat), lng: Number(result!.lon), zoom: result!.type === 'country' ? 4 : 9 });
        setSelected(result!.address.country_code ? { code: result!.address.country_code.toUpperCase(), name: result!.address.country || result!.address.country_code.toUpperCase() } : null); setShown(5);
        return;
      }
      if (matches.stations.length) {
        setStationTerm(q); setSearchCode(matches.dominantCountry); setSelected(null); setShown(5); setAlsoTerm(''); setAlsoCount(0);
        if (matches.centroid) setFocus({ lat: matches.centroid.lat, lng: matches.centroid.lng, zoom: 5 });
        return;
      }
      setLocationError('No station or place found. Try a different name.');
    } catch { setLocationError('Could not find that station or place. Please try again.'); }
    finally { setLocating(false); }
  };
  return <main className="explore-main"><section className="intro-band"><div><div className="eyebrow"><span/> A WORLD OF SOUND</div><h1>Every place has a frequency.</h1><p>Travel the world, one radio station at a time.</p></div><div className="intro-note"><Globe2 size={29}/><div><strong>No borders. Just listening.</strong><span>Local voices. Distant rhythms. Live, right now.</span></div></div></section>
  <section className="atlas-layout"><aside className="explore-sidebar"><div className="sidebar-heading"><Compass size={17}/><h2>Find your next frequency</h2></div><form onSubmit={searchLocation} className="location-input"><Search size={17}/><input value={term} onChange={e => setTerm(e.target.value)} placeholder="Search a station, country or city" aria-label="Search a station, country or city"/><Button type="submit" variant="ghost" size="icon" aria-label="Search" disabled={locating}>{locating ? <LoaderCircle className="animate-spin"/> : <ArrowRight/>}</Button></form>{stationTerm && <div className="search-mode-chip"><Radio size={12}/><span>Stations named “{stationTerm}”</span><Button variant="ghost" size="icon" aria-label="Clear station search" onClick={clearStationSearch}><X size={13}/></Button></div>}{locationError && <p role="alert" className="location-error">{locationError}</p>}<div className="section-label">EXPLORE BY COUNTRY <Globe2 size={13}/></div><div className="country-list">{places.map(place => <Button key={place.label} variant="ghost" className={code === place.code ? 'country-item current' : 'country-item'} onClick={() => jump(place)}><span className="country-flag">{place.flag}</span><span>{place.label}</span>{code === place.code ? <span className="country-selected-dot"/> : <ArrowUpRight size={13}/>}</Button>)}</div><div className="popular-heading"><div className="section-label">{stationTerm ? 'STATIONS MATCHING YOUR SEARCH' : 'ON AIR, AROUND THE WORLD'}</div><span className="tiny-live"><i/>LIVE</span></div>{query.isPending ? <div className="loading-message"><LoaderCircle className="animate-spin" size={18}/> Tuning into the world…</div> : query.isError ? <div className="error-message">{query.error.message}<Button variant="outline" onClick={() => query.refetch()}>Try again</Button></div> : <StationList stations={stations.slice(0,shown)}/>}{shown < stations.length ? <Button variant="link" className="all-stations" onClick={() => setShown(n => n + 20)}>Show more {stationTerm ? `stations named “${stationTerm}”` : `in ${country}`} ({stations.length - shown} left) <ArrowRight/></Button> : <Button asChild variant="link" className="all-stations"><Link to="/discover">Discover more stations <ArrowRight/></Link></Button>}{!stationTerm && alsoCount > 0 && <Button variant="link" className="all-stations" onClick={showNameMatches}>Also show {alsoCount} station{alsoCount === 1 ? '' : 's'} named “{alsoTerm}” <ArrowRight/></Button>}<div className="sidebar-bottom"><Headphones size={18}/><p>A little closer to somewhere else.</p></div></aside>
  <div className="atlas-map-area"><div className="map-top-label"><span><span className="map-live-dot"/> THE WORLD, LIVE</span><span>{stationTerm ? `${stations.length.toLocaleString()} stations named “${stationTerm}”` : code ? `${stations.length.toLocaleString()} stations in ${country}` : totalStations ? `${totalStations.toLocaleString()} stations · tap a country` : 'Loading stations…'} <ChevronDown size={13}/></span></div><ClientOnly fallback={<div className="map-loading"><Globe2/>Unfolding the atlas…</div>}><Suspense fallback={<div className="map-loading"><Globe2/>Unfolding the atlas…</div>}><WorldMap stations={stationTerm ? searchQuery.data?.stations || [] : code ? stations : []} countries={countries.data || []} selectedCode={stationTerm ? searchCode : code} onSelectCountry={selectCountry} focus={focus}/></Suspense></ClientOnly><div className="map-bottom-label"><span><i/> LIVE RADIO STATION</span><span>LET YOUR EARS WANDER</span></div><div className="map-compass" aria-hidden="true"><span>N</span><Compass size={42}/></div></div></section><div className="atlas-footnote"><span>ONE PLANET. COUNTLESS PERSPECTIVES.</span><span>Station directory by <a href="https://www.radio-browser.info/" target="_blank" rel="noreferrer">Radio Browser <ArrowUpRight size={12}/></a></span></div></main>;
}
