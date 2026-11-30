# Frequency — Global Radio Atlas

Frequency has an interactive Leaflet/OpenStreetMap atlas, clustered real station markers, country and city search, Radio Browser station discovery, and a persistent HTML5 live-stream player. The player stays mounted across pages. Session listening history is recorded only after a stream actually plays.

The interface is TanStack Start, React, TypeScript, and Tailwind. The directory engine is Python (FastAPI): it talks to Radio Browser, places stations that have no coordinates, and returns country totals. The React app renders that data and plays streams.

## Run it locally

Install the UI with `npm i`. In another terminal, from the repository root:

```sh
python -m venv engine/.venv
engine/.venv/Scripts/python -m pip install -e "engine[dev]"
engine/.venv/Scripts/python -m uvicorn frequency.api:app --app-dir engine --reload --port 8000
```

On macOS or Linux, use `engine/.venv/bin/python` instead of `engine/.venv/Scripts/python`. Then start the UI with `npm run dev`. The UI calls `http://127.0.0.1:8000` unless `VITE_ENGINE_URL` is set.

From `engine/`, run `.venv/Scripts/python -m pytest` (or `.venv/bin/python -m pytest`) for the engine, and `npx vitest run` from the repository root for the UI. The engine caches station responses for five minutes and country totals for an hour.

## Account service limitation

Registration, login, persisted favorites, and persisted history are still unavailable; the account pages say so. There is no simulated login. Those features belong in the Python engine when you add them, with a real database.

Anonymous directory requests go through the engine to Radio Browser, with failover between hosts. Offline stations stay in the results, including HTTP streams. Streams may still reject playback because of station outages or browser codec restrictions.

Map tiles and location searches are attributed to OpenStreetMap; radio directory data is credited to [Radio Browser](https://www.radio-browser.info/). Respect these services' traffic policies.

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
- FastAPI
