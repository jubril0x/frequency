import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AudioLines, Heart, LoaderCircle, Pause, Play, Volume2, VolumeX, Radio, ExternalLink } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import type { Station } from './api';
type Playback = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
interface RadioState { station: Station | null; state: Playback; history: Station[]; play: (station: Station) => void; toggle: () => void }
const RadioContext = createContext<RadioState | null>(null);
export function useRadio() { const value = useContext(RadioContext); if (!value) throw new Error('Radio provider is missing'); return value; }
export function StationArtwork({ station }: { station: Station | null }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [station?.favicon]);
  return <span className="station-art">{station?.favicon?.startsWith('https://') && !failed ? <img src={station.favicon} alt="" onError={() => setFailed(true)} /> : <Radio size={23}/>}</span>;
}
export function RadioProvider({ children }: { children: ReactNode }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [station, setStation] = useState<Station | null>(null);
  const [state, setState] = useState<Playback>('idle');
  const [volume, setVolume] = useState(0.7);
  const [history, setHistory] = useState<Station[]>([]);
  const play = (next: Station) => { const el = audio.current; if (!el) return; setStation(next); setState('loading'); el.src = next.url_resolved; el.load(); void el.play().catch(() => setState('error')); };
  const toggle = () => { const el = audio.current; if (!el || !station) return; if (state === 'playing' || state === 'loading') { el.pause(); setState('paused'); } else { setState('loading'); void el.play().catch(() => setState('error')); } };
  useEffect(() => { if (audio.current) audio.current.volume = volume; }, [volume]);
  return <RadioContext.Provider value={{ station, state, history, play, toggle }}>{children}
    <audio ref={audio} onPlaying={() => { setState('playing'); if (station) setHistory(previous => [station, ...previous.filter(s => s.stationuuid !== station.stationuuid)].slice(0, 30)); }} onWaiting={() => setState('loading')} onPause={() => setState(previous => previous === 'error' ? previous : 'paused')} onError={() => setState('error')} onEnded={() => setState('paused')} />
    <footer className="radio-player">
      <div className="player-station"><StationArtwork station={station}/><div><strong>{station?.name || 'The world is on air'}</strong><span>{state === 'error' ? 'Stream unavailable · try another station' : station ? `${station.country} · ${station.tags.split(',')[0] || 'Live radio'}` : 'Find a frequency. Follow your curiosity.'}</span></div></div>
      <div className="player-transport"><Button size="icon" className="play-main" aria-label={state === 'playing' ? 'Pause radio' : 'Play radio'} disabled={!station} onClick={toggle}>{state === 'loading' ? <LoaderCircle className="animate-spin"/> : state === 'playing' ? <Pause/> : <Play/>}</Button><span className={`live-indicator ${state === 'playing' ? 'is-live' : ''}`}><i/>{state === 'playing' ? 'LIVE BROADCAST' : state === 'loading' ? 'CONNECTING' : state === 'error' ? 'UNAVAILABLE' : 'READY TO EXPLORE'}</span></div>
      <div className="player-tools"><Button asChild variant="ghost" size="icon" title="Save favorites with an account"><Link to="/favorites"><Heart/></Link></Button><span className="player-divider"/><Button variant="ghost" size="icon" aria-label={volume ? 'Mute' : 'Unmute'} onClick={() => setVolume(volume ? 0 : .7)}>{volume ? <Volume2/> : <VolumeX/>}</Button><input aria-label="Volume" type="range" min="0" max="1" step="0.01" value={volume} onChange={e => setVolume(Number(e.target.value))}/><AudioLines className="audio-wave"/></div>
    </footer>
  </RadioContext.Provider>;
}
