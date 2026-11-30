"""Station placement and country totals for the atlas.

Coordinates are filled in here so the browser only draws markers. Stations the
directory lists are never dropped: a station with no usable centre keeps empty
coordinates and the map skips it, while the station list still shows it.
"""

from __future__ import annotations

import math
import re

from frequency.centres import COUNTRY_CENTRES

_STRING_FIELDS = (
    "stationuuid",
    "name",
    "country",
    "countrycode",
    "language",
    "tags",
    "url_resolved",
    "favicon",
)


def to_int32(value: int) -> int:
    """Match JavaScript's `value | 0` 32-bit signed conversion."""
    value &= 0xFFFFFFFF
    if value >= 0x80000000:
        value -= 0x100000000
    return value


def js_mod(value: int, divisor: int) -> int:
    """Remainder with the sign of the dividend, as in JavaScript."""
    remainder = abs(value) % divisor
    return -remainder if value < 0 else value % divisor


def jitter(station_id: str, seed: int) -> float:
    """Stable offset so stations that share a centre do not stack on one pixel."""
    hashed = seed
    for character in station_id:
        hashed = to_int32(hashed * 31 + ord(character))
    return (js_mod(hashed, 1000) / 1000) * 0.12


def finite_coord(value: object) -> float | None:
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, str):
        if not value.strip():
            return None
        try:
            value = float(value)
        except ValueError:
            return None
    try:
        number = float(value)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return None
    if not math.isfinite(number):
        return None
    return number


def has_coordinates(station: dict) -> bool:
    return finite_coord(station.get("geo_lat")) is not None and finite_coord(station.get("geo_long")) is not None


def normalize_state(value: object) -> str:
    return re.sub(r"\bstate\b", "", str(value or "").lower()).strip()


def normalize_station(raw: dict) -> dict:
    station = dict(raw)
    for key in _STRING_FIELDS:
        if station.get(key) is None:
            station[key] = ""
    station["countrycode"] = str(station.get("countrycode") or "")
    station["geo_lat"] = finite_coord(station.get("geo_lat"))
    station["geo_long"] = finite_coord(station.get("geo_long"))
    station["approximate"] = False
    return station


def place_stations(stations: list[dict]) -> list[dict]:
    """Real coordinates first, then the same state, then the country centre."""
    prepared = [normalize_station(station) for station in stations]
    groups: dict[str, list[float]] = {}

    def add(key: str, station: dict) -> None:
        group = groups.get(key) or [0.0, 0.0, 0.0]
        groups[key] = [group[0] + station["geo_lat"], group[1] + station["geo_long"], group[2] + 1]

    for station in prepared:
        if has_coordinates(station):
            add(station["countrycode"], station)
            state = normalize_state(station.get("state"))
            if state:
                add(f"{station['countrycode']}|{state}", station)

    placed: list[dict] = []
    for station in prepared:
        if has_coordinates(station):
            station["approximate"] = False
            placed.append(station)
            continue
        state = normalize_state(station.get("state"))
        group = groups.get(f"{station['countrycode']}|{state}") or groups.get(station["countrycode"])
        centre = (group[0] / group[2], group[1] / group[2]) if group else COUNTRY_CENTRES.get(station["countrycode"].upper())
        if not centre:
            placed.append(station)
            continue
        station["geo_lat"] = centre[0] + jitter(str(station["stationuuid"]), 7) - 0.06
        station["geo_long"] = centre[1] + jitter(str(station["stationuuid"]), 13) - 0.06
        station["approximate"] = True
        placed.append(station)
    return placed


def to_country_counts(rows: list[dict]) -> list[dict]:
    """One bubble per country, using the directory total rather than mapped stations only."""
    merged: dict[str, dict] = {}
    for row in rows:
        code = str(row.get("iso_3166_1") or "").upper()
        centre = COUNTRY_CENTRES.get(code)
        count = row.get("stationcount") or 0
        if not centre or not count:
            continue
        existing = merged.get(code)
        if existing:
            existing["count"] += count
        else:
            merged[code] = {"code": code, "name": row.get("name") or code, "count": count, "lat": centre[0], "lng": centre[1]}
    return list(merged.values())


def dominant_country(stations: list[dict]) -> str:
    counts: dict[str, int] = {}
    for station in stations:
        code = str(station.get("countrycode") or "").upper()
        if code:
            counts[code] = counts.get(code, 0) + 1
    if not counts:
        return ""
    return sorted(counts.items(), key=lambda item: item[1], reverse=True)[0][0]


def station_centroid(stations: list[dict]) -> dict[str, float] | None:
    """Middle of stations that already have a real position."""
    mapped: list[tuple[float, float]] = []
    for station in stations:
        if station.get("approximate"):
            continue
        lat = finite_coord(station.get("geo_lat"))
        lng = finite_coord(station.get("geo_long"))
        if lat is None or lng is None:
            continue
        mapped.append((lat, lng))
    if not mapped:
        return None
    return {"lat": sum(lat for lat, _ in mapped) / len(mapped), "lng": sum(lng for _, lng in mapped) / len(mapped)}
