from fastapi.testclient import TestClient

from frequency.api import app, get_directory


class FakeDirectory:
    def __init__(self) -> None:
        self.modes: list[str] = []

    async def fetch_page(self, filters, limit, offset):
        self.modes.append(f"page:{limit}:{offset}:{filters.get('name', '')}")
        return [{
            "stationuuid": "cool",
            "name": "Cool FM",
            "country": "Nigeria",
            "countrycode": "NG",
            "language": "",
            "tags": "news",
            "url_resolved": "http://example.com/cool",
            "favicon": None,
            "geo_lat": None,
            "geo_long": None,
        }]

    async def fetch_all(self, filters):
        self.modes.append("all")
        return await self.fetch_page(filters, 1000, 0)

    async def fetch_countries(self):
        return [
            {"name": "Nigeria", "iso_3166_1": "NG", "stationcount": 72},
            {"name": "France", "iso_3166_1": "FR", "stationcount": 900},
            {"name": "France", "iso_3166_1": "fr", "stationcount": 3},
        ]


def test_engine_serves_placed_stations_and_country_totals():
    fake = FakeDirectory()
    app.dependency_overrides[get_directory] = lambda: fake
    with TestClient(app) as client:
        health = client.get("/api/health")
        assert health.json()["engine"] == "frequency"

        countries = client.get("/api/countries")
        assert countries.status_code == 200
        nigeria = next(row for row in countries.json() if row["code"] == "NG")
        france = next(row for row in countries.json() if row["code"] == "FR")
        assert nigeria["count"] == 72
        assert france["count"] == 903

        page = client.get("/api/stations", params={"name": "Cool", "limit": 100})
        body = page.json()
        assert body["stations"][0]["url_resolved"].startswith("http://")
        assert body["stations"][0]["approximate"] is True
        assert body["stations"][0]["favicon"] == ""
        assert body["dominant_country"] == "NG"
        assert body["centroid"] is None

        client.get("/api/stations", params={"country": "Nigeria", "all": "true"})
    app.dependency_overrides.clear()
    assert "all" in fake.modes
    assert any(mode.startswith("page:100:") for mode in fake.modes)
