import { Play, Pause, ArrowUpRight, Radio } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRadio, StationArtwork } from './player';
import type { Station } from './api';
export function StationList({ stations }: { stations: Station[] }) {
  const { play, station, state, toggle } = useRadio();
  return <div className="station-list">{stations.map((s, index) => <div className={`station-row ${station?.stationuuid === s.stationuuid ? 'selected' : ''}`} key={s.stationuuid}><span className="station-number">{String(index + 1).padStart(2, '0')}</span><StationArtwork station={s}/><div className="station-copy"><strong>{s.name}</strong><span>{s.country}</span><small>{s.tags.split(',').slice(0, 2).join(' · ') || s.language || 'Live radio'}</small></div><Button size="icon" variant="ghost" aria-label={`Play ${s.name}`} onClick={() => station?.stationuuid === s.stationuuid && state === 'playing' ? toggle() : play(s)}>{station?.stationuuid === s.stationuuid && state === 'playing' ? <Pause/> : <Play/>}</Button></div>)}</div>;
}
