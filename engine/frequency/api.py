"""HTTP API the React atlas calls. The browser does not talk to Radio Browser itself."""

from __future__ import annotations

import time
from collections.abc import Awaitable, Callable
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware

from frequency.directory import DIRECTORY_ERROR, PAGE_SIZE, DirectoryUnavailable, RadioDirectory
from frequency.placement import dominant_country, place_stations, station_centroid, to_country_counts

STATION_TTL = 300
COUNTRY_TTL = 3600


class TtlCache:
    def __init__(self) -> None:
        self._items: dict[str, tuple[float, object]] = {}

    async def get_or_set(self, key: str, ttl: float, factory: Callable[[], Awaitable[object]]) -> object:
        now = time.monotonic()
        cached = self._items.get(key)
        if cached and cached[0] > now:
            return cached[1]
        value = await factory()
        self._items[key] = (time.monotonic() + ttl, value)
        return value


def get_directory(request: Request) -> RadioDirectory:
    return request.app.state.directory


def _filters(
    name: str,
    country: str,
    countrycode: str,
    tag: str,
    language: str,
    order: str,
    has_geo_info: str,
) -> dict[str, str]:
    values = {
        "name": name,
        "country": country,
        "countrycode": countrycode,
        "tag": tag,
        "language": language,
        "order": order,
        "has_geo_info": has_geo_info,
    }
    return {key: value for key, value in values.items() if value}


def _station_payload(rows: list[dict]) -> dict:
    # Camera maths use the directory coordinates, before approximate positions are filled in.
    return {
        "stations": place_stations(rows),
        "dominant_country": dominant_country(rows),
        "centroid": station_centroid(rows),
    }


@asynccontextmanager
async def lifespan(app: FastAPI):
    directory = RadioDirectory()
    await directory.open()
    app.state.directory = directory
    app.state.cache = TtlCache()
    yield
    await directory.close()


app = FastAPI(title="Frequency engine", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "engine": "frequency"}


@app.get("/api/countries")
async def countries(request: Request, directory: RadioDirectory = Depends(get_directory)) -> list[dict]:
    async def load() -> list[dict]:
        try:
            return to_country_counts(await directory.fetch_countries())
        except DirectoryUnavailable as error:
            raise HTTPException(status_code=503, detail=str(error) or DIRECTORY_ERROR) from error

    return await request.app.state.cache.get_or_set("countries", COUNTRY_TTL, load)


@app.get("/api/stations")
async def stations(
    request: Request,
    directory: RadioDirectory = Depends(get_directory),
    all: bool = False,
    limit: int = Query(PAGE_SIZE, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    name: str = "",
    country: str = "",
    countrycode: str = "",
    tag: str = "",
    language: str = "",
    order: str = "",
    has_geo_info: str = "",
) -> dict:
    filters = _filters(name, country, countrycode, tag, language, order, has_geo_info)
    cache_key = f"stations:{all}:{limit}:{offset}:{tuple(sorted(filters.items()))}"

    async def load() -> dict:
        try:
            rows = await directory.fetch_all(filters) if all else await directory.fetch_page(filters, limit, offset)
        except DirectoryUnavailable as error:
            raise HTTPException(status_code=503, detail=str(error) or DIRECTORY_ERROR) from error
        return _station_payload(rows)

    return await request.app.state.cache.get_or_set(cache_key, STATION_TTL, load)
