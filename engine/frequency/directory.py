"""Radio Browser client.

Anonymous discovery only. Account data is never invented here: favorites and
history stay unavailable until a real account service exists.
"""

from __future__ import annotations

import asyncio
from collections.abc import Mapping

import httpx

HOSTS = (
    "https://de1.api.radio-browser.info",
    "https://nl1.api.radio-browser.info",
)
PAGE_SIZE = 150
FULL_PAGE_SIZE = 1000
DIRECTORY_ERROR = "The radio directory is taking a little longer. Please try again."
USER_AGENT = "Frequency/0.1 (portfolio radio atlas)"


class DirectoryUnavailable(Exception):
    """Every Radio Browser host failed for this request."""


def station_params(filters: Mapping[str, object] | None = None, limit: int = PAGE_SIZE, offset: int = 0) -> dict[str, str]:
    """Query string for /json/stations/search. Empty filters are omitted."""
    params = {
        "hidebroken": "false",
        "limit": str(limit),
        "offset": str(offset),
        "order": "clickcount",
        "reverse": "true",
    }
    for key, value in (filters or {}).items():
        if value is None:
            continue
        text = str(value)
        if text == "" or key == "all":
            continue
        params[key] = text
    return {key: value for key, value in params.items() if value != ""}


def dedupe_stations(stations: list[dict]) -> list[dict]:
    """Keep the first copy of each station, matching Map insertion order."""
    unique: dict[str, dict] = {}
    for station in stations:
        key = str(station.get("stationuuid") or "")
        if not key or key not in unique:
            unique[key or str(id(station))] = station
    return list(unique.values())


class RadioDirectory:
    def __init__(self, client: httpx.AsyncClient | None = None, hosts: tuple[str, ...] | list[str] | None = None):
        self.hosts = tuple(hosts or HOSTS)
        self._client = client
        self._owns_client = client is None

    async def open(self) -> None:
        if self._client is None:
            self._client = httpx.AsyncClient(
                headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
                follow_redirects=True,
            )
            self._owns_client = True

    async def close(self) -> None:
        if self._owns_client and self._client is not None:
            await self._client.aclose()
            self._client = None

    async def _get_json(self, path: str) -> object:
        if self._client is None:
            await self.open()
        assert self._client is not None
        for host in self.hosts:
            try:
                response = await self._client.get(
                    f"{host}{path}",
                    timeout=15,
                    headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
                )
                if response.status_code >= 400:
                    continue
                return response.json()
            except asyncio.CancelledError:
                raise
            except httpx.HTTPError:
                continue
        raise DirectoryUnavailable(DIRECTORY_ERROR)

    async def fetch_page(self, filters: Mapping[str, object] | None = None, limit: int = PAGE_SIZE, offset: int = 0) -> list[dict]:
        params = station_params(filters, limit, offset)
        query = httpx.QueryParams(params)
        payload = await self._get_json(f"/json/stations/search?{query}")
        if not isinstance(payload, list):
            raise DirectoryUnavailable(DIRECTORY_ERROR)
        return [row for row in payload if isinstance(row, dict)]

    async def fetch_all(self, filters: Mapping[str, object] | None = None) -> list[dict]:
        stations: list[dict] = []
        offset = 0
        while True:
            page = await self.fetch_page(filters, FULL_PAGE_SIZE, offset)
            stations.extend(page)
            if len(page) < FULL_PAGE_SIZE:
                break
            offset += FULL_PAGE_SIZE
        return dedupe_stations(stations)

    async def fetch_countries(self) -> list[dict]:
        payload = await self._get_json("/json/countries?hidebroken=false")
        if not isinstance(payload, list):
            raise DirectoryUnavailable(DIRECTORY_ERROR)
        return [row for row in payload if isinstance(row, dict)]
