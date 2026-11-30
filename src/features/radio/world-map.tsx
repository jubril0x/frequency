import { useEffect } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.markercluster';
import { Minus, Plus, LocateFixed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { visibleCountryBubbles, type CountryCount, type Station } from './api';
import { useRadio } from './player';
import { useTheme } from './theme';
import { getWorldMinZoom, worldMapOptions, worldTileOptions, worldTileUrls } from './map-options';
export interface MapFocus { lat: number; lng: number; zoom: number }
interface MapProps { stations: Station[]; countries?: CountryCount[]; selectedCode?: string; onSelectCountry?: (country: CountryCount) => void; focus: MapFocus | null }
const countIcon = (count: number) => { const size = count >= 1000 ? 42 : count >= 100 ? 36 : 30; return L.divIcon({ html: `<span>${count.toLocaleString()}</span>`, className: 'atlas-cluster', iconSize: [size, size] }); };
function MapContents({ stations, countries, selectedCode, onSelectCountry, focus }: MapProps) {
  const map = useMap(); const { play, station } = useRadio();
  useEffect(() => {
    const updateMinZoom = () => {
      const size = map.getSize();
      map.setMinZoom(getWorldMinZoom(size.x, size.y));
    };
    updateMinZoom();
    map.on('resize', updateMinZoom);
    return () => { map.off('resize', updateMinZoom); };
  }, [map]);
  useEffect(() => { if (focus) map.flyTo([focus.lat, focus.lng], focus.zoom, { duration: 1.3 }); }, [focus, map]);
  useEffect(() => {
    if (!countries) return;
    const counts = new WeakMap<L.Marker, number>();
    const cluster = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 12, iconCreateFunction: group => countIcon(group.getAllChildMarkers().reduce((sum, m) => sum + (counts.get(m) || 0), 0)) });
    visibleCountryBubbles(countries, selectedCode).forEach(c => {
      const marker = L.marker([c.lat, c.lng], { icon: countIcon(c.count), title: `${c.name}: ${c.count} stations` });
      counts.set(marker, c.count); marker.on('click', () => onSelectCountry?.(c)); cluster.addLayer(marker);
    });
    map.addLayer(cluster); return () => { map.removeLayer(cluster); };
  }, [map, countries, selectedCode, onSelectCountry]);
  useEffect(() => {
    if (!stations.length) return;
    const cluster = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 35, spiderfyOnMaxZoom: true, iconCreateFunction: group => L.divIcon({ html: `<span>${group.getChildCount()}</span>`, className: 'atlas-cluster', iconSize: [30, 30] }) });
    stations.forEach(s => {
      if (s.geo_lat === null || s.geo_long === null) return;
      const marker = L.marker([s.geo_lat, s.geo_long], { icon: L.divIcon({ html: '<span></span>', className: `atlas-marker ${station?.stationuuid === s.stationuuid ? 'active' : ''}`, iconSize: [16,16], iconAnchor: [8,8] }) });
      const popup = document.createElement('div'); popup.className = 'map-station-popup';
      const title = document.createElement('strong'); title.textContent = s.name;
      const info = document.createElement('p'); info.textContent = `${s.state ? s.state + ', ' : ''}${s.country} · ${s.language || s.tags.split(',')[0] || 'Radio'}${s.approximate ? ' · approximate location' : ''}`;
      const button = document.createElement('button'); button.textContent = '▶ Listen live'; button.onclick = () => play(s);
      popup.append(title, info, button); marker.bindPopup(popup); cluster.addLayer(marker);
    });
    map.addLayer(cluster); return () => { map.removeLayer(cluster); };
  }, [map, stations, play, station?.stationuuid]);
  return <div className="map-controls"><Button variant="outline" size="icon" aria-label="Zoom in" onClick={() => map.zoomIn()}><Plus/></Button><Button variant="outline" size="icon" aria-label="Zoom out" onClick={() => map.zoomOut()}><Minus/></Button><Button variant="outline" size="icon" aria-label="Reset world map" onClick={() => map.flyTo([27, 8], map.getMinZoom())}><LocateFixed/></Button></div>;
}
export default function WorldMap(props: MapProps) {
  const { theme } = useTheme(); const tiles = worldTileUrls[theme];
  return <MapContainer center={[27,8]} zoom={2} minZoom={2} maxZoom={13} zoomControl={false} scrollWheelZoom {...worldMapOptions} className="world-map"><TileLayer key={`base-${theme}`} {...worldTileOptions} url={tiles.base} maxZoom={16} attribution='Tiles &copy; Esri &mdash; Esri, TomTom, Garmin, FAO, NOAA, USGS, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' /><TileLayer key={`labels-${theme}`} {...worldTileOptions} url={tiles.reference} maxZoom={16} /><MapContents {...props}/></MapContainer>;
}
